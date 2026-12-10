from datetime import datetime, timezone

from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.models.note import Note
from app.schemas.notes import NoteCreateRequest, NoteUpdateRequest


def create_note(db: Session, user_id: str, payload: NoteCreateRequest) -> Note:
    note = Note(
        user_id=user_id,
        title=payload.title,
        topic=payload.topic,
        introduction=payload.introduction,
        sections=[section.model_dump() for section in payload.sections],
        key_takeaways=[item.strip() for item in payload.key_takeaways if item.strip()],
        conclusion=payload.conclusion,
        level=payload.level.value,
        length=payload.length.value,
        purpose=payload.purpose.value,
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


def list_notes(
    db: Session,
    user_id: str,
    search: str | None = None,
    level: str | None = None,
    purpose: str | None = None,
    sort: str = "updated_desc",
) -> list[Note]:
    query = db.query(Note).filter(Note.user_id == user_id)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Note.title.ilike(pattern),
                Note.topic.ilike(pattern),
            )
        )

    if level:
        query = query.filter(Note.level == level)

    if purpose:
        query = query.filter(Note.purpose == purpose)

    if sort == "created_desc":
        query = query.order_by(Note.created_at.desc())
    elif sort == "title_asc":
        query = query.order_by(Note.title.asc())
    else:
        query = query.order_by(Note.updated_at.desc())

    return query.all()


def get_note_by_id(db: Session, user_id: str, note_id: str) -> Note | None:
    return (
        db.query(Note)
        .filter(Note.id == note_id, Note.user_id == user_id)
        .first()
    )


def update_note(db: Session, note: Note, payload: NoteUpdateRequest) -> Note:
    update_data = payload.model_dump(exclude_unset=True)

    if "title" in update_data:
        note.title = update_data["title"]
    if "topic" in update_data:
        note.topic = update_data["topic"]
    if "introduction" in update_data:
        note.introduction = update_data["introduction"]
    if "sections" in update_data and payload.sections is not None:
        note.sections = [section.model_dump() for section in payload.sections]
    if "key_takeaways" in update_data and payload.key_takeaways is not None:
        note.key_takeaways = [item.strip() for item in payload.key_takeaways if item.strip()]
    if "conclusion" in update_data:
        note.conclusion = update_data["conclusion"]

    note.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(note)
    return note


def delete_note(db: Session, note: Note) -> None:
    db.delete(note)
    db.commit()