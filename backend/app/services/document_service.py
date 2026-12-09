import io
import uuid
from datetime import datetime, timezone
from pathlib import Path

import docx
import pymupdf as fitz
from fastapi import HTTPException, UploadFile, status
from pptx import Presentation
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
from app.services.workspace_service import (
    MAX_FILES_PER_WORKSPACE,
    get_owned_workspace,
)

ALLOWED_EXTENSIONS = {
    ".pdf": "pdf",
    ".docx": "docx",
    ".pptx": "pptx",
    ".md": "md",
    ".txt": "txt",
}

CONTENT_MEDIA_TYPES = {
    "pdf": "application/pdf",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "md": "text/markdown; charset=utf-8",
    "txt": "text/plain; charset=utf-8",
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


def _validate_docx_bytes(content: bytes) -> None:
    try:
        doc = docx.Document(io.BytesIO(content))
        has_paragraphs = any(p.text.strip() for p in doc.paragraphs)
        has_tables = any(
            cell.text.strip()
            for table in doc.tables
            for row in table.rows
            for cell in row.cells
        )
        if not has_paragraphs and not has_tables:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="DOCX document contains no readable text.",
            )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Corrupted or unreadable DOCX file.",
        ) from exc


def _validate_pptx_bytes(content: bytes) -> None:
    try:
        prs = Presentation(io.BytesIO(content))
        if len(prs.slides) < 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="PPTX presentation contains no slides.",
            )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Corrupted or unreadable PPTX file.",
        ) from exc


def _validate_plain_text_bytes(content: bytes, label: str) -> None:
    if b"\x00" in content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {label} file: binary content detected.",
        )
    try:
        decoded = content.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {label} file: must be UTF-8 encoded text.",
        ) from exc

    if not decoded.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"{label} file is empty.",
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
    workspace_id: str,
) -> Document:
    workspace = get_owned_workspace(
        db=db,
        workspace_id=workspace_id,
        user_id=str(current_user.id),
    )

    current_count = document_repository.count_documents_by_workspace(
        db=db,
        user_id=str(current_user.id),
        workspace_id=workspace.id,
    )
    if current_count >= MAX_FILES_PER_WORKSPACE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Workspace limit reached: maximum {MAX_FILES_PER_WORKSPACE} files "
                "allowed per workspace. Delete a file or create a new workspace."
            ),
        )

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
            detail=(
                "Unsupported file type. Allowed formats: "
                "PDF (.pdf), Word (.docx), PowerPoint (.pptx), Markdown (.md), and Text (.txt)."
            ),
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
    elif file_type == "docx":
        _validate_docx_bytes(content)
    elif file_type == "pptx":
        _validate_pptx_bytes(content)
    elif file_type == "md":
        _validate_plain_text_bytes(content, label="Markdown")
    else:
        _validate_plain_text_bytes(content, label="Text")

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
            workspace_id=workspace.id,
            filename=safe_original_name,
            file_path=destination_path.as_posix(),
            file_type=file_type,
            file_size=file_size,
            status="uploaded",
        )
        workspace.updated_at = datetime.now(timezone.utc)
        db.commit()
    except Exception:
        destination_path.unlink(missing_ok=True)
        raise

    return process_document(db=db, document=document)


def get_user_documents(
    db: Session,
    current_user: User,
    workspace_id: str | None = None,
) -> list[Document]:
    if workspace_id:
        get_owned_workspace(
            db=db,
            workspace_id=workspace_id,
            user_id=str(current_user.id),
        )
        return document_repository.list_documents_by_workspace(
            db=db,
            user_id=str(current_user.id),
            workspace_id=workspace_id,
        )

    return document_repository.list_documents_by_user(
        db=db,
        user_id=str(current_user.id),
    )


def get_user_document(
    db: Session,
    document_id: str,
    current_user: User,
) -> Document:
    document = document_repository.get_document_by_id_and_user(
        db=db,
        document_id=document_id,
        user_id=str(current_user.id),
    )
    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )
    return document


def get_user_document_file(
    db: Session,
    document_id: str,
    current_user: User,
) -> tuple[Document, Path, str]:
    document = get_user_document(
        db=db,
        document_id=document_id,
        current_user=current_user,
    )
    file_path = Path(document.file_path)
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Uploaded file is missing from storage.",
        )
    media_type = CONTENT_MEDIA_TYPES.get(
        document.file_type.lower(),
        "application/octet-stream",
    )
    return document, file_path, media_type


def delete_user_document(
    db: Session,
    document_id: str,
    current_user: User,
) -> dict[str, str]:
    document = get_user_document(
        db=db,
        document_id=document_id,
        current_user=current_user,
    )

    try:
        delete_document_chunks(
            user_id=str(current_user.id),
            document_id=document.id,
        )
    except VectorStoreError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to remove document vectors: {exc}",
        ) from exc

    try:
        Path(document.file_path).unlink(missing_ok=True)
    except OSError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to remove uploaded file from storage: {exc}",
        ) from exc

    document_repository.delete_document_record(db=db, document=document)

    return {
        "message": "Document deleted successfully.",
        "document_id": document_id,
    }