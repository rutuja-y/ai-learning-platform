from fastapi import APIRouter, Depends, status

from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.notes import NotesGenerateRequest, NotesGenerateResponse
from app.services.notes_service import generate_notes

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
async def create_notes(
    request: NotesGenerateRequest,
    current_user: User = Depends(get_current_user),
) -> NotesGenerateResponse:
    return await generate_notes(request)