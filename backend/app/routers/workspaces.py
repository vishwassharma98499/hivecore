"""
Workspace management router for multi-tenant isolation.
Each workspace provides isolated documents, vectors, chat history, and agents.
"""

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_current_user, workspaces_db, get_workspace_or_404
from app.models.schemas import User, Workspace, WorkspaceCreate, WorkspaceUpdate

router = APIRouter(prefix="/api/workspaces", tags=["Workspaces"])


@router.post("", response_model=Workspace, status_code=status.HTTP_201_CREATED)
async def create_workspace(
    body: WorkspaceCreate,
    current_user: User = Depends(get_current_user),
):
    """Create a new workspace owned by the current user.

    Each workspace provides isolated storage for documents, embeddings,
    chat history, and agents.
    """
    workspace_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    workspace = {
        "id": workspace_id,
        "name": body.name,
        "description": body.description,
        "owner_id": current_user.id,
        "created_at": now,
        "updated_at": now,
    }
    workspaces_db[workspace_id] = workspace
    return Workspace(**workspace)


@router.get("", response_model=list[Workspace])
async def list_workspaces(current_user: User = Depends(get_current_user)):
    """List all workspaces owned by the current user."""
    user_workspaces = [
        Workspace(**ws)
        for ws in workspaces_db.values()
        if ws["owner_id"] == current_user.id
    ]
    return sorted(user_workspaces, key=lambda w: w.created_at, reverse=True)


@router.get("/{workspace_id}", response_model=Workspace)
async def get_workspace(
    workspace_id: str,
    current_user: User = Depends(get_current_user),
):
    """Get a single workspace by ID."""
    ws = get_workspace_or_404(workspace_id, current_user.id)
    return Workspace(**ws)


@router.put("/{workspace_id}", response_model=Workspace)
async def update_workspace(
    workspace_id: str,
    body: WorkspaceUpdate,
    current_user: User = Depends(get_current_user),
):
    """Update workspace name or description."""
    ws = get_workspace_or_404(workspace_id, current_user.id)

    if body.name is not None:
        ws["name"] = body.name
    if body.description is not None:
        ws["description"] = body.description
    ws["updated_at"] = datetime.now(timezone.utc).isoformat()
    workspaces_db[workspace_id] = ws

    return Workspace(**ws)


@router.delete("/{workspace_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_workspace(
    workspace_id: str,
    current_user: User = Depends(get_current_user),
):
    """Delete a workspace and clean up its associated resources."""
    get_workspace_or_404(workspace_id, current_user.id)

    # Clean up vector collection
    try:
        from app.services.embeddings import delete_collection
        delete_collection(workspace_id)
    except Exception:
        pass  # ChromaDB might not be available in all environments

    del workspaces_db[workspace_id]
