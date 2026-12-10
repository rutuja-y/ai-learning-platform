# Notes Library & History Module (Module 3)

Provides persistent storage, retrieval, search, filtering, editing, and deletion for AI-generated study notes using FastAPI, SQLite/SQLAlchemy 2.0, and Next.js.

## Architecture Overview

- **Frontend (`frontend/src/features/notes/` & `frontend/src/app/(dashboard)/notes/`):**
  - `types/notes.ts`: TypeScript contracts (`NoteCreateRequest`, `NoteUpdateRequest`, `NoteSummary`, `NoteDetail`, `NoteListResponse`, `NoteFilterParams`).
  - `services/notesService.ts`: Typed API client methods (`saveNote`, `getAllNotes`, `getNoteById`, `updateNote`, `deleteNote`) using cookie-based authentication.
  - `components/NotesActions.tsx`: Integrated **Save to Library** action directly on the Module 2 AI Notes Generation view.
  - `components/`: `NotesList`, `NotesCard`, `NotesSearch`, `NotesFilters`, `NotesViewer`, `NotesEditor`, and `DeleteConfirmation`.
  - **Routes:**
    - `/notes`: My Notes Library dashboard with stats strip, search, level/purpose filters, sort selector, and grid/list toggle.
    - `/notes/[id]`: Full note reader displaying structured sections, key takeaways, and generation metadata.
    - `/notes/[id]/edit`: Structured editor for updating title, topic, introduction, sections, takeaways, and conclusion.
- **Backend (`backend/app/`):**
  - `models/note.py`: SQLAlchemy 2.0 `Note` model (`notes` table) with `String(36)` UUID primary key, `user_id` foreign key (`ON DELETE CASCADE`), and JSON columns for `sections` and `key_takeaways`.
  - `repositories/note_repository.py`: User-scoped database queries enforcing ownership isolation on every operation.
  - `services/notes_service.py`: Business logic and 404 ownership checks (`save_note`, `get_user_notes`, `get_user_note_detail`, `update_user_note`, `delete_user_note`).
  - `api/v1/notes.py`: Protected REST endpoints under `/api/v1/notes`.

## API Endpoints

All endpoints require an authenticated session (`access_token` HTTP-only cookie) and scope data strictly to `current_user.id`.

| Method   | Endpoint                  | Purpose                                                                 | Success Status |
| :------- | :------------------------ | :---------------------------------------------------------------------- | :------------- |
| `POST`   | `/api/v1/notes/`          | Save generated notes to SQLite                                          | `201 Created`  |
| `GET`    | `/api/v1/notes/`          | List user's saved notes (supports `search`, `level`, `purpose`, `sort`) | `200 OK`       |
| `GET`    | `/api/v1/notes/{note_id}` | Retrieve complete content of a single owned note                        | `200 OK`       |
| `PUT`    | `/api/v1/notes/{note_id}` | Update note title, topic, or structured content                         | `200 OK`       |
| `DELETE` | `/api/v1/notes/{note_id}` | Permanently delete an owned note                                        | `200 OK`       |

## Ownership & Security Rules

- Ownership is always derived from `current_user.id` via `Depends(get_current_user)`; `user_id` is never accepted from client payloads.
- Attempting to view, edit, or delete a nonexistent note or another user's note returns `404 Not Found`.
- Opening an already saved note reads directly from SQLite without invoking the LLM again.

```

```
