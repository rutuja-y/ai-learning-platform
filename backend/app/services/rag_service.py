import json
from datetime import datetime, timezone

from fastapi import HTTPException, status
from groq import Groq, GroqError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.user import User
from app.models.workspace import ChatMessage
from app.rag.prompt_templates import RAG_SYSTEM_PROMPT, build_rag_user_prompt
from app.rag.retriever import (
    RetrievalError,
    RetrievedChunk,
    retrieve_relevant_chunks,
    retrieve_workspace_full_context,
)
from app.rag.vector_store import VectorStoreError
from app.schemas.document import AskQuestionResponse, SourceReference
from app.schemas.workspace import ExplanationStyle, StudyMode
from app.services.workspace_service import get_owned_workspace

INSUFFICIENT_CONTEXT_MESSAGE = (
    "The uploaded study materials do not contain enough information to answer this question."
)

FULL_CONTEXT_MODES: set[StudyMode] = {
    "quick_summary",
    "detailed_notes",
    "important_concepts",
    "exam_revision",
    "chapter_summary",
}

MAX_HISTORY_MESSAGES = 6


def _deduplicate_sources(chunks: list[RetrievedChunk]) -> list[SourceReference]:
    seen: set[tuple[str, str]] = set()
    sources: list[SourceReference] = []

    for chunk in chunks:
        key = (chunk.document_id, chunk.filename)
        if key in seen:
            continue
        seen.add(key)
        sources.append(
            SourceReference(
                document_id=chunk.document_id,
                filename=chunk.filename,
            )
        )
    return sources


def _get_recent_history_messages(
    db: Session,
    workspace_id: str,
    user_id: str,
) -> list[dict[str, str]]:
    recent_rows = list(
        db.scalars(
            select(ChatMessage)
            .where(
                ChatMessage.workspace_id == workspace_id,
                ChatMessage.user_id == user_id,
            )
            .order_by(ChatMessage.created_at.desc())
            .limit(MAX_HISTORY_MESSAGES)
        ).all()
    )
    recent_rows.reverse()

    history: list[dict[str, str]] = []
    for row in recent_rows:
        if row.role in {"user", "assistant"} and row.content.strip():
            history.append({"role": row.role, "content": row.content.strip()})
    return history


def ask_question_over_documents(
    *,
    db: Session,
    current_user: User,
    question: str,
    workspace_id: str | None = None,
    document_ids: list[str] | None = None,
    mode: StudyMode = "qa",
    style: ExplanationStyle = "intermediate",
) -> AskQuestionResponse:
    if not settings.GROQ_API_KEY or not settings.GROQ_API_KEY.strip():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="LLM service is not configured. Missing GROQ_API_KEY.",
        )

    user_id = str(current_user.id)
    cleaned_question = question.strip()
    workspace = None
    history_messages: list[dict[str, str]] = []

    if workspace_id:
        workspace = get_owned_workspace(
            db=db,
            workspace_id=workspace_id,
            user_id=user_id,
        )
        history_messages = _get_recent_history_messages(
            db=db,
            workspace_id=workspace.id,
            user_id=user_id,
        )
        user_msg = ChatMessage(
            workspace_id=workspace.id,
            user_id=user_id,
            role="user",
            content=cleaned_question,
            mode=mode,
            style=style,
        )
        db.add(user_msg)
        db.commit()

    try:
        if mode in FULL_CONTEXT_MODES and workspace is not None:
            retrieved_chunks = retrieve_workspace_full_context(
                db=db,
                user_id=user_id,
                workspace_id=workspace.id,
                document_ids=document_ids,
            )
        elif mode in FULL_CONTEXT_MODES:
            retrieved_chunks = retrieve_relevant_chunks(
                user_id=user_id,
                question=cleaned_question,
                db=db,
                document_ids=document_ids,
                top_k=25,
                similarity_threshold=0.0,
            )
        else:
            retrieved_chunks = retrieve_relevant_chunks(
                user_id=user_id,
                question=cleaned_question,
                db=db,
                workspace_id=workspace.id if workspace else None,
                document_ids=document_ids,
            )
    except RetrievalError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except VectorStoreError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc

    if not retrieved_chunks:
        if workspace is not None:
            assistant_msg = ChatMessage(
                workspace_id=workspace.id,
                user_id=user_id,
                role="assistant",
                content=INSUFFICIENT_CONTEXT_MESSAGE,
                mode=mode,
                style=style,
                sources_json="[]",
            )
            db.add(assistant_msg)
            workspace.updated_at = datetime.now(timezone.utc)
            db.commit()

        return AskQuestionResponse(
            answer=INSUFFICIENT_CONTEXT_MESSAGE,
            sources=[],
            mode=mode,
            style=style,
        )

    user_prompt = build_rag_user_prompt(
        question=cleaned_question,
        chunks=retrieved_chunks,
        mode=mode,
        style=style,
    )

    llm_messages: list[dict[str, str]] = [
        {"role": "system", "content": RAG_SYSTEM_PROMPT},
        *history_messages,
        {"role": "user", "content": user_prompt},
    ]

    try:
        client = Groq(api_key=settings.GROQ_API_KEY)
        completion = client.chat.completions.create(
            model=settings.GROQ_MODEL,
            messages=llm_messages,  # type: ignore[arg-type]
            temperature=0.2,
            max_tokens=3072,
        )
    except GroqError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Groq LLM request failed: {exc}",
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unexpected error while generating answer.",
        ) from exc

    raw_answer = (
        completion.choices[0].message.content if completion.choices else None
    ) or INSUFFICIENT_CONTEXT_MESSAGE

    final_answer = raw_answer.strip()
    sources = _deduplicate_sources(retrieved_chunks)

    if workspace is not None:
        assistant_msg = ChatMessage(
            workspace_id=workspace.id,
            user_id=user_id,
            role="assistant",
            content=final_answer,
            mode=mode,
            style=style,
            sources_json=json.dumps([src.model_dump() for src in sources]),
        )
        db.add(assistant_msg)
        workspace.updated_at = datetime.now(timezone.utc)
        db.commit()

    return AskQuestionResponse(
        answer=final_answer,
        sources=sources,
        mode=mode,
        style=style,
    )