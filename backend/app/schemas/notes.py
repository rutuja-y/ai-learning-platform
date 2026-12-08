from enum import Enum
from pydantic import BaseModel, Field, field_validator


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
    heading: str
    content: str


class NotesGenerateResponse(BaseModel):
    title: str
    introduction: str
    sections: list[NotesSection]
    key_takeaways: list[str]
    conclusion: str
    generation_parameters: NotesGenerateRequest