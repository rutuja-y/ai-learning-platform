from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

StudyMode = Literal[
    "qa",
    "quick_summary",
    "detailed_notes",
    "important_concepts",
    "exam_revision",
    "chapter_summary",
]

ExplanationStyle = Literal[
    "beginner",
    "intermediate",
    "advanced",
    "example_based",
    "analogy_based",
]


class WorkspaceCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=500)


class WorkspaceUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=500)


class WorkspaceResponse(BaseModel):
    id: str
    user_id: str
    title: str
    description: str | None = None
    document_count: int = 0
    max_documents: int = 3
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ChatSourceReference(BaseModel):
    document_id: str
    filename: str


class ChatMessageResponse(BaseModel):
    id: str
    workspace_id: str
    role: Literal["user", "assistant"]
    content: str
    mode: str | None = None
    style: str | None = None
    sources: list[ChatSourceReference] = Field(default_factory=list)
    created_at: datetime