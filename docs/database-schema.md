# Database Schema

**Relational Database Engine:** SQLite (`sqlite:///./app.db` in development)  
**ORM:** SQLAlchemy 2.0 (`Base` imported from `app.db.session`)  
**Vector Database:** ChromaDB (`backend/chroma_data/`, persistent local client)

---

## 1. `users` Table (Module 1 — Completed)

| Column            | SQLAlchemy Type           | Constraints                   | Description                                     |
| ----------------- | ------------------------- | ----------------------------- | ----------------------------------------------- |
| `id`              | `String(36)`              | `PRIMARY KEY`                 | UUIDv4 string generated automatically           |
| `name`            | `String(100)`             | `NOT NULL`                    | User's full display name                        |
| `email`           | `String(255)`             | `UNIQUE`, `INDEX`, `NOT NULL` | Normalized lowercase email address              |
| `hashed_password` | `String(255)`             | `NOT NULL`                    | Argon2 password hash (never returned by API)    |
| `is_active`       | `Boolean`                 | `NOT NULL`, `DEFAULT True`    | Whether the user account is enabled             |
| `created_at`      | `DateTime(timezone=True)` | `NOT NULL`                    | UTC timestamp when the account was created      |
| `updated_at`      | `DateTime(timezone=True)` | `NOT NULL`                    | UTC timestamp when the account was last updated |

---

## 2. `documents` Table (Module 4 — Completed)

Stores metadata and processing status for uploaded study documents (`pdf`, `md`, `txt`).

| Column          | SQLAlchemy Type           | Constraints                                   | Description                                                       |
| --------------- | ------------------------- | --------------------------------------------- | ----------------------------------------------------------------- |
| `id`            | `String(36)`              | `PRIMARY KEY`                                 | UUIDv4 document identifier                                        |
| `user_id`       | `String(36)`              | `FOREIGN KEY (users.id)`, `INDEX`, `NOT NULL` | Owner of the document (`ON DELETE CASCADE`)                       |
| `filename`      | `String(255)`             | `NOT NULL`                                    | Sanitized original uploaded filename                              |
| `file_path`     | `String(500)`             | `NOT NULL`                                    | Internal storage path (`uploads/documents/{user_id}/{id}.{ext}`)  |
| `file_type`     | `String(20)`              | `NOT NULL`                                    | Document format (`pdf`, `md`, or `txt`)                           |
| `file_size`     | `Integer`                 | `NOT NULL`                                    | File size in bytes                                                |
| `status`        | `String(20)`              | `NOT NULL`, `DEFAULT 'uploaded'`              | Pipeline status (`uploaded`, `processing`, `completed`, `failed`) |
| `error_message` | `Text`                    | `NULLABLE`                                    | Failure details when extraction or indexing fails                 |
| `created_at`    | `DateTime(timezone=True)` | `NOT NULL`                                    | UTC timestamp when the file was uploaded                          |
| `updated_at`    | `DateTime(timezone=True)` | `NOT NULL`                                    | UTC timestamp when the record was last updated                    |

---

## 3. `notes` Table (Module 3 — Completed)

Stores AI-generated and user-edited study notes owned by individual students.

| Column          | SQLAlchemy Type           | Constraints                                   | Description                                                                      |
| --------------- | ------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------- |
| `id`            | `String(36)`              | `PRIMARY KEY`                                 | UUIDv4 note identifier                                                           |
| `user_id`       | `String(36)`              | `FOREIGN KEY (users.id)`, `INDEX`, `NOT NULL` | Owner of the note (`ON DELETE CASCADE`)                                          |
| `title`         | `String(255)`             | `NOT NULL`                                    | Note title                                                                       |
| `topic`         | `String(200)`             | `INDEX`, `NOT NULL`                           | Study topic subject                                                              |
| `introduction`  | `Text`                    | `NOT NULL`                                    | Introductory overview                                                            |
| `sections`      | `JSON`                    | `NOT NULL`                                    | Array of `{"heading": str, "content": str}` objects                              |
| `key_takeaways` | `JSON`                    | `NOT NULL`                                    | Array of summary takeaway strings                                                |
| `conclusion`    | `Text`                    | `NOT NULL`                                    | Concluding summary                                                               |
| `level`         | `String(30)`              | `NOT NULL`                                    | Difficulty level (`beginner`, `intermediate`, `advanced`)                        |
| `length`        | `String(30)`              | `NOT NULL`                                    | Target length (`short`, `medium`, `detailed`)                                    |
| `purpose`       | `String(50)`              | `NOT NULL`                                    | Study purpose (`exam_preparation`, `conceptual_understanding`, `quick_revision`) |
| `created_at`    | `DateTime(timezone=True)` | `NOT NULL`                                    | UTC timestamp when the note was saved                                            |
| `updated_at`    | `DateTime(timezone=True)` | `NOT NULL`                                    | UTC timestamp when the note was last modified                                    |

---

## 4. ChromaDB Vector Collection (Module 4 — Completed)

- **Collection Name:** `study_documents`
- **Persistence Directory:** `backend/chroma_data/` (ignored by Git)
- **Similarity Space:** Cosine (`hnsw:space = cosine`)
- **Embedding Model:** `all-MiniLM-L6-v2` (384-dimensional L2-normalized vectors)
- **Record Structure:**
  - `id`: Deterministic `{document_id}_chunk_{chunk_index}` string for idempotent upserts
  - `document`: Extracted chunk text
  - `embedding`: 384-float vector
  - `metadata`:
    - `user_id` (`str`): Owner UUID used to filter every retrieval and deletion query
    - `document_id` (`str`): Parent document UUID
    - `filename` (`str`): Original document filename for source citations
    - `chunk_index` (`int`): 0-based sequential chunk index
    - `page_number` (`int`): 1-based source page number (`1` for `.md` and `.txt` files)

---

## 5. Foreign Key Convention for Upcoming Tables

All user-owned tables (`quizzes`, `flashcards`, `learning_paths`, `exam_papers`) must include a `user_id` foreign key pointing to `users.id`:

```python
from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

user_id: Mapped[str] = mapped_column(
    String(36),
    ForeignKey("users.id", ondelete="CASCADE"),
    index=True,
    nullable=False,
)
```
