from app.rag.retriever import RetrievedChunk
from app.schemas.workspace import ExplanationStyle, StudyMode

MODE_INSTRUCTIONS: dict[StudyMode, str] = {
    "qa": (
        "Mode: Direct Question & Answer.\n"
        "- Answer the student's specific question directly, accurately, and clearly.\n"
        "- Organize your response with short paragraphs or bullet points where helpful."
    ),
    "quick_summary": (
        "Mode: Quick Summary.\n"
        "- Provide a concise, high-impact overview of the study material.\n"
        "- Highlight the core thesis, main topics covered, and key takeaways in scannable bullet points."
    ),
    "detailed_notes": (
        "Mode: Detailed Study Notes.\n"
        "- Generate comprehensive, well-structured study notes covering all major topics in the excerpts.\n"
        "- Use clear Markdown headings (##, ###), bold key terms, definitions, mechanisms, and structured sub-bullets."
    ),
    "important_concepts": (
        "Mode: Important Concepts & Definitions.\n"
        "- Identify and explain the most important concepts, key terms, principles, formulas, or rules in the excerpts.\n"
        "- Present each concept with a bold title followed by a clear, self-contained explanation."
    ),
    "exam_revision": (
        "Mode: Exam Revision Sheet.\n"
        "- Create a high-yield exam revision guide from the excerpts.\n"
        "- Include: (1) Must-Know Definitions & Facts, (2) Key Comparisons or Rules, and "
        "(3) 3–5 Quick Self-Check Practice Questions with brief answers grounded strictly in the material."
    ),
    "chapter_summary": (
        "Mode: Section-by-Section Summary.\n"
        "- Break down and summarize each major section, topic, or theme in logical sequence.\n"
        "- Use clear headings for each section so the student can review the full flow of the material."
    ),
}

STYLE_INSTRUCTIONS: dict[ExplanationStyle, str] = {
    "beginner": (
        "Explanation Style: Beginner-Friendly.\n"
        "- Use plain, approachable language and short, clear sentences.\n"
        "- Define technical terms immediately when introduced and avoid unexplained jargon."
    ),
    "intermediate": (
        "Explanation Style: Standard Academic (Intermediate).\n"
        "- Use clear, structured textbook-level explanations with accurate domain terminology."
    ),
    "advanced": (
        "Explanation Style: Advanced / Technical Deep-Dive.\n"
        "- Provide rigorous, detailed technical explanations preserving exact terminology, nuances, and underlying mechanisms from the text."
    ),
    "example_based": (
        "Explanation Style: Example-Based.\n"
        "- Illustrate concepts using concrete examples, worked scenarios, or practical applications grounded in the study material."
    ),
    "analogy_based": (
        "Explanation Style: Analogy-Based.\n"
        "- Clarify abstract or complex ideas using intuitive real-world analogies while keeping every factual statement strictly faithful to the excerpts."
    ),
}

RAG_SYSTEM_PROMPT = """You are an academic study assistant for the AI Learning Platform.
Generate your response using ONLY the provided study material excerpts.

Strict rules:
1. Rely strictly on facts stated in the provided excerpts. Do not use outside knowledge or invent missing details.
2. If the provided excerpts do not contain enough information to fulfill the request, respond clearly with:
   "The uploaded study materials do not contain enough information to answer this question."
3. NEVER mention or include page numbers or slide numbers in your response.
4. Do NOT add a separate "Source:" line at the top or bottom of your answer (the interface displays source badges automatically).
5. Write in clean, natural, easy-to-read formatting:
   - Do NOT use horizontal rule dividers (---).
   - Do NOT use raw LaTeX backslashes like \\( ... \\), \\[ ... \\], or \\dfrac. Write formulas in clean, plain readable notation (for example: P(i) = S_i / S_total).
   - Use simple, clean headings and bullet points without excessive punctuation.
6. Follow the requested Study Mode and Explanation Style instructions precisely."""

def build_rag_user_prompt(
    *,
    question: str,
    chunks: list[RetrievedChunk],
    mode: StudyMode = "qa",
    style: ExplanationStyle = "intermediate",
) -> str:
    context_blocks: list[str] = []
    for index, chunk in enumerate(chunks, start=1):
        context_blocks.append(
            f"[Excerpt {index} | Document: {chunk.filename}]\n"
            f"{chunk.text}"
        )

    joined_context = "\n\n---\n\n".join(context_blocks)
    mode_guide = MODE_INSTRUCTIONS.get(mode, MODE_INSTRUCTIONS["qa"])
    style_guide = STYLE_INSTRUCTIONS.get(style, STYLE_INSTRUCTIONS["intermediate"])

    return (
        f"{mode_guide}\n\n"
        f"{style_guide}\n\n"
        f"Study Material Excerpts:\n\n"
        f"{joined_context}\n\n"
        f"---\n\n"
        f"Student Request: {question.strip()}"
    )