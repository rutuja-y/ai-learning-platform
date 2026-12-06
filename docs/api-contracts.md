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

| HTTP Status                | Meaning           | Common Cause                                                  |
| -------------------------- | ----------------- | ------------------------------------------------------------- |
| `200 OK`                   | Request succeeded | Successful login, logout, or resource fetch                   |
| `201 Created`              | Resource created  | Successful user registration or resource creation             |
| `400 Bad Request`          | Invalid request   | Malformed input or business rule violation                    |
| `401 Unauthorized`         | Unauthenticated   | Missing, invalid, or expired `access_token` cookie            |
| `403 Forbidden`            | Forbidden         | Inactive user or attempting to access another user's resource |
| `404 Not Found`            | Resource missing  | Requested item ID does not exist                              |
| `409 Conflict`             | Resource conflict | Email address already registered                              |
| `422 Unprocessable Entity` | Validation error  | Pydantic schema validation failure                            |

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

## 3. Planned Feature Endpoints (Upcoming Modules)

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

### Documents & RAG

- `POST /api/v1/documents/upload`
- `GET /api/v1/documents`
- `GET /api/v1/documents/{id}`
- `DELETE /api/v1/documents/{id}`
- `POST /api/v1/documents/{id}/chat`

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
