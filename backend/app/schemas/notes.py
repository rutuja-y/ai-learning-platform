from datetime import datetime
from enum import Enum
from pydantic import BaseModel, ConfigDict, Field, field_validator


class DifficultyLevel(str, Enum):
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"


class NotesLength(str, Enum):
    SHORT = "short"
    MEDIUM = "medium"
    DETAILED = "detailed"


class NotesPurpose(str, Enum):
    EXAM_PREPARATION = "exam_preparation"
    CONCEPTUAL_UNDERSTANDING = "conceptual_understanding"
    QUICK_REVISION = "quick_revision"


class NotesGenerateRequest(BaseModel):
    topic: str = Field(..., min_length=2, max_length=200, description="Study topic to generate notes for")
    level: DifficultyLevel
    length: NotesLength
    purpose: NotesPurpose

    @field_validator("topic")
    @classmethod
    def validate_topic_not_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Topic must contain at least 2 non-whitespace characters.")
        return cleaned


class NotesSection(BaseModel):
    heading: str = Field(..., min_length=1, max_length=255)
    content: str = Field(..., min_length=1)


class NotesGenerateResponse(BaseModel):
    title: str
    introduction: str
    sections: list[NotesSection]
    key_takeaways: list[str]
    conclusion: str
    generation_parameters: NotesGenerateRequest


# --- Module 3: Notes Library & History Schemas ---

class NoteCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    topic: str = Field(..., min_length=2, max_length=200)
    introduction: str = Field(..., min_length=1)
    sections: list[NotesSection] = Field(..., min_length=1)
    key_takeaways: list[str] = Field(..., min_length=1)
    conclusion: str = Field(..., min_length=1)
    level: DifficultyLevel
    length: NotesLength
    purpose: NotesPurpose

    @field_validator("title", "topic", "introduction", "conclusion")
    @classmethod
    def validate_non_blank_strings(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace only.")
        return cleaned


class NoteUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    topic: str | None = Field(default=None, min_length=2, max_length=200)
    introduction: str | None = Field(default=None, min_length=1)
    sections: list[NotesSection] | None = Field(default=None, min_length=1)
    key_takeaways: list[str] | None = Field(default=None, min_length=1)
    conclusion: str | None = Field(default=None, min_length=1)

    @field_validator("title", "topic", "introduction", "conclusion")
    @classmethod
    def validate_optional_non_blank(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace only.")
        return cleaned


class NoteSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    topic: str
    level: DifficultyLevel
    length: NotesLength
    purpose: NotesPurpose
    created_at: datetime
    updated_at: datetime


class NoteDetailResponse(NoteSummaryResponse):
    introduction: str
    sections: list[NotesSection]
    key_takeaways: list[str]
    conclusion: str


class NoteListResponse(BaseModel):
    total: int
    notes: list[NoteSummaryResponse]


class NoteDeleteResponse(BaseModel):
    message: str
    id: str