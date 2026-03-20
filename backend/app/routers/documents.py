"""
Document management router: upload, list, and delete documents with RAG processing.
Uploaded documents are extracted, chunked, embedded, and stored in ChromaDB.
"""

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.config import settings
from app.dependencies import (
    get_current_user,
    get_workspace_or_404,
    documents_db,
)
from app.models.schemas import Document, DocumentList, User
from app.services.embeddings import add_chunks, delete_document_chunks
from app.services.rag import chunk_text, extract_text

router = APIRouter(prefix="/api/documents", tags=["Documents"])

MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB


@router.post("/upload", response_model=Document, status_code=status.HTTP_201_CREATED)
async def upload_document(
    workspace_id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """Upload a document, extract text, chunk, and embed into the workspace vector store.

    Supported file types: PDF (.pdf), plain text (.txt), markdown (.md), CSV (.csv).

    Args:
        workspace_id: Target workspace for the document.
        file: The uploaded file.
    """
    get_workspace_or_404(workspace_id, current_user.id)

    # Validate file
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename is required")

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large. Maximum size is {MAX_FILE_SIZE // (1024 * 1024)} MB",
        )

    content_type = file.content_type or "application/octet-stream"

    # Extract text
    try:
        text = extract_text(file_bytes, content_type, file.filename)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    if not text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No text content could be extracted from the file",
        )

    # Chunk the text
    chunks = chunk_text(text, chunk_size=settings.chunk_size, chunk_overlap=settings.chunk_overlap)
    if not chunks:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Text chunking produced no results")

    # Generate document ID and store embeddings
    doc_id = str(uuid.uuid4())
    try:
        chunk_count = add_chunks(workspace_id, doc_id, file.filename, chunks)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to store embeddings: {exc}",
        )

    # Save document metadata
    now = datetime.now(timezone.utc).isoformat()
    doc_record = {
        "id": doc_id,
        "workspace_id": workspace_id,
        "filename": file.filename,
        "content_type": content_type,
        "size_bytes": len(file_bytes),
        "chunk_count": chunk_count,
        "uploaded_at": now,
    }
    documents_db[doc_id] = doc_record

    return Document(**doc_record)


@router.get("", response_model=DocumentList)
async def list_documents(
    workspace_id: str,
    current_user: User = Depends(get_current_user),
):
    """List all documents in a workspace."""
    get_workspace_or_404(workspace_id, current_user.id)

    docs = [
        Document(**doc)
        for doc in documents_db.values()
        if doc["workspace_id"] == workspace_id
    ]
    docs.sort(key=lambda d: d.uploaded_at, reverse=True)
    return DocumentList(documents=docs, total=len(docs))


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
):
    """Delete a document and its vector embeddings.

    Verifies the document belongs to a workspace owned by the current user.
    """
    doc = documents_db.get(document_id)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    get_workspace_or_404(doc["workspace_id"], current_user.id)

    # Remove vectors
    try:
        delete_document_chunks(doc["workspace_id"], document_id)
    except Exception:
        pass  # Best effort cleanup

    del documents_db[document_id]
