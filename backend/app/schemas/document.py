from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.workspace import ExplanationStyle, StudyMode

DocumentStatus = Literal["uploaded", "processing", "completed", "failed"]


class DocumentResponse(BaseModel):
    id: str
    user_id: str
    workspace_id: str | None = None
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
    workspace_id: str | None = Field(
        default=None,
        description="Active workspace ID to scope document search and persist chat messages.",
    )
    document_ids: list[str] | None = Field(
        default=None,
        description="Optional list of completed document IDs within the workspace.",
    )
    mode: StudyMode = Field(
        default="qa",
        description="Study assistant mode (qa, quick_summary, detailed_notes, important_concepts, exam_revision, chapter_summary).",
    )
    style: ExplanationStyle = Field(
        default="intermediate",
        description="Explanation level/style (beginner, intermediate, advanced, example_based, analogy_based).",
    )


class SourceReference(BaseModel):
    document_id: str
    filename: str


class AskQuestionResponse(BaseModel):
    answer: str
    sources: list[SourceReference]
    mode: str | None = None
    style: str | None = None