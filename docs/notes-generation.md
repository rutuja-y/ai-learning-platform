# AI Study Notes Generation Module

Generates structured, customizable study notes using FastAPI, Groq LLM inference (`openai/gpt-oss-20b`), and Next.js.

## Architecture Overview

- **Frontend (`frontend/src/features/notes/`)**:
  - `types/notes.ts`: TypeScript contracts for request parameters (`topic`, `level`, `length`, `purpose`) and structured note sections.
  - `services/notesService.ts`: Typed API client calling `POST /api/v1/notes/generate` with cookie-based auth credentials.
  - `components/`: `NotesForm`, `NotesDisplay`, `NotesSection`, and `NotesActions` (copy to clipboard & regenerate).
  - Route: `frontend/src/app/(dashboard)/notes/generate/page.tsx` (protected by `AuthGuard`).
- **Backend (`backend/app/`)**:
  - `api/v1/notes.py`: Protected `POST /api/v1/notes/generate` endpoint requiring an authenticated user.
  - `schemas/notes.py`: Pydantic v2 request/response validation schemas.
  - `services/notes_service.py`: Prompt construction, JSON parsing, and schema normalization.
  - `services/llm_service.py`: Async Groq API client configured with IPv4 transport (`local_address="0.0.0.0"`), explicit timeouts, and structured JSON output.

## Environment Variables (`backend/.env`)

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
LLM_TIMEOUT_SECONDS=60
```
