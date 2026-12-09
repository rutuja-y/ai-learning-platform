from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.document import (
    AskQuestionRequest,
    AskQuestionResponse,
    DeleteDocumentResponse,
    DocumentResponse,
)
from app.services.document_service import (
    delete_user_document,
    get_user_document,
    get_user_document_file,
    get_user_documents,
    upload_user_document,
)
from app.services.rag_service import ask_question_over_documents

router = APIRouter(prefix="/documents", tags=["Documents"])


@router.post(
    "/upload",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(
    workspace_id: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await upload_user_document(
        db=db,
        file=file,
        current_user=current_user,
        workspace_id=workspace_id,
    )


@router.get(
    "",
    response_model=list[DocumentResponse],
    status_code=status.HTTP_200_OK,
)
def list_documents(
    workspace_id: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_user_documents(
        db=db,
        current_user=current_user,
        workspace_id=workspace_id,
    )


@router.get(
    "/{document_id}",
    response_model=DocumentResponse,
    status_code=status.HTTP_200_OK,
)
def get_document_details(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_user_document(
        db=db,
        document_id=document_id,
        current_user=current_user,
    )


@router.get(
    "/{document_id}/content",
    status_code=status.HTTP_200_OK,
)
def get_document_content(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    document, file_path, media_type = get_user_document_file(
        db=db,
        document_id=document_id,
        current_user=current_user,
    )
    return FileResponse(
        path=file_path,
        media_type=media_type,
        filename=document.filename,
        content_disposition_type="inline",
    )


@router.delete(
    "/{document_id}",
    response_model=DeleteDocumentResponse,
    status_code=status.HTTP_200_OK,
)
def delete_document(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return delete_user_document(
        db=db,
        document_id=document_id,
        current_user=current_user,
    )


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
        workspace_id=payload.workspace_id,
        document_ids=payload.document_ids,
        mode=payload.mode,
        style=payload.style,
    )
    
