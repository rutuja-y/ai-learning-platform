import io
from pathlib import Path
from types import SimpleNamespace

import docx
import pymupdf as fitz
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings
from app.db.session import Base, get_db
from app.main import app
from app.rag import vector_store
from app.services import rag_service

SQLALCHEMY_TEST_DATABASE_URL = "sqlite:///:memory:"

test_engine = create_engine(
    SQLALCHEMY_TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def _build_sample_pdf_bytes(pages_text: list[str]) -> bytes:
    doc = fitz.open()
    for text in pages_text:
        page = doc.new_page()
        if text:
            page.insert_text((72, 72), text)
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


def _build_sample_docx_bytes(paragraphs: list[str]) -> bytes:
    doc = docx.Document()
    for text in paragraphs:
        doc.add_paragraph(text)
    buffer = io.BytesIO()
    doc.save(buffer)
    return buffer.getvalue()


@pytest.fixture()
def isolated_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    upload_dir = tmp_path / "uploads"
    chroma_dir = tmp_path / "chroma_data"

    monkeypatch.setattr(settings, "UPLOAD_DIR", str(upload_dir))
    monkeypatch.setattr(settings, "CHROMA_PERSIST_DIR", str(chroma_dir))
    monkeypatch.setattr(settings, "GROQ_API_KEY", "test-groq-key")

    vector_store.get_chroma_client.cache_clear()

    class DummyCompletions:
        def create(self, **kwargs):
            return SimpleNamespace(
                choices=[
                    SimpleNamespace(
                        message=SimpleNamespace(
                            content="Database normalization eliminates redundancy by organizing tables into normal forms."
                        )
                    )
                ]
            )

    class DummyGroqClient:
        def __init__(self, api_key: str):
            self.chat = SimpleNamespace(completions=DummyCompletions())

    monkeypatch.setattr(rag_service, "Groq", DummyGroqClient)

    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    yield {"upload_dir": upload_dir, "chroma_dir": chroma_dir}

    app.dependency_overrides.clear()
    vector_store.get_chroma_client.cache_clear()
    Base.metadata.drop_all(bind=test_engine)


def _register_and_login(client: TestClient, name: str, email: str) -> None:
    reg = client.post(
        "/api/v1/auth/register",
        json={"name": name, "email": email, "password": "StrongPassword123"},
    )
    assert reg.status_code == 201
    login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "StrongPassword123"},
    )
    assert login.status_code == 200


def _create_workspace(client: TestClient, title: str = "Test Workspace") -> str:
    res = client.post("/api/v1/workspaces", json={"title": title})
    assert res.status_code == 201
    return res.json()["id"]


def test_unauthenticated_upload_returns_401(isolated_env):
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/documents/upload",
            data={"workspace_id": "00000000-0000-0000-0000-000000000000"},
            files={"file": ("notes.txt", b"Sample study notes content.", "text/plain")},
        )
        assert res.status_code == 401


def test_upload_validation_rejects_invalid_and_empty_files(isolated_env):
    with TestClient(app) as client:
        _register_and_login(client, "Student One", "student1@example.com")
        workspace_id = _create_workspace(client, "Validation Workspace")

        # Unsupported file extension
        bad_ext = client.post(
            "/api/v1/documents/upload",
            data={"workspace_id": workspace_id},
            files={"file": ("image.png", b"\x89PNG\r\n", "image/png")},
        )
        assert bad_ext.status_code == 400

        # Spoofed PDF header
        fake_pdf = client.post(
            "/api/v1/documents/upload",
            data={"workspace_id": workspace_id},
            files={"file": ("fake.pdf", b"Not actually a PDF", "application/pdf")},
        )
        assert fake_pdf.status_code == 400

        # Empty/blank PDF (no selectable text)
        blank_pdf_bytes = _build_sample_pdf_bytes([""])
        blank_pdf = client.post(
            "/api/v1/documents/upload",
            data={"workspace_id": workspace_id},
            files={"file": ("blank.pdf", blank_pdf_bytes, "application/pdf")},
        )
        assert blank_pdf.status_code == 422


