import re
from dataclasses import dataclass

from app.core.config import settings
from app.services.pdf_extraction_service import ExtractionResult

TOKEN_PATTERN = re.compile(r"\w+|[^\w\s]")


@dataclass
class DocumentChunk:
    chunk_id: str
    document_id: str
    chunk_index: int
    page_number: int
    text: str
    token_count: int


def count_tokens(text: str) -> int:
    """Approximate subword token count consistently without loading a heavy tokenizer."""
    return len(TOKEN_PATTERN.findall(text))


def _split_into_units(text: str, max_tokens: int) -> list[str]:
    """Split text into paragraph, sentence, or word units each <= max_tokens."""
    units: list[str] = []
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]

    for paragraph in paragraphs:
        if count_tokens(paragraph) <= max_tokens:
            units.append(paragraph)
            continue

        sentences = [
            s.strip()
            for s in re.split(r"(?<=[.!?])\s+", paragraph)
            if s.strip()
        ]
        for sentence in sentences:
            if count_tokens(sentence) <= max_tokens:
                units.append(sentence)
                continue

            # Fallback for very long unpunctuated lines: split by words
            words = sentence.split()
            word_bucket: list[str] = []
            bucket_tokens = 0
            for word in words:
                w_tokens = count_tokens(word)
                if word_bucket and bucket_tokens + w_tokens > max_tokens:
                    units.append(" ".join(word_bucket))
                    word_bucket = [word]
                    bucket_tokens = w_tokens
                else:
                    word_bucket.append(word)
                    bucket_tokens += w_tokens
            if word_bucket:
                units.append(" ".join(word_bucket))

    return units


def _build_overlap_units(units: list[str], overlap_tokens: int) -> list[str]:
    """Select trailing units from the previous chunk to preserve context overlap."""
    if overlap_tokens <= 0 or len(units) <= 1:
        return []

    selected: list[str] = []
    accumulated = 0
    # Leave at least the first unit out so chunking always advances forward
    for unit in reversed(units[1:]):
        unit_tokens = count_tokens(unit)
        if accumulated + unit_tokens > overlap_tokens and selected:
            break
        selected.append(unit)
        accumulated += unit_tokens
        if accumulated >= overlap_tokens:
            break

    selected.reverse()
    return selected


def _chunk_page_text(
    text: str,
    chunk_size: int,
    chunk_overlap: int,
    min_chunk_size: int,
) -> list[str]:
    units = _split_into_units(text, max_tokens=chunk_size)
    if not units:
        return []

    page_chunks: list[str] = []
    current_units: list[str] = []
    current_tokens = 0

    for unit in units:
        u_tokens = count_tokens(unit)
        if current_units and current_tokens + u_tokens > chunk_size:
            chunk_text = "\n\n".join(current_units).strip()
            if chunk_text:
                page_chunks.append(chunk_text)

            overlap_units = _build_overlap_units(current_units, chunk_overlap)
            current_units = overlap_units
            current_tokens = sum(count_tokens(u) for u in overlap_units)

        current_units.append(unit)
        current_tokens += u_tokens

    if current_units:
        final_text = "\n\n".join(current_units).strip()
        if final_text:
            if page_chunks and count_tokens(final_text) < min_chunk_size:
                page_chunks[-1] = f"{page_chunks[-1]}\n\n{final_text}".strip()
            else:
                page_chunks.append(final_text)

    return page_chunks


def chunk_extraction_result(
    extraction: ExtractionResult,
    chunk_size: int | None = None,
    chunk_overlap: int | None = None,
    min_chunk_size: int | None = None,
) -> list[DocumentChunk]:
    effective_chunk_size = chunk_size or settings.CHUNK_SIZE
    effective_overlap = (
        chunk_overlap if chunk_overlap is not None else settings.CHUNK_OVERLAP
    )
    effective_min_size = (
        min_chunk_size if min_chunk_size is not None else settings.MIN_CHUNK_SIZE
    )

    if effective_overlap >= effective_chunk_size:
        raise ValueError("chunk_overlap must be smaller than chunk_size.")

    chunks: list[DocumentChunk] = []
    chunk_index = 0

    for page in extraction.pages:
        page_chunk_texts = _chunk_page_text(
            text=page.text,
            chunk_size=effective_chunk_size,
            chunk_overlap=effective_overlap,
            min_chunk_size=effective_min_size,
        )
        for text_segment in page_chunk_texts:
            if not text_segment.strip():
                continue
            chunks.append(
                DocumentChunk(
                    chunk_id=f"{extraction.document_id}_chunk_{chunk_index}",
                    document_id=extraction.document_id,
                    chunk_index=chunk_index,
                    page_number=page.page_number,
                    text=text_segment,
                    token_count=count_tokens(text_segment),
                )
            )
            chunk_index += 1

    return chunks