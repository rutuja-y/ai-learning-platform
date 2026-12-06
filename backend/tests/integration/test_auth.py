from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.dependencies import COOKIE_NAME
from app.core.security import create_access_token
from app.db.session import Base, get_db
from app.main import app

SQLALCHEMY_TEST_DATABASE_URL = "sqlite:///:memory:"

test_engine = create_engine(
    SQLALCHEMY_TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture()
def client():
    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=test_engine)


def test_register_user_success(client: TestClient):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Alice Tester",
            "email": "alice@example.com",
            "password": "StrongPassword123",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "alice@example.com"
    assert data["name"] == "Alice Tester"
    assert data["is_active"] is True
    assert "id" in data
    assert "hashed_password" not in data


def test_register_duplicate_email_returns_409(client: TestClient):
    payload = {
        "name": "Alice Tester",
        "email": "alice@example.com",
        "password": "StrongPassword123",
    }
    first = client.post("/api/v1/auth/register", json=payload)
    assert first.status_code == 201

    duplicate = client.post("/api/v1/auth/register", json=payload)
    assert duplicate.status_code == 409


def test_register_invalid_payload_returns_422(client: TestClient):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "name": "A",
            "email": "not-an-email",
            "password": "short",
        },
    )
    assert response.status_code == 422


def test_login_and_access_protected_me_endpoint(client: TestClient):
    client.post(
        "/api/v1/auth/register",
        json={
            "name": "Bob Learner",
            "email": "bob@example.com",
            "password": "StrongPassword123",
        },
    )

    login_response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "bob@example.com",
            "password": "StrongPassword123",
        },
    )
    assert login_response.status_code == 200
    assert COOKIE_NAME in login_response.cookies

    me_response = client.get("/api/v1/auth/me")
    assert me_response.status_code == 200
    assert me_response.json()["email"] == "bob@example.com"


def test_login_wrong_password_returns_401(client: TestClient):
    client.post(
        "/api/v1/auth/register",
        json={
            "name": "Bob Learner",
            "email": "bob@example.com",
            "password": "StrongPassword123",
        },
    )

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "bob@example.com",
            "password": "WrongPassword999",
        },
    )
    assert response.status_code == 401


def test_me_without_cookie_returns_401(client: TestClient):
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401


def test_me_with_expired_token_returns_401(client: TestClient):
    expired_token = create_access_token(
        subject="00000000-0000-0000-0000-000000000000",
        expires_delta=timedelta(minutes=-5),
    )
    client.cookies.set(COOKIE_NAME, expired_token)

    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401


def test_logout_clears_session(client: TestClient):
    client.post(
        "/api/v1/auth/register",
        json={
            "name": "Charlie Student",
            "email": "charlie@example.com",
            "password": "StrongPassword123",
        },
    )
    client.post(
        "/api/v1/auth/login",
        json={
            "email": "charlie@example.com",
            "password": "StrongPassword123",
        },
    )

    logout_response = client.post("/api/v1/auth/logout")
    assert logout_response.status_code == 200

    me_after_logout = client.get("/api/v1/auth/me")
    assert me_after_logout.status_code == 401