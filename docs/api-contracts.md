# API Contracts

**Base URL:** `/api/v1`  
**Authentication Mechanism:** HTTP-only cookie (`access_token`, `SameSite=Lax`, JWT `HS256`)

---

## Standard Error Format & Status Codes

All error responses follow FastAPI's standard JSON error structure:

```json
{
  "detail": "Human-readable error description"
}
```

| HTTP Status                | Meaning                       | Common Cause                                                      |
| -------------------------- | ----------------------------- | ----------------------------------------------------------------- |
| `200 OK`                   | Request succeeded             | Successful login, logout, query, or resource fetch                |
| `201 Created`              | Resource created              | Successful user registration or document upload                   |
| `400 Bad Request`          | Invalid request               | Unsupported file type, corrupted file, or empty upload            |
| `401 Unauthorized`         | Unauthenticated               | Missing, invalid, or expired `access_token` cookie                |
| `403 Forbidden`            | Forbidden                     | Inactive user or attempting to access another user's resource     |
| `404 Not Found`            | Resource missing              | Requested item ID does not exist or belongs to another user       |
| `409 Conflict`             | Resource conflict             | Email address already registered                                  |
| `413 Payload Too Large`    | File too large                | Uploaded file exceeds `MAX_UPLOAD_SIZE_MB` (15 MB)                |
| `422 Unprocessable Entity` | Validation / processing error | Pydantic validation failure or scanned/empty PDF extraction error |
| `502 Bad Gateway`          | Upstream LLM error            | Groq API request failure                                          |
| `503 Service Unavailable`  | Service unconfigured          | Missing `GROQ_API_KEY` in backend environment                     |

---

## 1. Authentication (Module 1 — Completed)

### `POST /api/v1/auth/register`

Creates a new user account.

- **Authentication Required:** No
- **Request Body (`UserRegister`):**
  ```json
  {
    "name": "John Doe",
    "email": "john@example.com",
    "password": "StrongPassword123"
  }
  ```
- **Validation Rules:**
  - `name`: 2–100 characters
  - `email`: Valid email format (normalized to lowercase)
  - `password`: 8–128 characters
- **Success Response (`201 Created` — `UserResponse`):**
  ```json
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "John Doe",
    "email": "john@example.com",
    "is_active": true,
    "created_at": "2026-12-07T00:00:00Z"
  }
  ```
- **Error Responses:** `409 Conflict`, `422 Unprocessable Entity`

---

### `POST /api/v1/auth/login`

Authenticates user credentials and issues an HTTP-only `access_token` cookie.

- **Authentication Required:** No
- **Request Body (`UserLogin`):**
  ```json
  {
    "email": "john@example.com",
    "password": "StrongPassword123"
  }
  ```
- **Success Response (`200 OK` — `UserResponse`):**
  - Sets `Set-Cookie: access_token=<jwt>; HttpOnly; Path=/; SameSite=Lax`
  ```json
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "John Doe",
    "email": "john@example.com",
    "is_active": true,
    "created_at": "2026-12-07T00:00:00Z"
  }
  ```
- **Error Responses:** `401 Unauthorized`, `403 Forbidden`, `422 Unprocessable Entity`

---

### `GET /api/v1/auth/me`

Returns the currently authenticated user's profile and restores frontend session state.

- **Authentication Required:** Yes (`access_token` cookie)
- **Request Body:** None
- **Success Response (`200 OK` — `UserResponse`):**
  ```json
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "John Doe",
    "email": "john@example.com",
    "is_active": true,
    "created_at": "2026-12-07T00:00:00Z"
  }
  ```
- **Error Responses:** `401 Unauthorized`, `403 Forbidden`

---

### `POST /api/v1/auth/logout`

Clears the `access_token` HTTP-only cookie and ends the browser session.

- **Authentication Required:** Yes (`access_token` cookie)
- **Request Body:** None
- **Success Response (`200 OK`):**
  ```json
  {
    "message": "Successfully logged out."
  }
  ```
- **Error Responses:** `401 Unauthorized`

---

## 2. Backend Integration & Ownership Pattern (For Protected Modules)

All protected feature endpoints must inject `get_current_user` from `app.core.dependencies` and verify resource ownership using `current_user.id`:

```python
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.db.session import get_db
from app.models.user import User

router = APIRouter(prefix="/notes", tags=["Notes"])


@router.get("/{note_id}")
def get_note(
    note_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found.",
        )
    if note.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this resource.",
        )
    return note
```

---

## 3. Documents & RAG (Module 4 — Completed)

All endpoints below require an authenticated session (`access_token` HTTP-only cookie) and enforce strict `user_id` ownership isolation across SQLite, local file storage, and ChromaDB.

### `POST /api/v1/documents/upload`

Uploads a `.pdf`, `.md`, or `.txt` study document, extracts and chunks its text, generates 384-dim embeddings (`all-MiniLM-L6-v2`), and indexes them in ChromaDB.

- **Authentication Required:** Yes (`access_token` cookie)
- **Request Body:** `multipart/form-data` with field `file` (allowed: `.pdf`, `.md`, `.txt`; max size: `15 MB`)
- **Success Response (`201 Created` — `DocumentResponse`):**
  ```json
  {
    "id": "8f14e45f-ea9c-4b88-9c3d-1234567890ab",
    "user_id": "550e8400-e29b-41d4-a716-446655440000",
    "filename": "DBMS_Notes.pdf",
    "file_type": "pdf",
    "file_size": 245120,
    "status": "completed",
    "error_message": null,
    "created_at": "2026-12-08T09:00:00Z",
    "updated_at": "2026-12-08T09:00:02Z"
  }
  ```