def test_end_to_end_rag_and_cross_user_isolation(isolated_env):
    pdf_bytes = _build_sample_pdf_bytes(
        [
            "Page 1: Introduction to relational database design.",
            "Page 2: Database normalization organizes tables into 1NF, 2NF, and 3NF to eliminate redundancy.",
        ]
    )
    docx_bytes = _build_sample_docx_bytes(
        [
            "Distributed Consensus Algorithms",
            "Proof of Stake selects block validators proportionally to their locked stake.",
        ]
    )

    with TestClient(app) as student_a, TestClient(app) as student_b:
        _register_and_login(student_a, "Student A", "studenta@example.com")
        _register_and_login(student_b, "Student B", "studentb@example.com")

        ws_a = _create_workspace(student_a, "DBMS & Blockchain")
        _create_workspace(student_b, "Student B Workspace")

        # 1. Student A uploads PDF, Text, and DOCX files (3 files max per workspace)
        upload_pdf = student_a.post(
            "/api/v1/documents/upload",
            data={"workspace_id": ws_a},
            files={"file": ("DBMS_Notes.pdf", pdf_bytes, "application/pdf")},
        )
        assert upload_pdf.status_code == 201
        pdf_doc = upload_pdf.json()
        assert pdf_doc["status"] == "completed"
        doc_id = pdf_doc["id"]

        upload_txt = student_a.post(
            "/api/v1/documents/upload",
            data={"workspace_id": ws_a},
            files={
                "file": (
                    "OS_Summary.txt",
                    b"Operating systems manage CPU scheduling, memory, and file systems.",
                    "text/plain",
                )
            },
        )
        assert upload_txt.status_code == 201
        assert upload_txt.json()["status"] == "completed"

        upload_docx = student_a.post(
            "/api/v1/documents/upload",
            data={"workspace_id": ws_a},
            files={
                "file": (
                    "Consensus_Notes.docx",
                    docx_bytes,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert upload_docx.status_code == 201
        assert upload_docx.json()["status"] == "completed"

        # 4th upload in the same workspace is rejected with 400
        upload_fourth = student_a.post(
            "/api/v1/documents/upload",
            data={"workspace_id": ws_a},
            files={
                "file": (
                    "Extra_Notes.md",
                    b"# Extra Notes\nThis exceeds the 3-file workspace limit.",
                    "text/markdown",
                )
            },
        )
        assert upload_fourth.status_code == 400

        # 2. Student A previews uploaded content
        preview_res = student_a.get(f"/api/v1/documents/{doc_id}/content")
        assert preview_res.status_code == 200
        assert preview_res.headers["content-type"].startswith("application/pdf")

        # 3. Student A asks a grounded question and receives citations without page numbers
        ask_res = student_a.post(
            "/api/v1/documents/ask",
            json={
                "question": "How does database normalization reduce redundancy?",
                "workspace_id": ws_a,
                "document_ids": [doc_id],
                "mode": "qa",
                "style": "beginner",
            },
        )
        assert ask_res.status_code == 200
        ask_data = ask_res.json()
        assert "normalization" in ask_data["answer"].lower()
        assert len(ask_data["sources"]) >= 1
        assert all(src["document_id"] == doc_id for src in ask_data["sources"])
        assert ask_data["sources"][0]["filename"] == "DBMS_Notes.pdf"
        assert "page_number" not in ask_data["sources"][0]

        # 4. Workspace chat history persists user and assistant messages
        history_res = student_a.get(f"/api/v1/workspaces/{ws_a}/messages")
        assert history_res.status_code == 200
        history_items = history_res.json()
        assert len(history_items) == 2
        assert history_items[0]["role"] == "user"
        assert history_items[1]["role"] == "assistant"
        assert history_items[1]["sources"][0]["filename"] == "DBMS_Notes.pdf"

        # 5. Student B cannot see, preview, query, or delete Student A's workspace or document
        assert student_b.get("/api/v1/documents").json() == []
        assert student_b.get(f"/api/v1/workspaces/{ws_a}").status_code == 404
        assert student_b.get(f"/api/v1/workspaces/{ws_a}/messages").status_code == 404
        assert student_b.get(f"/api/v1/documents/{doc_id}").status_code == 404
        assert student_b.get(f"/api/v1/documents/{doc_id}/content").status_code == 404
        assert student_b.delete(f"/api/v1/documents/{doc_id}").status_code == 404

        cross_ask = student_b.post(
            "/api/v1/documents/ask",
            json={
                "question": "What is normalization?",
                "workspace_id": ws_a,
            },
        )
        assert cross_ask.status_code == 404

        # 6. Student A deletes the PDF and verifies metadata, file, and vectors are removed
        del_res = student_a.delete(f"/api/v1/documents/{doc_id}")
        assert del_res.status_code == 200

        assert student_a.get(f"/api/v1/documents/{doc_id}").status_code == 404
        chunks_after_delete = vector_store.get_document_chunks(
            user_id=pdf_doc["user_id"],
            document_id=doc_id,
        )
        assert len(chunks_after_delete["ids"]) == 0