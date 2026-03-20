"""
Tests for the authentication router: JWT creation, validation, and protected routes.
"""

import pytest
from datetime import datetime, timedelta, timezone
from httpx import AsyncClient, ASGITransport
import jwt as pyjwt

from app.main import app
from app.config import settings


def _make_token(sub: str = "user-001", email: str = "test@example.com",
                name: str = "Test User", roles: list = None, expired: bool = False) -> str:
    """Helper to create a JWT for testing."""
    if roles is None:
        roles = ["user"]
    exp = datetime.now(timezone.utc) + (timedelta(hours=-1) if expired else timedelta(hours=24))
    payload = {"sub": sub, "email": email, "name": name, "roles": roles, "exp": exp}
    return pyjwt.encode(payload, settings.secret_key, algorithm=settings.jwt_algorithm)


@pytest.mark.anyio
async def test_health_check():
    """Health endpoint should return 200 with status healthy."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


@pytest.mark.anyio
async def test_mock_login_success():
    """Mock login should return a valid JWT for known test users."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post("/auth/login", json={
            "email": "demo@example.com",
            "password": "password123",
        })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "demo@example.com"
    assert data["token_type"] == "Bearer"


@pytest.mark.anyio
async def test_mock_login_wrong_password():
    """Mock login should reject invalid passwords."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post("/auth/login", json={
            "email": "demo@example.com",
            "password": "wrongpassword",
        })
    assert response.status_code == 401


@pytest.mark.anyio
async def test_mock_login_unknown_user():
    """Mock login should reject unknown users."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post("/auth/login", json={
            "email": "unknown@example.com",
            "password": "password123",
        })
    assert response.status_code == 401


@pytest.mark.anyio
async def test_get_profile_authenticated():
    """Authenticated users should be able to access their profile."""
    token = _make_token()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "test@example.com"


@pytest.mark.anyio
async def test_get_profile_no_token():
    """Unauthenticated requests should be rejected."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/auth/me")
    assert response.status_code == 403  # HTTPBearer returns 403 without credentials


@pytest.mark.anyio
async def test_get_profile_expired_token():
    """Expired tokens should be rejected."""
    token = _make_token(expired=True)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401


@pytest.mark.anyio
async def test_get_profile_invalid_token():
    """Malformed tokens should be rejected."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/auth/me", headers={"Authorization": "Bearer invalidtoken"})
    assert response.status_code == 401