- **Error Responses:** `400 Bad Request`, `401 Unauthorized`, `413 Payload Too Large`, `422 Unprocessable Entity`

---

### `GET /api/v1/documents`

Lists all documents uploaded by the currently authenticated user, ordered newest first.

- **Authentication Required:** Yes (`access_token` cookie)
- **Request Body:** None
- **Success Response (`200 OK`):** `list[DocumentResponse]`
- **Error Responses:** `401 Unauthorized`

---

### `GET /api/v1/documents/{document_id}`

Returns metadata and processing status for a single document owned by the current user.

- **Authentication Required:** Yes (`access_token` cookie)
- **Request Body:** None
- **Success Response (`200 OK` — `DocumentResponse`):**
  ```json
  {
    "id": "8f14e45f-ea9c-4b88-9c3d-1234567890ab",
    "user_id": "550e8400-e29b-41d4-a716-446655440000",
    "filename": "DBMS_Notes.pdf",
    "file_type": "pdf",
    "file_size": 245120,
    "status": "completed",
    "error_message": null,
    "created_at": "2026-12-08T09:00:00Z",
    "updated_at": "2026-12-08T09:00:02Z"
  }
  ```
- **Error Responses:** `401 Unauthorized`, `404 Not Found`

---

### `GET /api/v1/documents/{document_id}/content`

Streams the original uploaded file (`application/pdf`, `text/markdown; charset=utf-8`, or `text/plain; charset=utf-8`) inline for in-app previewing.

- **Authentication Required:** Yes (`access_token` cookie)
- **Request Body:** None
- **Success Response (`200 OK`):** Inline binary or text file stream
- **Error Responses:** `401 Unauthorized`, `404 Not Found`

---

### `DELETE /api/v1/documents/{document_id}`

Deletes the document's vector chunks from ChromaDB, removes the physical file from disk, and deletes its metadata record from SQLite.

- **Authentication Required:** Yes (`access_token` cookie)
- **Request Body:** None
- **Success Response (`200 OK` — `DeleteDocumentResponse`):**
  ```json
  {
    "message": "Document deleted successfully.",
    "document_id": "8f14e45f-ea9c-4b88-9c3d-1234567890ab"
  }
  ```
- **Error Responses:** `401 Unauthorized`, `404 Not Found`

---

### `POST /api/v1/documents/ask`

Retrieves the top relevant document chunks owned by the authenticated user and generates a grounded answer with page-level citations using Groq (`openai/gpt-oss-20b`).

- **Authentication Required:** Yes (`access_token` cookie)
- **Request Body (`AskQuestionRequest`):**
  ```json
  {
    "question": "Explain the concept of database normalization.",
    "document_ids": ["8f14e45f-ea9c-4b88-9c3d-1234567890ab"]
  }
  ```

  - `question`: 2–2000 characters
  - `document_ids`: Optional list of `completed` document IDs owned by the user. If omitted, searches across all `completed` documents belonging to the authenticated user.
- **Success Response (`200 OK` — `AskQuestionResponse`):**
  ```json
  {
    "answer": "Database normalization organizes relational tables into normal forms to reduce data redundancy and improve data integrity.",
    "sources": [
      {
        "document_id": "8f14e45f-ea9c-4b88-9c3d-1234567890ab",
        "filename": "DBMS_Notes.pdf",
        "page_number": 2
      }
    ]
  }
  ```
- **Error Responses:** `401 Unauthorized`, `404 Not Found`, `422 Unprocessable Entity`, `502 Bad Gateway`, `503 Service Unavailable`

---

## 4. Planned Feature Endpoints (Upcoming Modules)

All routes below require authentication (`current_user: User = Depends(get_current_user)`).

### AI Notes

- `POST /api/v1/notes/generate`
- `POST /api/v1/notes/regenerate`
- `POST /api/v1/notes`

### Notes Library

- `GET /api/v1/notes`
- `GET /api/v1/notes/{id}`
- `PUT /api/v1/notes/{id}`
- `DELETE /api/v1/notes/{id}`

### Explain

- `POST /api/v1/explain`
- `POST /api/v1/explain/follow-up`

### Quizzes

- `POST /api/v1/quizzes/generate`
- `GET /api/v1/quizzes`
- `GET /api/v1/quizzes/{id}`
- `POST /api/v1/quizzes/{id}/submit`
- `GET /api/v1/quizzes/{id}/result`

### Flashcards

- `POST /api/v1/flashcards/generate`
- `GET /api/v1/flashcards`
- `GET /api/v1/flashcards/{id}`
- `POST /api/v1/flashcards/{id}/review`

### Learning Paths

- `POST /api/v1/learning-paths/generate`
- `GET /api/v1/learning-paths`
- `GET /api/v1/learning-paths/{id}`
- `PATCH /api/v1/learning-paths/{id}/topics/{topic_id}`

### Progress

- `GET /api/v1/progress/overview`
- `GET /api/v1/progress/quiz-history`
- `GET /api/v1/progress/activity`
- `GET /api/v1/progress/topics`

### Notes Export

- `GET /api/v1/notes/{id}/export?format=pdf`
- `GET /api/v1/notes/{id}/export?format=md`

### Exam Preparation (Extension)

- `POST /api/v1/exam-prep/papers`
- `GET /api/v1/exam-prep/papers`
- `DELETE /api/v1/exam-prep/papers/{id}`
- `POST /api/v1/exam-prep/analyze`
- `GET /api/v1/exam-prep/results`
- `GET /api/v1/exam-prep/questions/{id}`
