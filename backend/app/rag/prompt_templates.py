from app.rag.retriever import RetrievedChunk

RAG_SYSTEM_PROMPT = """You are an academic study assistant for the AI Learning Platform.
Answer the student's question using ONLY the provided study material excerpts below.

Strict rules:
1. Rely strictly on facts stated in the provided excerpts. Do not use outside knowledge or guess missing details.
2. If the provided excerpts do not contain enough information to answer the question, respond clearly with:
   "The uploaded study materials do not contain enough information to answer this question."
3. Keep your explanation clear, well-structured, and directly focused on the student's question.
4. Reference the source document name and page number naturally when helpful."""


def build_rag_user_prompt(question: str, chunks: list[RetrievedChunk]) -> str:
    context_blocks: list[str] = []
    for index, chunk in enumerate(chunks, start=1):
        context_blocks.append(
            f"[Excerpt {index} | Document: {chunk.filename} | Page: {chunk.page_number}]\n"
            f"{chunk.text}"
        )

    joined_context = "\n\n---\n\n".join(context_blocks)
    return (
        f"Study Material Excerpts:\n\n"
        f"{joined_context}\n\n"
        f"---\n\n"
        f"Student Question: {question.strip()}"
    )