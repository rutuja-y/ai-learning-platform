from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

DocumentStatus = Literal["uploaded", "processing", "completed", "failed"]


class DocumentResponse(BaseModel):
    id: str
    user_id: str
    filename: str
    file_type: str
    file_size: int
    status: DocumentStatus
    error_message: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DeleteDocumentResponse(BaseModel):
    message: str
    document_id: str


class AskQuestionRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=2000)
    document_ids: list[str] | None = Field(
        default=None,
        description="Optional list of completed document IDs owned by the user. If omitted, searches all completed documents belonging to the user.",
    )


class SourceReference(BaseModel):
    document_id: str
    filename: str
    page_number: int


class AskQuestionResponse(BaseModel):
    answer: str
    sources: list[SourceReference]