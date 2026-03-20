"""
Pydantic models for request/response validation and serialization.
"""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


# ── Auth ──────────────────────────────────────────────────────────────────────

class TokenRequest(BaseModel):
    """OAuth2 authorization code exchange request."""
    code: str = Field(..., description="Authorization code from Azure AD")
    code_verifier: str = Field(..., description="PKCE code verifier")

class LoginRequest(BaseModel):
    """Mock login request for local development."""
    email: str = Field(..., description="User email", examples=["demo@example.com"])
    password: str = Field(..., description="User password")

class TokenResponse(BaseModel):
    """JWT token response after successful authentication."""
    access_token: str
    token_type: str = "Bearer"
    expires_in: int = 86400
    user: dict

class User(BaseModel):
    """Authenticated user extracted from JWT claims."""
    id: str
    email: str
    name: str
    roles: list[str] = []


# ── Workspaces ────────────────────────────────────────────────────────────────

class WorkspaceCreate(BaseModel):
    """Request to create a new workspace."""
    name: str = Field(..., min_length=1, max_length=100, description="Workspace name")
    description: str = Field(default="", max_length=500)

class WorkspaceUpdate(BaseModel):
    """Request to update an existing workspace."""
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=500)

class Workspace(BaseModel):
    """Workspace representation."""
    id: str
    name: str
    description: str = ""
    owner_id: str
    created_at: str
    updated_at: str


# ── Documents ─────────────────────────────────────────────────────────────────

class Document(BaseModel):
    """An uploaded and processed document."""
    id: str
    workspace_id: str
    filename: str
    content_type: str
    size_bytes: int
    chunk_count: int
    uploaded_at: str

class DocumentList(BaseModel):
    """List of documents in a workspace."""
    documents: list[Document]
    total: int


# ── Chat ──────────────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    """Request to send a chat message."""
    message: str = Field(..., min_length=1, description="User message")
    workspace_id: str = Field(..., description="Workspace for RAG context")

class SourceChunk(BaseModel):
    """A source chunk returned alongside a chat response."""
    document_id: str
    document_name: str
    text: str
    score: float

class ChatMessage(BaseModel):
    """A single message in the conversation history."""
    id: str
    workspace_id: str
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str
    sources: list[SourceChunk] = []
    created_at: str

class ChatResponse(BaseModel):
    """Non-streaming chat response."""
    message: ChatMessage
    sources: list[SourceChunk] = []

class ChatHistory(BaseModel):
    """Conversation history for a workspace."""
    messages: list[ChatMessage]
    workspace_id: str


# ── Agents ────────────────────────────────────────────────────────────────────

class ToolName(str, Enum):
    SEARCH_KNOWLEDGE_BASE = "search_knowledge_base"
    CALCULATOR = "calculator"
    WEB_SEARCH_MOCK = "web_search_mock"

class AgentCreate(BaseModel):
    """Request to create a new agent."""
    name: str = Field(..., min_length=1, max_length=100)
    system_prompt: str = Field(..., min_length=1, max_length=5000)
    tools: list[ToolName] = Field(default_factory=lambda: [ToolName.SEARCH_KNOWLEDGE_BASE])
    model: str = Field(default="default", description="Model identifier or 'default'")
    workspace_id: str

class Agent(BaseModel):
    """An AI agent configuration."""
    id: str
    name: str
    system_prompt: str
    tools: list[str]
    model: str
    workspace_id: str
    owner_id: str
    created_at: str

class AgentRunRequest(BaseModel):
    """Request to execute an agent."""
    message: str = Field(..., min_length=1)

class ToolCall(BaseModel):
    """Record of a tool invocation during agent execution."""
    tool_name: str
    tool_input: str
    tool_output: str
    iteration: int

class AgentRun(BaseModel):
    """Result of an agent execution."""
    agent_id: str
    input_message: str
    output_message: str
    tool_calls: list[ToolCall] = []
    iterations: int
    completed_at: str
