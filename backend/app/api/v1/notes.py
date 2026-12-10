from typing import Literal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.notes import (
    DifficultyLevel,
    NoteCreateRequest,
    NoteDeleteResponse,
    NoteDetailResponse,
    NoteListResponse,
    NotesGenerateRequest,
    NotesGenerateResponse,
    NotesPurpose,
    NoteUpdateRequest,
)
from app.services.notes_service import (
    delete_user_note,
    generate_notes,
    get_user_note_detail,
    get_user_notes,
    save_note,
    update_user_note,
)

router = APIRouter(prefix="/notes", tags=["Notes"])


@router.post(
    "/generate",
    response_model=NotesGenerateResponse,
    status_code=status.HTTP_200_OK,
    responses={
        401: {"description": "User is not authenticated"},
        422: {"description": "Invalid request parameters"},
        429: {"description": "Too many generation requests"},
        502: {"description": "LLM provider returned an invalid response"},
        503: {"description": "LLM provider temporarily unavailable"},
        504: {"description": "LLM request timed out"},
    },
)
async def create_generated_notes(
    request: NotesGenerateRequest,
    current_user: User = Depends(get_current_user),
) -> NotesGenerateResponse:
    return await generate_notes(request)


@router.post(
    "/",
    response_model=NoteDetailResponse,
    status_code=status.HTTP_201_CREATED,
    responses={
        401: {"description": "User is not authenticated"},
        422: {"description": "Invalid note payload"},
    },
)
def create_saved_note(
    request: NoteCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NoteDetailResponse:
    return save_note(db=db, user_id=current_user.id, payload=request)


@router.get(
    "/",
    response_model=NoteListResponse,
    status_code=status.HTTP_200_OK,
    responses={
        401: {"description": "User is not authenticated"},
    },
)
def list_saved_notes(
    search: str | None = Query(default=None, description="Search by title or topic"),
    level: DifficultyLevel | None = Query(default=None, description="Filter by difficulty level"),
    purpose: NotesPurpose | None = Query(default=None, description="Filter by generation purpose"),
    sort: Literal["updated_desc", "created_desc", "title_asc"] = Query(
        default="updated_desc",
        description="Sort order",
    ),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NoteListResponse:
    return get_user_notes(
        db=db,
        user_id=current_user.id,
        search=search,
        level=level,
        purpose=purpose,
        sort=sort,
    )


@router.get(
    "/{note_id}",
    response_model=NoteDetailResponse,
    status_code=status.HTTP_200_OK,
    responses={
        401: {"description": "User is not authenticated"},
        404: {"description": "Note not found"},
    },
)
def get_saved_note(
    note_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NoteDetailResponse:
    return get_user_note_detail(db=db, user_id=current_user.id, note_id=note_id)


@router.put(
    "/{note_id}",
    response_model=NoteDetailResponse,
    status_code=status.HTTP_200_OK,
    responses={
        401: {"description": "User is not authenticated"},
        404: {"description": "Note not found"},
        422: {"description": "Invalid update payload"},
    },
)
def edit_saved_note(
    note_id: str,
    request: NoteUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NoteDetailResponse:
    return update_user_note(
        db=db,
        user_id=current_user.id,
        note_id=note_id,
        payload=request,
    )


@router.delete(
    "/{note_id}",
    response_model=NoteDeleteResponse,
    status_code=status.HTTP_200_OK,
    responses={
        401: {"description": "User is not authenticated"},
        404: {"description": "Note not found"},
    },
)
def remove_saved_note(
    note_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NoteDeleteResponse:
    return delete_user_note(db=db, user_id=current_user.id, note_id=note_id)