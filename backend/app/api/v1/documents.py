from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.document import (
    AskQuestionRequest,
    AskQuestionResponse,
    DocumentResponse,
)
from app.services.document_service import upload_user_document
from app.services.rag_service import ask_question_over_documents

router = APIRouter(prefix="/documents", tags=["Documents"])


@router.post(
    "/upload",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await upload_user_document(db=db, file=file, current_user=current_user)


@router.post(
    "/ask",
    response_model=AskQuestionResponse,
    status_code=status.HTTP_200_OK,
)
def ask_documents(
    payload: AskQuestionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return ask_question_over_documents(
        db=db,
        current_user=current_user,
        question=payload.question,
        document_ids=payload.document_ids,
    )