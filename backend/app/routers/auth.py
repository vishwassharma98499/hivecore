"""
Authentication router supporting Azure AD SSO with PKCE and local mock authentication.
"""

import hashlib
import logging
from datetime import datetime, timedelta, timezone

import httpx
import jwt as pyjwt
from fastapi import APIRouter, Depends, HTTPException, status
from jwt import PyJWKClient

from app.config import settings
from app.dependencies import get_current_user, user_sessions
from app.models.schemas import LoginRequest, TokenRequest, TokenResponse, User

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth", tags=["Authentication"])

# ── Mock Users (local dev) ────────────────────────────────────────────────────

MOCK_USERS = {
    "demo@example.com": {
        "id": "user-001",
        "email": "demo@example.com",
        "password": hashlib.sha256("password123".encode()).hexdigest(),
        "name": "Demo User",
        "roles": ["user"],
    },
    "admin@example.com": {
        "id": "user-002",
        "email": "admin@example.com",
        "password": hashlib.sha256("admin123".encode()).hexdigest(),
        "name": "Admin User",
        "roles": ["user", "admin"],
    },
}


def _create_app_token(user_data: dict) -> str:
    """Create an application JWT from user data.

    Args:
        user_data: Dict containing at minimum 'id', 'email', 'name', and 'roles'.

    Returns:
        Signed JWT string.
    """
    payload = {
        "sub": user_data["id"],
        "email": user_data["email"],
        "name": user_data["name"],
        "roles": user_data.get("roles", []),
        "exp": datetime.now(timezone.utc) + timedelta(hours=settings.token_expiry_hours),
    }
    return pyjwt.encode(payload, settings.secret_key, algorithm=settings.jwt_algorithm)


# ── Azure AD Token Exchange ───────────────────────────────────────────────────

async def _exchange_code_for_token(code: str, code_verifier: str) -> dict:
    """Exchange an OAuth2 authorization code for Azure AD tokens.

    Args:
        code: Authorization code from the redirect.
        code_verifier: PKCE code verifier.

    Returns:
        Token response dict from Azure AD.

    Raises:
        HTTPException: If the token exchange fails.
    """
    async with httpx.AsyncClient() as client:
        response = await client.post(
            settings.azure_token_endpoint,
            data={
                "client_id": settings.azure_client_id,
                "client_secret": settings.azure_client_secret,
                "code": code,
                "redirect_uri": settings.redirect_uri,
                "grant_type": "authorization_code",
                "code_verifier": code_verifier,
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        if response.status_code != 200:
            logger.error("Azure token exchange failed: %s", response.text)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Token exchange failed: {response.text}",
            )
        return response.json()


async def _validate_azure_token(token: str) -> dict:
    """Validate and decode an Azure AD JWT token.

    Args:
        token: The id_token from Azure AD.

    Returns:
        Decoded token claims.

    Raises:
        HTTPException: If the token is expired or invalid.
    """
    try:
        jwks_client = PyJWKClient(settings.azure_jwks_uri)
        signing_key = jwks_client.get_signing_key_from_jwt(token)
        decoded = pyjwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            audience=settings.azure_client_id,
            issuer=f"https://login.microsoftonline.com/{settings.azure_tenant_id}/v2.0",
        )
        return decoded
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token has expired")
    except pyjwt.InvalidTokenError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=f"Invalid token: {exc}")


# ── Routes ────────────────────────────────────────────────────────────────────

@router.post("/token", response_model=TokenResponse)
async def exchange_token(token_request: TokenRequest):
    """Exchange an Azure AD authorization code for an application JWT.

    This is used by the frontend after the OAuth redirect.
    """
    azure_tokens = await _exchange_code_for_token(
        token_request.code,
        token_request.code_verifier,
    )
    user_data = await _validate_azure_token(azure_tokens["id_token"])
    app_token = _create_app_token({
        "id": user_data["oid"],
        "email": user_data.get("email") or user_data.get("preferred_username"),
        "name": user_data.get("name"),
        "roles": user_data.get("roles", []),
    })

    user_sessions[user_data["oid"]] = {
        "logged_in_at": datetime.now(timezone.utc).isoformat(),
        "email": user_data.get("email") or user_data.get("preferred_username"),
    }

    return TokenResponse(
        access_token=app_token,
        token_type="Bearer",
        expires_in=settings.token_expiry_hours * 3600,
        user={
            "id": user_data["oid"],
            "email": user_data.get("email") or user_data.get("preferred_username"),
            "name": user_data.get("name"),
            "roles": user_data.get("roles", []),
        },
    )


@router.post("/login", response_model=TokenResponse)
async def mock_login(credentials: LoginRequest):
    """Mock email/password login for local development without Azure AD.

    Uses pre-configured test users.
    """
    user = MOCK_USERS.get(credentials.email)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    password_hash = hashlib.sha256(credentials.password.encode()).hexdigest()
    if password_hash != user["password"]:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    app_token = _create_app_token(user)
    user_sessions[user["id"]] = {
        "logged_in_at": datetime.now(timezone.utc).isoformat(),
        "email": user["email"],
    }

    return TokenResponse(
        access_token=app_token,
        token_type="Bearer",
        expires_in=settings.token_expiry_hours * 3600,
        user={
            "id": user["id"],
            "email": user["email"],
            "name": user["name"],
            "roles": user["roles"],
        },
    )


@router.post("/logout")
async def logout(current_user: User = Depends(get_current_user)):
    """Invalidate the current user session."""
    user_sessions.pop(current_user.id, None)
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=User)
async def get_profile(current_user: User = Depends(get_current_user)):
    """Return the currently authenticated user's profile."""
    return current_user
