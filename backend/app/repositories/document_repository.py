from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.document import Document


def create_document(
    db: Session,
    *,
    document_id: str,
    user_id: str,
    filename: str,
    file_path: str,
    file_type: str,
    file_size: int,
    workspace_id: str | None = None,
    status: str = "uploaded",
) -> Document:
    document = Document(
        id=document_id,
        user_id=user_id,
        workspace_id=workspace_id,
        filename=filename,
        file_path=file_path,
        file_type=file_type,
        file_size=file_size,
        status=status,
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    return document


def count_documents_by_workspace(
    db: Session,
    user_id: str,
    workspace_id: str,
) -> int:
    stmt = select(func.count(Document.id)).where(
        Document.user_id == user_id,
        Document.workspace_id == workspace_id,
    )
    return int(db.scalar(stmt) or 0)


def get_document_by_id_and_user(
    db: Session,
    document_id: str,
    user_id: str,
) -> Document | None:
    stmt = select(Document).where(
        Document.id == document_id,
        Document.user_id == user_id,
    )
    return db.scalar(stmt)


def list_documents_by_user(db: Session, user_id: str) -> list[Document]:
    stmt = (
        select(Document)
        .where(Document.user_id == user_id)
        .order_by(Document.created_at.desc())
    )
    return list(db.scalars(stmt).all())


def list_documents_by_workspace(
    db: Session,
    user_id: str,
    workspace_id: str,
) -> list[Document]:
    stmt = (
        select(Document)
        .where(
            Document.user_id == user_id,
            Document.workspace_id == workspace_id,
        )
        .order_by(Document.created_at.desc())
    )
    return list(db.scalars(stmt).all())


def update_document_status(
    db: Session,
    document: Document,
    status: str,
    error_message: str | None = None,
) -> Document:
    document.status = status
    document.error_message = error_message
    db.commit()
    db.refresh(document)
    return document


def delete_document_record(db: Session, document: Document) -> None:
    db.delete(document)
    db.commit()