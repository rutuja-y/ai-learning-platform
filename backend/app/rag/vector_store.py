from functools import lru_cache
from pathlib import Path
from typing import Any

import chromadb
from chromadb.api.models.Collection import Collection

from app.core.config import settings
from app.services.embedding_service import EmbeddedChunk


class VectorStoreError(Exception):
    """Raised when ChromaDB storage or deletion operations fail."""


@lru_cache(maxsize=1)
def get_chroma_client() -> chromadb.ClientAPI:
    """Initialize and cache the persistent ChromaDB client."""
    persist_path = Path(settings.CHROMA_PERSIST_DIR)
    persist_path.mkdir(parents=True, exist_ok=True)
    return chromadb.PersistentClient(path=str(persist_path))


def get_documents_collection() -> Collection:
    """Return the ChromaDB collection configured for cosine similarity."""
    client = get_chroma_client()
    return client.get_or_create_collection(
        name=settings.CHROMA_COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )


def upsert_document_chunks(
    *,
    user_id: str,
    document_id: str,
    filename: str,
    embedded_chunks: list[EmbeddedChunk],
) -> int:
    """Persist or update embedded chunks in ChromaDB with strict user ownership metadata."""
    if not embedded_chunks:
        raise VectorStoreError("No embedded chunks provided for vector storage.")

    try:
        collection = get_documents_collection()

        ids = [chunk.chunk_id for chunk in embedded_chunks]
        embeddings = [chunk.embedding for chunk in embedded_chunks]
        documents = [chunk.text for chunk in embedded_chunks]
        metadatas: list[dict[str, Any]] = [
            {
                "user_id": str(user_id),
                "document_id": str(document_id),
                "filename": str(filename),
                "chunk_index": int(chunk.chunk_index),
                "page_number": int(chunk.page_number),
            }
            for chunk in embedded_chunks
        ]

        collection.upsert(
            ids=ids,
            embeddings=embeddings,
            documents=documents,
            metadatas=metadatas,
        )
        return len(ids)
    except Exception as exc:
        raise VectorStoreError(f"Failed to store vectors in ChromaDB: {exc}") from exc


def get_document_chunks(user_id: str, document_id: str) -> dict[str, Any]:
    """Retrieve all stored chunks for a specific user-owned document."""
    try:
        collection = get_documents_collection()
        return collection.get(
            where={
                "$and": [
                    {"user_id": str(user_id)},
                    {"document_id": str(document_id)},
                ]
            },
            include=["documents", "metadatas"],
        )
    except Exception as exc:
        raise VectorStoreError(f"Failed to fetch chunks from ChromaDB: {exc}") from exc


def delete_document_chunks(user_id: str, document_id: str) -> None:
    """Remove all ChromaDB chunks belonging to a specific user-owned document."""
    try:
        collection = get_documents_collection()
        collection.delete(
            where={
                "$and": [
                    {"user_id": str(user_id)},
                    {"document_id": str(document_id)},
                ]
            }
        )
    except Exception as exc:
        raise VectorStoreError(f"Failed to delete vectors from ChromaDB: {exc}") from exc