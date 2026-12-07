from fastapi import HTTPException, status
from groq import Groq, GroqError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.user import User
from app.rag.prompt_templates import RAG_SYSTEM_PROMPT, build_rag_user_prompt
from app.rag.retriever import RetrievalError, RetrievedChunk, retrieve_relevant_chunks
from app.rag.vector_store import VectorStoreError
from app.schemas.document import AskQuestionResponse, SourceReference

INSUFFICIENT_CONTEXT_MESSAGE = (
    "The uploaded study materials do not contain enough information to answer this question."
)


def _deduplicate_sources(chunks: list[RetrievedChunk]) -> list[SourceReference]:
    seen: set[tuple[str, str, int]] = set()
    sources: list[SourceReference] = []

    for chunk in chunks:
        key = (chunk.document_id, chunk.filename, chunk.page_number)
        if key in seen:
            continue
        seen.add(key)
        sources.append(
            SourceReference(
                document_id=chunk.document_id,
                filename=chunk.filename,
                page_number=chunk.page_number,
            )
        )
    return sources


def ask_question_over_documents(
    *,
    db: Session,
    current_user: User,
    question: str,
    document_ids: list[str] | None = None,
) -> AskQuestionResponse:
    if not settings.GROQ_API_KEY or not settings.GROQ_API_KEY.strip():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="LLM service is not configured. Missing GROQ_API_KEY.",
        )

    try:
        retrieved_chunks = retrieve_relevant_chunks(
            user_id=str(current_user.id),
            question=question,
            db=db,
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
        return AskQuestionResponse(
            answer=INSUFFICIENT_CONTEXT_MESSAGE,
            sources=[],
        )

    user_prompt = build_rag_user_prompt(question=question, chunks=retrieved_chunks)

    try:
        client = Groq(api_key=settings.GROQ_API_KEY)
        completion = client.chat.completions.create(
            model=settings.GROQ_MODEL,
            messages=[
                {"role": "system", "content": RAG_SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.2,
            max_tokens=2048,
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

    return AskQuestionResponse(
        answer=raw_answer.strip(),
        sources=_deduplicate_sources(retrieved_chunks),
    )