"""
FastAPI dependency injection functions for authentication and workspace resolution.
"""

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt
from typing import Optional

from app.config import settings
from app.models.schemas import User

security = HTTPBearer()

# ── In-memory stores (production would use a database) ────────────────────────

user_sessions: dict[str, dict] = {}
workspaces_db: dict[str, dict] = {}
documents_db: dict[str, dict] = {}
chat_history_db: dict[str, list[dict]] = {}
agents_db: dict[str, dict] = {}


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> User:
    """Extract and validate the current user from the JWT bearer token.

    Raises:
        HTTPException: 401 if token is expired or invalid.
    """
    token = credentials.credentials
    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        return User(
            id=payload["sub"],
            email=payload["email"],
            name=payload["name"],
            roles=payload.get("roles", []),
        )
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired",
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
        )


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that ensures the current user has the admin role.

    Raises:
        HTTPException: 403 if user lacks admin role.
    """
    if "admin" not in current_user.roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user


def get_workspace_or_404(workspace_id: str, user_id: str) -> dict:
    """Retrieve a workspace by ID and verify ownership.

    Args:
        workspace_id: The workspace identifier.
        user_id: The requesting user's ID.

    Raises:
        HTTPException: 404 if workspace not found, 403 if not the owner.
    """
    workspace = workspaces_db.get(workspace_id)
    if not workspace:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workspace not found",
        )
    if workspace["owner_id"] != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this workspace",
        )
    return workspace
