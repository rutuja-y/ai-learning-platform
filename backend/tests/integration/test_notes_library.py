import uuid
from fastapi.testclient import TestClient

from app.main import app

SAMPLE_NOTE_PAYLOAD = {
    "title": "Introduction to Neural Networks",
    "topic": "Deep Learning",
    "introduction": "Neural networks are computing systems inspired by biological brains.",
    "sections": [
        {
            "heading": "Perceptrons and Layers",
            "content": "Input, hidden, and output layers transform weighted inputs via activation functions.",
        }
    ],
    "key_takeaways": [
        "Activation functions introduce non-linearity.",
        "Backpropagation updates weights using gradient descent.",
    ],
    "conclusion": "Neural networks form the foundation of modern deep learning.",
    "level": "intermediate",
    "length": "medium",
    "purpose": "exam_preparation",
}


def create_authenticated_client(email: str, name: str = "Test Student") -> TestClient:
    user_client = TestClient(app)
    password = "StrongPassword123!"
    reg_res = user_client.post(
        "/api/v1/auth/register",
        json={"name": name, "email": email, "password": password},
    )
    assert reg_res.status_code in (200, 201)

    login_res = user_client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert login_res.status_code == 200
    assert user_client.cookies.get("access_token") is not None
    return user_client


def test_notes_library_requires_authentication():
    anon_client = TestClient(app)
    assert anon_client.get("/api/v1/notes/").status_code == 401
    assert anon_client.post("/api/v1/notes/", json=SAMPLE_NOTE_PAYLOAD).status_code == 401


def test_notes_library_crud_search_and_ownership_isolation():
    user_a_email = f"student_a_{uuid.uuid4().hex[:8]}@example.com"
    user_b_email = f"student_b_{uuid.uuid4().hex[:8]}@example.com"

    client_a = create_authenticated_client(user_a_email, "Student A")
    client_b = create_authenticated_client(user_b_email, "Student B")

    # 1. Save note as User A
    create_res = client_a.post("/api/v1/notes/", json=SAMPLE_NOTE_PAYLOAD)
    assert create_res.status_code == 201
    created = create_res.json()
    note_id = created["id"]
    assert created["title"] == SAMPLE_NOTE_PAYLOAD["title"]

    # 2. List & search notes as User A
    list_res = client_a.get(
        "/api/v1/notes/",
        params={"search": "neural", "level": "intermediate"},
    )
    assert list_res.status_code == 200
    assert any(n["id"] == note_id for n in list_res.json()["notes"])

    # 3. User B cannot view, edit, or delete User A's note (404)
    assert client_b.get(f"/api/v1/notes/{note_id}").status_code == 404
    assert (
        client_b.put(
            f"/api/v1/notes/{note_id}",
            json={"title": "Hacked Title"},
        ).status_code
        == 404
    )
    assert client_b.delete(f"/api/v1/notes/{note_id}").status_code == 404

    # 4. User A can view & edit own note
    detail_res = client_a.get(f"/api/v1/notes/{note_id}")
    assert detail_res.status_code == 200
    assert detail_res.json()["introduction"] == SAMPLE_NOTE_PAYLOAD["introduction"]

    update_res = client_a.put(
        f"/api/v1/notes/{note_id}",
        json={"title": "Updated Neural Networks Guide"},
    )
    assert update_res.status_code == 200
    assert update_res.json()["title"] == "Updated Neural Networks Guide"

    # 5. User A deletes own note
    delete_res = client_a.delete(f"/api/v1/notes/{note_id}")
    assert delete_res.status_code == 200
    assert client_a.get(f"/api/v1/notes/{note_id}").status_code == 404