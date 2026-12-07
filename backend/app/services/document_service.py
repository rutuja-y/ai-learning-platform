import uuid
from pathlib import Path

import pymupdf as fitz  # PyMuPDF
from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.document import Document
from app.models.user import User
from app.rag.vector_store import (
    VectorStoreError,
    delete_document_chunks,
    upsert_document_chunks,
)
from app.repositories import document_repository
from app.services.chunking_service import chunk_extraction_result
from app.services.embedding_service import EmbeddingGenerationError, embed_chunks
from app.services.pdf_extraction_service import (
    DocumentExtractionError,
    extract_document_content,
)

ALLOWED_EXTENSIONS = {
    ".pdf": "pdf",
    ".md": "md",
}


def _validate_pdf_bytes(content: bytes) -> None:
    if b"%PDF-" not in content[:1024]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid PDF file signature.",
        )
    try:
        with fitz.open(stream=content, filetype="pdf") as pdf_doc:
            if pdf_doc.page_count < 1:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="PDF document contains no pages.",
                )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Corrupted or unreadable PDF file.",
        ) from exc


def _validate_markdown_bytes(content: bytes) -> None:
    if b"\x00" in content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid Markdown file: binary content detected.",
        )
    try:
        decoded = content.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid Markdown file: must be UTF-8 encoded text.",
        ) from exc

    if not decoded.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Markdown file is empty.",
        )


def process_document(db: Session, document: Document) -> Document:
    """Run extraction, chunking, embedding, and ChromaDB storage for a document."""
    document_repository.update_document_status(db, document, status="processing")

    try:
        extraction = extract_document_content(
            document_id=document.id,
            file_path=document.file_path,
            file_type=document.file_type,
        )
        chunks = chunk_extraction_result(extraction)
        if not chunks:
            raise DocumentExtractionError(
                "Document produced no valid text chunks after preprocessing."
            )

        embedded_chunks = embed_chunks(chunks)
        upsert_document_chunks(
            user_id=document.user_id,
            document_id=document.id,
            filename=document.filename,
            embedded_chunks=embedded_chunks,
        )

        return document_repository.update_document_status(
            db,
            document,
            status="completed",
            error_message=None,
        )
    except (DocumentExtractionError, EmbeddingGenerationError, VectorStoreError) as exc:
        # Clean up any partial vector writes on failure
        try:
            delete_document_chunks(user_id=document.user_id, document_id=document.id)
        except VectorStoreError:
            pass

        document_repository.update_document_status(
            db,
            document,
            status="failed",
            error_message=str(exc),
        )
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        try:
            delete_document_chunks(user_id=document.user_id, document_id=document.id)
        except VectorStoreError:
            pass

        document_repository.update_document_status(
            db,
            document,
            status="failed",
            error_message="Unexpected error during document processing.",
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unexpected error during document processing.",
        ) from exc


async def upload_user_document(
    db: Session,
    file: UploadFile,
    current_user: User,
) -> Document:
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Filename is required.",
        )

    safe_original_name = Path(file.filename).name
    extension = Path(safe_original_name).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file type. Only PDF (.pdf) and Markdown (.md) files are allowed.",
        )

    file_type = ALLOWED_EXTENSIONS[extension]
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024

    content = await file.read(max_bytes + 1)
    file_size = len(content)

    if file_size == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    if file_size > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds the maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
        )

    if file_type == "pdf":
        _validate_pdf_bytes(content)
    else:
        _validate_markdown_bytes(content)

    document_id = str(uuid.uuid4())
    user_upload_dir = Path(settings.UPLOAD_DIR) / str(current_user.id)
    user_upload_dir.mkdir(parents=True, exist_ok=True)

    internal_filename = f"{document_id}{extension}"
    destination_path = user_upload_dir / internal_filename
    destination_path.write_bytes(content)

    try:
        document = document_repository.create_document(
            db,
            document_id=document_id,
            user_id=str(current_user.id),
            filename=safe_original_name,
            file_path=destination_path.as_posix(),
            file_type=file_type,
            file_size=file_size,
            status="uploaded",
        )
    except Exception:
        destination_path.unlink(missing_ok=True)
        raise

    return process_document(db=db, document=document)