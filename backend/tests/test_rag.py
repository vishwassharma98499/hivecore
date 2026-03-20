"""
Tests for the RAG pipeline: text extraction, chunking, and document routes.
"""

import pytest
from httpx import AsyncClient, ASGITransport
from datetime import datetime, timedelta, timezone
import jwt as pyjwt
import io

from app.main import app
from app.config import settings
from app.services.rag import chunk_text, extract_text_from_plain
from app.dependencies import workspaces_db, documents_db


def _make_token(sub: str = "user-001", email: str = "test@example.com",
                name: str = "Test User", roles: list = None) -> str:
    if roles is None:
        roles = ["user"]
    payload = {
        "sub": sub, "email": email, "name": name, "roles": roles,
        "exp": datetime.now(timezone.utc) + timedelta(hours=24),
    }
    return pyjwt.encode(payload, settings.secret_key, algorithm=settings.jwt_algorithm)


def _create_workspace(owner_id: str = "user-001") -> str:
    ws_id = "test-ws-001"
    workspaces_db[ws_id] = {
        "id": ws_id, "name": "Test Workspace", "description": "",
        "owner_id": owner_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    return ws_id


class TestChunking:
    """Unit tests for the text chunking algorithm."""

    def test_empty_text_returns_empty(self):
        assert chunk_text("") == []
        assert chunk_text("   ") == []

    def test_short_text_single_chunk(self):
        text = "This is a short sentence."
        chunks = chunk_text(text, chunk_size=100)
        assert len(chunks) == 1
        assert chunks[0] == text

    def test_chunks_respect_size_limit(self):
        text = "word " * 200  # 1000 chars
        chunks = chunk_text(text, chunk_size=100, chunk_overlap=10)
        for chunk in chunks:
            assert len(chunk) <= 150  # Allow some tolerance for boundary splits

    def test_multiple_chunks_produced(self):
        text = "Paragraph one about machine learning and AI.\n\nParagraph two about data science.\n\nParagraph three about neural networks."
        chunks = chunk_text(text, chunk_size=60, chunk_overlap=10)
        assert len(chunks) >= 2

    def test_overlap_present(self):
        sentences = [f"Sentence number {i} with some content." for i in range(20)]
        text = " ".join(sentences)
        chunks = chunk_text(text, chunk_size=100, chunk_overlap=30)
        if len(chunks) >= 2:
            # Check that consecutive chunks share some content
            for i in range(len(chunks) - 1):
                words_a = set(chunks[i].split())
                words_b = set(chunks[i + 1].split())
                overlap = words_a & words_b
                assert len(overlap) > 0, "Chunks should have overlapping content"

    def test_plain_text_extraction(self):
        text_bytes = "Hello, world!\nLine 2.".encode("utf-8")
        result = extract_text_from_plain(text_bytes)
        assert "Hello, world!" in result
        assert "Line 2." in result

    def test_latin1_fallback(self):
        text_bytes = "Stra\xdfe".encode("latin-1")
        result = extract_text_from_plain(text_bytes)
        assert "Stra" in result


class TestDocumentRoutes:
    """Integration tests for document upload and listing (mocked embeddings)."""

    @pytest.mark.anyio
    async def test_list_documents_empty(self):
        ws_id = _create_workspace()
        token = _make_token()
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get(
                "/api/documents", params={"workspace_id": ws_id},
                headers={"Authorization": f"Bearer {token}"},
            )
        assert response.status_code == 200
        data = response.json()
        assert data["total"] >= 0

    @pytest.mark.anyio
    async def test_list_documents_wrong_workspace(self):
        token = _make_token()
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get(
                "/api/documents", params={"workspace_id": "nonexistent"},
                headers={"Authorization": f"Bearer {token}"},
            )
        assert response.status_code == 404

    @pytest.mark.anyio
    async def test_delete_nonexistent_document(self):
        token = _make_token()
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.delete(
                "/api/documents/nonexistent",
                headers={"Authorization": f"Bearer {token}"},
            )
        assert response.status_code == 404
