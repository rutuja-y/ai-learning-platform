import json
from unittest.mock import AsyncMock, patch

from fastapi import HTTPException, status
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

VALID_PAYLOAD = {
    "topic": "Operating Systems",
    "level": "intermediate",
    "length": "medium",
    "purpose": "conceptual_understanding",
}

MOCK_LLM_JSON = json.dumps(
    {
        "title": "Operating Systems: Core Concepts",
        "introduction": "An operating system manages hardware and software resources.",
        "sections": [
            {
                "heading": "Process Management",
                "content": "Processes are programs in execution managed via scheduling.",
            }
        ],
        "key_takeaways": [
            "OS abstracts hardware for applications.",
            "Scheduling balances CPU utilization and fairness.",
        ],
        "conclusion": "Understanding OS fundamentals is essential for systems engineering.",
    }
)


def get_authenticated_client() -> TestClient:
    auth_client = TestClient(app)
    res = auth_client.post(
        "/api/v1/auth/login",
        json={"email": "demo@ailearning.com", "password": "DemoUser123!"},
    )
    assert res.status_code == 200
    return auth_client


def test_generate_notes_unauthenticated():
    unauth_client = TestClient(app)
    res = unauth_client.post("/api/v1/notes/generate", json=VALID_PAYLOAD)
    assert res.status_code == 401


def test_generate_notes_validation_errors():
    auth_client = get_authenticated_client()

    # Blank topic
    res_blank = auth_client.post(
        "/api/v1/notes/generate",
        json={**VALID_PAYLOAD, "topic": "   "},
    )
    assert res_blank.status_code == 422

    # Invalid enum values
    res_invalid = auth_client.post(
        "/api/v1/notes/generate",
        json={**VALID_PAYLOAD, "level": "expert"},
    )
    assert res_invalid.status_code == 422


@patch("app.services.notes_service.generate_completion", new_callable=AsyncMock)
def test_generate_notes_success(mock_completion):
    mock_completion.return_value = MOCK_LLM_JSON
    auth_client = get_authenticated_client()

    res = auth_client.post("/api/v1/notes/generate", json=VALID_PAYLOAD)
    assert res.status_code == 200
    data = res.json()
    assert data["title"] == "Operating Systems: Core Concepts"
    assert len(data["sections"]) == 1
    assert len(data["key_takeaways"]) == 2
    assert data["generation_parameters"] == VALID_PAYLOAD


@patch("app.services.notes_service.generate_completion", new_callable=AsyncMock)
def test_generate_notes_malformed_llm_json(mock_completion):
    mock_completion.return_value = "Not valid JSON from model"
    auth_client = get_authenticated_client()

    res = auth_client.post("/api/v1/notes/generate", json=VALID_PAYLOAD)
    assert res.status_code == 502


@patch("app.services.notes_service.generate_completion", new_callable=AsyncMock)
def test_generate_notes_llm_timeout(mock_completion):
    mock_completion.side_effect = HTTPException(
        status_code=status.HTTP_504_GATEWAY_TIMEOUT,
        detail="LLM request timed out.",
    )
    auth_client = get_authenticated_client()

    res = auth_client.post("/api/v1/notes/generate", json=VALID_PAYLOAD)
    assert res.status_code == 504