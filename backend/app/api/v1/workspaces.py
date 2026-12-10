from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.workspace import (
    ChatMessageResponse,
    WorkspaceCreate,
    WorkspaceResponse,
    WorkspaceUpdate,
)
from app.services.workspace_service import (
    clear_workspace_messages,
    create_workspace,
    delete_workspace,
    get_owned_workspace,
    get_workspace_messages,
    list_user_workspaces,
    update_workspace,
    _to_workspace_response,
)

router = APIRouter(prefix="/workspaces", tags=["Workspaces"])


@router.get("", response_model=list[WorkspaceResponse])
def get_workspaces(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_user_workspaces(db=db, user_id=str(current_user.id))


@router.post(
    "",
    response_model=WorkspaceResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_new_workspace(
    payload: WorkspaceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_workspace(
        db=db,
        user_id=str(current_user.id),
        payload=payload,
    )


@router.get("/{workspace_id}", response_model=WorkspaceResponse)
def get_workspace(
    workspace_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ws = get_owned_workspace(
        db=db,
        workspace_id=workspace_id,
        user_id=str(current_user.id),
    )
    return _to_workspace_response(db, ws)


@router.patch("/{workspace_id}", response_model=WorkspaceResponse)
def rename_workspace(
    workspace_id: str,
    payload: WorkspaceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return update_workspace(
        db=db,
        workspace_id=workspace_id,
        user_id=str(current_user.id),
        payload=payload,
    )


@router.delete("/{workspace_id}")
def remove_workspace(
    workspace_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return delete_workspace(
        db=db,
        workspace_id=workspace_id,
        user_id=str(current_user.id),
    )


@router.get("/{workspace_id}/messages", response_model=list[ChatMessageResponse])
def list_workspace_chat_history(
    workspace_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_workspace_messages(
        db=db,
        workspace_id=workspace_id,
        user_id=str(current_user.id),
    )


@router.delete("/{workspace_id}/messages")
def delete_workspace_chat_history(
    workspace_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return clear_workspace_messages(
        db=db,
        workspace_id=workspace_id,
        user_id=str(current_user.id),
    )