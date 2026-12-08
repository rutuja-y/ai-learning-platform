import re
from dataclasses import dataclass
from pathlib import Path

import pymupdf as fitz


class DocumentExtractionError(Exception):
    """Raised when meaningful text cannot be extracted from a document."""


@dataclass
class ExtractedPage:
    page_number: int
    text: str


@dataclass
class ExtractionResult:
    document_id: str
    file_type: str
    total_pages: int
    pages: list[ExtractedPage]


MIN_MEANINGFUL_CHARS = 20


def normalize_text(raw_text: str) -> str:
    """Clean extracted text while preserving paragraph and heading structure."""
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", raw_text)
    cleaned = cleaned.replace("\r\n", "\n").replace("\r", "\n")
    cleaned = re.sub(r"[ \t]+", " ", cleaned)
    cleaned = "\n".join(line.strip() for line in cleaned.split("\n"))
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def extract_from_pdf(document_id: str, file_path: Path) -> ExtractionResult:
    if not file_path.exists():
        raise DocumentExtractionError("Stored PDF file not found on disk.")

    extracted_pages: list[ExtractedPage] = []
    has_embedded_images = False
    total_meaningful_chars = 0

    try:
        with fitz.open(file_path) as pdf_doc:
            total_pages = pdf_doc.page_count
            if total_pages == 0:
                raise DocumentExtractionError("PDF document has 0 pages.")

            for page_index in range(total_pages):
                page = pdf_doc[page_index]
                if page.get_images(full=False):
                    has_embedded_images = True

                raw_page_text = page.get_text("text")
                normalized = normalize_text(raw_page_text)

                if normalized:
                    total_meaningful_chars += len(normalized)
                    extracted_pages.append(
                        ExtractedPage(
                            page_number=page_index + 1,
                            text=normalized,
                        )
                    )
    except DocumentExtractionError:
        raise
    except Exception as exc:
        raise DocumentExtractionError(f"Failed to parse PDF content: {exc}") from exc

    if total_meaningful_chars < MIN_MEANINGFUL_CHARS:
        if has_embedded_images:
            raise DocumentExtractionError(
                "Scanned or image-based PDF detected: no selectable text found."
            )
        raise DocumentExtractionError(
            "PDF contains no meaningful extractable text."
        )

    return ExtractionResult(
        document_id=document_id,
        file_type="pdf",
        total_pages=total_pages,
        pages=extracted_pages,
    )


def extract_from_text_file(
    document_id: str,
    file_path: Path,
    file_type: str,
) -> ExtractionResult:
    label = "Markdown" if file_type == "md" else "Text"
    if not file_path.exists():
        raise DocumentExtractionError(f"Stored {label} file not found on disk.")

    try:
        raw_text = file_path.read_text(encoding="utf-8")
    except UnicodeDecodeError as exc:
        raise DocumentExtractionError(
            f"{label} file could not be decoded as UTF-8."
        ) from exc

    normalized = normalize_text(raw_text)
    if len(normalized) < MIN_MEANINGFUL_CHARS:
        raise DocumentExtractionError(
            f"{label} file does not contain enough meaningful text."
        )

    return ExtractionResult(
        document_id=document_id,
        file_type=file_type,
        total_pages=1,
        pages=[ExtractedPage(page_number=1, text=normalized)],
    )


def extract_document_content(
    document_id: str,
    file_path: str,
    file_type: str,
) -> ExtractionResult:
    path = Path(file_path)
    normalized_type = file_type.lower().strip()

    if normalized_type == "pdf":
        return extract_from_pdf(document_id=document_id, file_path=path)
    if normalized_type in {"md", "txt"}:
        return extract_from_text_file(
            document_id=document_id,
            file_path=path,
            file_type=normalized_type,
        )

    raise DocumentExtractionError(f"Unsupported document type: {file_type}")