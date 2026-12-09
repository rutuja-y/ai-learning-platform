import re
from dataclasses import dataclass
from pathlib import Path

import docx
from docx.document import Document as DocxDocument
from docx.oxml.table import CT_Tbl
from docx.oxml.text.paragraph import CT_P
from docx.table import Table
from docx.text.paragraph import Paragraph
import pymupdf as fitz
from pptx import Presentation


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


def _iter_docx_blocks(doc: DocxDocument) -> list[str]:
    """Extract paragraphs and tables from a DOCX file in exact body order."""
    blocks: list[str] = []
    for child in doc.element.body.iterchildren():
        if isinstance(child, CT_P):
            paragraph = Paragraph(child, doc)
            text = paragraph.text.strip()
            if text:
                blocks.append(text)
        elif isinstance(child, CT_Tbl):
            table = Table(child, doc)
            row_lines: list[str] = []
            for row in table.rows:
                cells = [cell.text.strip().replace("\n", " ") for cell in row.cells]
                if any(cells):
                    row_lines.append(" | ".join(cells))
            if row_lines:
                blocks.append("\n".join(row_lines))
    return blocks


def extract_from_docx(document_id: str, file_path: Path) -> ExtractionResult:
    if not file_path.exists():
        raise DocumentExtractionError("Stored DOCX file not found on disk.")

    try:
        doc = docx.Document(str(file_path))
        blocks = _iter_docx_blocks(doc)
    except Exception as exc:
        raise DocumentExtractionError(f"Failed to parse DOCX content: {exc}") from exc

    normalized = normalize_text("\n\n".join(blocks))
    if len(normalized) < MIN_MEANINGFUL_CHARS:
        raise DocumentExtractionError(
            "DOCX file does not contain enough meaningful extractable text."
        )

    return ExtractionResult(
        document_id=document_id,
        file_type="docx",
        total_pages=1,
        pages=[ExtractedPage(page_number=1, text=normalized)],
    )


def extract_from_pptx(document_id: str, file_path: Path) -> ExtractionResult:
    if not file_path.exists():
        raise DocumentExtractionError("Stored PPTX file not found on disk.")

    extracted_slides: list[ExtractedPage] = []
    total_meaningful_chars = 0

    try:
        prs = Presentation(str(file_path))
        total_slides = len(prs.slides)
        if total_slides == 0:
            raise DocumentExtractionError("PPTX presentation contains 0 slides.")

        for slide_index, slide in enumerate(prs.slides):
            slide_parts: list[str] = []

            for shape in slide.shapes:
                if shape.has_text_frame:
                    paragraphs = [
                        p.text.strip()
                        for p in shape.text_frame.paragraphs
                        if p.text.strip()
                    ]
                    if paragraphs:
                        slide_parts.append("\n".join(paragraphs))

                if shape.has_table:
                    row_lines: list[str] = []
                    for row in shape.table.rows:
                        cells = [cell.text.strip().replace("\n", " ") for cell in row.cells]
                        if any(cells):
                            row_lines.append(" | ".join(cells))
                    if row_lines:
                        slide_parts.append("\n".join(row_lines))

            if slide.has_notes_slide and slide.notes_slide.notes_text_frame:
                notes_text = slide.notes_slide.notes_text_frame.text.strip()
                if notes_text:
                    slide_parts.append(f"Speaker Notes:\n{notes_text}")

            normalized = normalize_text("\n\n".join(slide_parts))
            if normalized:
                total_meaningful_chars += len(normalized)
                extracted_slides.append(
                    ExtractedPage(
                        page_number=slide_index + 1,
                        text=normalized,
                    )
                )
    except DocumentExtractionError:
        raise
    except Exception as exc:
        raise DocumentExtractionError(f"Failed to parse PPTX content: {exc}") from exc

    if total_meaningful_chars < MIN_MEANINGFUL_CHARS:
        raise DocumentExtractionError(
            "PPTX presentation contains no meaningful extractable text."
        )

    return ExtractionResult(
        document_id=document_id,
        file_type="pptx",
        total_pages=total_slides,
        pages=extracted_slides,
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
    if normalized_type == "docx":
        return extract_from_docx(document_id=document_id, file_path=path)
    if normalized_type == "pptx":
        return extract_from_pptx(document_id=document_id, file_path=path)
    if normalized_type in {"md", "txt"}:
        return extract_from_text_file(
            document_id=document_id,
            file_path=path,
            file_type=normalized_type,
        )

    raise DocumentExtractionError(f"Unsupported document type: {file_type}")