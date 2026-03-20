"""
Tests for the agent system: tool execution, ReAct parsing, and agent routes.
"""

import pytest
from unittest.mock import AsyncMock, patch
from httpx import AsyncClient, ASGITransport
from datetime import datetime, timedelta, timezone
import jwt as pyjwt

from app.main import app
from app.config import settings
from app.services.agent_executor import (
    _execute_calculator,
    _execute_web_search_mock,
    _parse_tool_call,
    execute_tool,
)
from app.dependencies import workspaces_db, agents_db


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
    ws_id = "test-ws-agents"
    workspaces_db[ws_id] = {
        "id": ws_id, "name": "Agent Test Workspace", "description": "",
        "owner_id": owner_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    return ws_id


class TestCalculatorTool:
    """Unit tests for the calculator tool."""

    def test_basic_arithmetic(self):
        assert _execute_calculator("2 + 3") == "5"
        assert _execute_calculator("10 * 5") == "50"
        assert _execute_calculator("100 / 4") == "25.0"

    def test_complex_expression(self):
        result = _execute_calculator("sqrt(144)")
        assert float(result) == 12.0

    def test_power(self):
        result = _execute_calculator("pow(2, 10)")
        assert float(result) == 1024.0

    def test_invalid_expression(self):
        result = _execute_calculator("import os")
        assert "Error" in result

    def test_division_by_zero(self):
        result = _execute_calculator("1 / 0")
        assert "Error" in result


class TestWebSearchMock:
    """Unit tests for the mock web search tool."""

    def test_returns_results(self):
        result = _execute_web_search_mock("artificial intelligence")
        assert "artificial intelligence" in result
        assert "mock results" in result.lower()

    def test_contains_sources(self):
        result = _execute_web_search_mock("quantum computing")
        assert "Wikipedia" in result
        assert "Research Paper" in result


class TestToolCallParsing:
    """Unit tests for parsing tool calls from LLM output."""

    def test_parse_valid_tool_call(self):
        text = "Let me search for that.\nTOOL: calculator\nINPUT: 2 + 2"
        result = _parse_tool_call(text)
        assert result is not None
        assert result[0] == "calculator"
        assert result[1] == "2 + 2"

    def test_parse_no_tool_call(self):
        text = "Here is your answer: the result is 42."
        result = _parse_tool_call(text)
        assert result is None

    def test_parse_knowledge_base_search(self):
        text = "TOOL: search_knowledge_base\nINPUT: machine learning basics"
        result = _parse_tool_call(text)
        assert result is not None
        assert result[0] == "search_knowledge_base"
        assert result[1] == "machine learning basics"


class TestToolExecution:
    """Integration test for tool dispatch."""

    def test_calculator_dispatch(self):
        result = execute_tool("calculator", "3 * 7", "ws-1")
        assert result == "21"

    def test_unknown_tool(self):
        result = execute_tool("nonexistent_tool", "input", "ws-1")
        assert "Unknown tool" in result

    def test_web_search_dispatch(self):
        result = execute_tool("web_search_mock", "test query", "ws-1")
        assert "mock results" in result.lower()


class TestAgentRoutes:
    """Integration tests for agent CRUD routes."""

    @pytest.mark.anyio
    async def test_create_agent(self):
        ws_id = _create_workspace()
        token = _make_token()
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.post(
                "/api/agents",
                json={
                    "name": "Test Agent",
                    "system_prompt": "You are a helpful test agent.",
                    "tools": ["calculator", "web_search_mock"],
                    "workspace_id": ws_id,
                },
                headers={"Authorization": f"Bearer {token}"},
            )
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "Test Agent"
        assert "calculator" in data["tools"]

    @pytest.mark.anyio
    async def test_list_agents(self):
        ws_id = _create_workspace()
        token = _make_token()
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get(
                "/api/agents", params={"workspace_id": ws_id},
                headers={"Authorization": f"Bearer {token}"},
            )
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    @pytest.mark.anyio
    async def test_get_nonexistent_agent(self):
        token = _make_token()
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get(
                "/api/agents/nonexistent",
                headers={"Authorization": f"Bearer {token}"},
            )
        assert response.status_code == 404

    @pytest.mark.anyio
    async def test_delete_nonexistent_agent(self):
        token = _make_token()
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.delete(
                "/api/agents/nonexistent",
                headers={"Authorization": f"Bearer {token}"},
            )
        assert response.status_code == 404
