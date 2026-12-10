import json
from pathlib import Path

from fastapi import HTTPException, status
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.models.document import Document
from app.models.workspace import ChatMessage, Workspace
from app.rag.vector_store import delete_document_chunks
from app.schemas.workspace import (
    ChatMessageResponse,
    ChatSourceReference,
    WorkspaceCreate,
    WorkspaceResponse,
    WorkspaceUpdate,
)

MAX_FILES_PER_WORKSPACE = 3


def migrate_existing_documents_to_default_workspace(db: Session) -> None:
    """Ensure SQLite documents table has workspace_id and assign existing docs to a default workspace."""
    columns = db.execute(text("PRAGMA table_info(documents)")).fetchall()
    column_names = {row[1] for row in columns}

    if "workspace_id" not in column_names:
        db.execute(
            text(
                "ALTER TABLE documents ADD COLUMN workspace_id VARCHAR(36) "
                "REFERENCES workspaces(id) ON DELETE CASCADE"
            )
        )
        db.commit()

    unassigned_user_ids = db.scalars(
        select(Document.user_id).where(Document.workspace_id.is_(None)).distinct()
    ).all()

    for user_id in unassigned_user_ids:
        default_ws = db.scalar(
            select(Workspace).where(
                Workspace.user_id == user_id,
                Workspace.title == "General Workspace",
            )
        )
        if not default_ws:
            default_ws = Workspace(
                user_id=user_id,
                title="General Workspace",
                description="Automatically created workspace for existing study materials.",
            )
            db.add(default_ws)
            db.flush()

        user_docs = db.scalars(
            select(Document).where(
                Document.user_id == user_id,
                Document.workspace_id.is_(None),
            )
        ).all()
        for doc in user_docs:
            doc.workspace_id = default_ws.id

    if unassigned_user_ids:
        db.commit()


def _to_workspace_response(db: Session, workspace: Workspace) -> WorkspaceResponse:
    doc_count = (
        db.scalar(
            select(func.count(Document.id)).where(
                Document.workspace_id == workspace.id,
                Document.user_id == workspace.user_id,
            )
        )
        or 0
    )
    return WorkspaceResponse(
        id=workspace.id,
        user_id=workspace.user_id,
        title=workspace.title,
        description=workspace.description,
        document_count=int(doc_count),
        max_documents=MAX_FILES_PER_WORKSPACE,
        created_at=workspace.created_at,
        updated_at=workspace.updated_at,
    )


def get_owned_workspace(db: Session, workspace_id: str, user_id: str) -> Workspace:
    workspace = db.scalar(
        select(Workspace).where(
            Workspace.id == workspace_id,
            Workspace.user_id == user_id,
        )
    )
    if not workspace:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workspace not found.",
        )
    return workspace


def list_user_workspaces(db: Session, user_id: str) -> list[WorkspaceResponse]:
    workspaces = db.scalars(
        select(Workspace)
        .where(Workspace.user_id == user_id)
        .order_by(Workspace.updated_at.desc(), Workspace.created_at.desc())
    ).all()

    if not workspaces:
        starter = Workspace(
            user_id=user_id,
            title="Study Workspace 1",
            description="Upload up to 3 study files and ask grounded questions.",
        )
        db.add(starter)
        db.commit()
        db.refresh(starter)
        workspaces = [starter]

    return [_to_workspace_response(db, ws) for ws in workspaces]


def create_workspace(
    db: Session,
    user_id: str,
    payload: WorkspaceCreate,
) -> WorkspaceResponse:
    workspace = Workspace(
        user_id=user_id,
        title=payload.title.strip(),
        description=payload.description.strip() if payload.description else None,
    )
    db.add(workspace)
    db.commit()
    db.refresh(workspace)
    return _to_workspace_response(db, workspace)


def update_workspace(
    db: Session,
    workspace_id: str,
    user_id: str,
    payload: WorkspaceUpdate,
) -> WorkspaceResponse:
    workspace = get_owned_workspace(db, workspace_id, user_id)
    if payload.title is not None:
        workspace.title = payload.title.strip()
    if payload.description is not None:
        workspace.description = payload.description.strip() or None

    db.commit()
    db.refresh(workspace)
    return _to_workspace_response(db, workspace)


def delete_workspace(db: Session, workspace_id: str, user_id: str) -> dict[str, str]:
    workspace = get_owned_workspace(db, workspace_id, user_id)

    docs = db.scalars(
        select(Document).where(
            Document.workspace_id == workspace.id,
            Document.user_id == user_id,
        )
    ).all()

    for doc in docs:
        delete_document_chunks(user_id=user_id, document_id=doc.id)
        try:
            file_path = Path(doc.file_path)
            if file_path.exists():
                file_path.unlink()
        except OSError:
            pass

    db.delete(workspace)
    db.commit()
    return {"message": "Workspace deleted successfully.", "workspace_id": workspace_id}


def serialize_chat_message(msg: ChatMessage) -> ChatMessageResponse:
    parsed_sources: list[ChatSourceReference] = []
    if msg.sources_json:
        try:
            raw_list = json.loads(msg.sources_json)
            parsed_sources = [ChatSourceReference(**item) for item in raw_list]
        except Exception:
            parsed_sources = []

    return ChatMessageResponse(
        id=msg.id,
        workspace_id=msg.workspace_id,
        role=msg.role,  # type: ignore[arg-type]
        content=msg.content,
        mode=msg.mode,
        style=msg.style,
        sources=parsed_sources,
        created_at=msg.created_at,
    )


def get_workspace_messages(
    db: Session,
    workspace_id: str,
    user_id: str,
) -> list[ChatMessageResponse]:
    get_owned_workspace(db, workspace_id, user_id)
    rows = db.scalars(
        select(ChatMessage)
        .where(
            ChatMessage.workspace_id == workspace_id,
            ChatMessage.user_id == user_id,
        )
        .order_by(ChatMessage.created_at.asc())
    ).all()
    return [serialize_chat_message(row) for row in rows]


def clear_workspace_messages(
    db: Session,
    workspace_id: str,
    user_id: str,
) -> dict[str, str]:
    get_owned_workspace(db, workspace_id, user_id)
    rows = db.scalars(
        select(ChatMessage).where(
            ChatMessage.workspace_id == workspace_id,
            ChatMessage.user_id == user_id,
        )
    ).all()
    for row in rows:
        db.delete(row)
    db.commit()
    return {"message": "Chat history cleared.", "workspace_id": workspace_id}