from dataclasses import dataclass
from typing import Any

from sqlalchemy.orm import Session

from app.core.config import settings
from app.rag.vector_store import VectorStoreError, get_documents_collection
from app.repositories import document_repository
from app.services.embedding_service import EmbeddingGenerationError, embed_query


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
) -> list[str]:
    """Verify every requested document ID belongs to the authenticated user."""
    unique_ids = list(dict.fromkeys(doc_id.strip() for doc_id in document_ids if doc_id.strip()))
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
        if doc.status != "completed":
            raise RetrievalError(
                f"Document '{doc.filename}' is not ready for querying (status: {doc.status})."
            )

    return unique_ids


def retrieve_relevant_chunks(
    *,
    user_id: str,
    question: str,
    db: Session | None = None,
    document_ids: list[str] | None = None,
    top_k: int | None = None,
    similarity_threshold: float | None = None,
) -> list[RetrievedChunk]:
    """Search ChromaDB for the top relevant chunks owned by the authenticated user."""
    if not question or not question.strip():
        raise RetrievalError("Question cannot be empty.")

    validated_doc_ids: list[str] = []
    if document_ids:
        if db is None:
            raise RetrievalError("Database session is required when filtering by document_ids.")
        validated_doc_ids = validate_user_document_ids(
            db=db,
            user_id=str(user_id),
            document_ids=document_ids,
        )

    effective_top_k = top_k or settings.RAG_TOP_K
    effective_threshold = (
        similarity_threshold
        if similarity_threshold is not None
        else settings.RAG_SIMILARITY_THRESHOLD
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
        if validated_doc_ids:
            where_filter = {
                "$and": [
                    {"user_id": str(user_id)},
                    {"document_id": {"$in": validated_doc_ids}},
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

    retrieved: list[RetrievedChunk] = []
    for chunk_id, text, metadata, distance in zip(
        ids_list, docs_list, metadatas_list, distances_list, strict=True
    ):
        similarity = round(max(0.0, 1.0 - float(distance)), 4)
        if similarity < effective_threshold:
            continue

        meta = metadata or {}
        retrieved.append(
            RetrievedChunk(
                chunk_id=str(chunk_id),
                document_id=str(meta.get("document_id", "")),
                filename=str(meta.get("filename", "Unknown")),
                page_number=int(meta.get("page_number", 1)),
                chunk_index=int(meta.get("chunk_index", 0)),
                text=str(text),
                similarity_score=similarity,
            )
        )

    retrieved.sort(key=lambda item: item.similarity_score, reverse=True)
    return retrieved