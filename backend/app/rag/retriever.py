from dataclasses import dataclass
from typing import Any

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.document import Document
from app.rag.vector_store import VectorStoreError, get_documents_collection
from app.repositories import document_repository
from app.services.embedding_service import EmbeddingGenerationError, embed_query
from app.services.workspace_service import get_owned_workspace


class RetrievalError(Exception):
    """Raised when document retrieval or ownership validation fails."""


@dataclass
class RetrievedChunk:
    chunk_id: str
    document_id: str
    filename: str
    page_number: int
    chunk_index: int
    text: str
    similarity_score: float


def validate_user_document_ids(
    db: Session,
    user_id: str,
    document_ids: list[str],
    workspace_id: str | None = None,
) -> list[str]:
    """Verify every requested document ID belongs to the user (and workspace if provided)."""
    unique_ids = list(
        dict.fromkeys(doc_id.strip() for doc_id in document_ids if doc_id.strip())
    )
    if not unique_ids:
        return []

    for doc_id in unique_ids:
        doc = document_repository.get_document_by_id_and_user(
            db=db,
            document_id=doc_id,
            user_id=str(user_id),
        )
        if not doc:
            raise RetrievalError(f"Document '{doc_id}' not found or access denied.")
        if workspace_id and doc.workspace_id != workspace_id:
            raise RetrievalError(
                f"Document '{doc.filename}' does not belong to the active workspace."
            )
        if doc.status != "completed":
            raise RetrievalError(
                f"Document '{doc.filename}' is not ready for querying (status: {doc.status})."
            )

    return unique_ids


def _resolve_target_document_ids(
    *,
    db: Session | None,
    user_id: str,
    workspace_id: str | None,
    document_ids: list[str] | None,
) -> list[str] | None:
    """Resolve the exact list of completed document IDs to query."""
    if workspace_id:
        if db is None:
            raise RetrievalError("Database session is required when querying a workspace.")
        try:
            get_owned_workspace(db=db, workspace_id=workspace_id, user_id=str(user_id))
        except HTTPException as exc:
            raise RetrievalError(exc.detail) from exc

        if document_ids:
            return validate_user_document_ids(
                db=db,
                user_id=str(user_id),
                document_ids=document_ids,
                workspace_id=workspace_id,
            )

        workspace_docs = db.scalars(
            select(Document).where(
                Document.workspace_id == workspace_id,
                Document.user_id == str(user_id),
                Document.status == "completed",
            )
        ).all()
        return [doc.id for doc in workspace_docs]

    if document_ids:
        if db is None:
            raise RetrievalError("Database session is required when filtering by document_ids.")
        return validate_user_document_ids(
            db=db,
            user_id=str(user_id),
            document_ids=document_ids,
        )

    return None


def retrieve_relevant_chunks(
    *,
    user_id: str,
    question: str,
    db: Session | None = None,
    workspace_id: str | None = None,
    document_ids: list[str] | None = None,
    top_k: int | None = None,
    similarity_threshold: float | None = None,
) -> list[RetrievedChunk]:
    """Search ChromaDB for top relevant chunks within the user's active workspace or documents."""
    if not question or not question.strip():
        raise RetrievalError("Question cannot be empty.")

    target_doc_ids = _resolve_target_document_ids(
        db=db,
        user_id=str(user_id),
        workspace_id=workspace_id,
        document_ids=document_ids,
    )
    if target_doc_ids is not None and len(target_doc_ids) == 0:
        return []

    effective_top_k = top_k or settings.RAG_TOP_K
    effective_threshold = min(
        similarity_threshold
        if similarity_threshold is not None
        else settings.RAG_SIMILARITY_THRESHOLD,
        0.25,
    )

    try:
        query_embedding = embed_query(question.strip())
    except EmbeddingGenerationError as exc:
        raise RetrievalError(str(exc)) from exc

    try:
        collection = get_documents_collection()
        total_records = collection.count()
        if total_records == 0:
            return []

        where_filter: dict[str, Any]
        if target_doc_ids:
            where_filter = {
                "$and": [
                    {"user_id": str(user_id)},
                    {"document_id": {"$in": target_doc_ids}},
                ]
            }
        else:
            where_filter = {"user_id": str(user_id)}

        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=min(effective_top_k, total_records),
            where=where_filter,
            include=["documents", "metadatas", "distances"],
        )
    except Exception as exc:
        raise VectorStoreError(f"ChromaDB similarity search failed: {exc}") from exc

    ids_list = (results.get("ids") or [[]])[0]
    docs_list = (results.get("documents") or [[]])[0]
    metadatas_list = (results.get("metadatas") or [[]])[0]
    distances_list = (results.get("distances") or [[]])[0]
    all_candidates: list[RetrievedChunk] = []
    retrieved: list[RetrievedChunk] = []

    for chunk_id, text, metadata, distance in zip(
        ids_list, docs_list, metadatas_list, distances_list, strict=True
    ):
        similarity = round(max(0.0, 1.0 - float(distance)), 4)
        meta = metadata or {}
        chunk = RetrievedChunk(
            chunk_id=str(chunk_id),
            document_id=str(meta.get("document_id", "")),
            filename=str(meta.get("filename", "Unknown")),
            page_number=int(meta.get("page_number", 1)),
            chunk_index=int(meta.get("chunk_index", 0)),
            text=str(text),
            similarity_score=similarity,
        )
        all_candidates.append(chunk)
        if similarity >= effective_threshold:
            retrieved.append(chunk)

    if not retrieved and all_candidates:
        all_candidates.sort(key=lambda item: item.similarity_score, reverse=True)
        return all_candidates[:3]

    retrieved.sort(key=lambda item: item.similarity_score, reverse=True)
    return retrieved


def retrieve_workspace_full_context(
    *,
    db: Session,
    user_id: str,
    workspace_id: str,
    document_ids: list[str] | None = None,
    max_chunks: int = 45,
) -> list[RetrievedChunk]:
    """Retrieve all chunks in sequential reading order for full-document notes & summaries."""
    target_doc_ids = _resolve_target_document_ids(
        db=db,
        user_id=str(user_id),
        workspace_id=workspace_id,
        document_ids=document_ids,
    )
    if not target_doc_ids:
        return []

    try:
        collection = get_documents_collection()
        if collection.count() == 0:
            return []

        results = collection.get(
            where={
                "$and": [
                    {"user_id": str(user_id)},
                    {"document_id": {"$in": target_doc_ids}},
                ]
            },
            include=["documents", "metadatas"],
        )
    except Exception as exc:
        raise VectorStoreError(f"ChromaDB full-context retrieval failed: {exc}") from exc

    ids_list = results.get("ids") or []
    docs_list = results.get("documents") or []
    metadatas_list = results.get("metadatas") or []

    ordered_chunks: list[RetrievedChunk] = []
    for chunk_id, text, metadata in zip(ids_list, docs_list, metadatas_list, strict=True):
        meta = metadata or {}
        ordered_chunks.append(
            RetrievedChunk(
                chunk_id=str(chunk_id),
                document_id=str(meta.get("document_id", "")),
                filename=str(meta.get("filename", "Unknown")),
                page_number=int(meta.get("page_number", 1)),
                chunk_index=int(meta.get("chunk_index", 0)),
                text=str(text),
                similarity_score=1.0,
            )
        )

    ordered_chunks.sort(
        key=lambda item: (item.filename.lower(), item.page_number, item.chunk_index)
    )
    return ordered_chunks[:max_chunks]