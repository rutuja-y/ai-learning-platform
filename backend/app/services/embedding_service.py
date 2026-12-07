import math
from dataclasses import dataclass
from functools import lru_cache

from sentence_transformers import SentenceTransformer

from app.core.config import settings
from app.services.chunking_service import DocumentChunk


class EmbeddingGenerationError(Exception):
    """Raised when embedding generation fails or produces invalid vectors."""


@dataclass
class EmbeddedChunk:
    chunk_id: str
    document_id: str
    chunk_index: int
    page_number: int
    text: str
    embedding: list[float]


@lru_cache(maxsize=1)
def get_embedding_model() -> SentenceTransformer:
    """Load and cache the SentenceTransformer model once per process."""
    try:
        return SentenceTransformer(settings.EMBEDDING_MODEL)
    except Exception as exc:
        raise EmbeddingGenerationError(
            f"Failed to load embedding model '{settings.EMBEDDING_MODEL}': {exc}"
        ) from exc


def _validate_vector(vector: list[float], expected_dim: int) -> list[float]:
    if not vector or len(vector) != expected_dim:
        raise EmbeddingGenerationError(
            f"Invalid embedding dimension: expected {expected_dim}, got {len(vector)}."
        )
    if not all(math.isfinite(value) for value in vector):
        raise EmbeddingGenerationError(
            "Invalid embedding vector: contains NaN or infinite values."
        )
    return vector


def embed_texts(texts: list[str]) -> list[list[float]]:
    """Generate validated embedding vectors for a non-empty list of strings."""
    if not texts:
        raise EmbeddingGenerationError("Cannot generate embeddings for an empty list.")

    cleaned_texts = [text.strip() for text in texts]
    if any(not text for text in cleaned_texts):
        raise EmbeddingGenerationError(
            "Cannot generate embeddings: one or more text segments are empty."
        )

    model = get_embedding_model()
    expected_dim = model.get_sentence_embedding_dimension()
    if not expected_dim:
        raise EmbeddingGenerationError("Could not determine embedding model dimension.")

    try:
        raw_embeddings = model.encode(
            cleaned_texts,
            convert_to_numpy=True,
            normalize_embeddings=True,
            show_progress_bar=False,
        )
    except Exception as exc:
        raise EmbeddingGenerationError(f"Embedding model inference failed: {exc}") from exc

    if len(raw_embeddings) != len(cleaned_texts):
        raise EmbeddingGenerationError(
            "Mismatch between input text count and generated embedding count."
        )

    validated_vectors: list[list[float]] = []
    for row in raw_embeddings:
        vector = [float(x) for x in row.tolist()]
        validated_vectors.append(_validate_vector(vector, expected_dim))

    return validated_vectors


def embed_chunks(chunks: list[DocumentChunk]) -> list[EmbeddedChunk]:
    """Attach validated embedding vectors to every DocumentChunk."""
    if not chunks:
        raise EmbeddingGenerationError("No document chunks provided for embedding.")

    vectors = embed_texts([chunk.text for chunk in chunks])

    return [
        EmbeddedChunk(
            chunk_id=chunk.chunk_id,
            document_id=chunk.document_id,
            chunk_index=chunk.chunk_index,
            page_number=chunk.page_number,
            text=chunk.text,
            embedding=vector,
        )
        for chunk, vector in zip(chunks, vectors, strict=True)
    ]


def embed_query(question: str) -> list[float]:
    """Generate a validated embedding vector for a user's search question."""
    if not question or not question.strip():
        raise EmbeddingGenerationError("Question text cannot be empty.")

    vectors = embed_texts([question.strip()])
    return vectors[0]