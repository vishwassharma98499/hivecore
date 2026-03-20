# Architecture

## System Overview

HiveCore is a multi-tenant AI platform built on a service-oriented architecture. The system separates concerns into distinct layers: authentication, document processing, vector storage, LLM interaction, and agent orchestration.

## Components

### Frontend (React 18)

The single-page application handles routing, authentication state, and real-time streaming. Key architectural decisions:

- **AuthContext** manages the full OAuth 2.0 PKCE lifecycle including code challenge generation, token exchange, and session persistence via localStorage.
- **ChatContext** centralizes chat state and exposes both streaming and non-streaming message interfaces.
- **Demo Mode** activates automatically on GitHub Pages. The `demoService` module provides keyword-based search over hardcoded sample chunks and simulated token streaming via `setTimeout`. This means recruiters see a working product without needing to run Docker.

### Backend (FastAPI)

The API follows FastAPI conventions with dependency injection for auth, modular routers, and Pydantic models for all request/response validation.

- **App Factory** — `create_app()` in `main.py` registers routers, middleware, and lifespan handlers.
- **Lifespan** — ChromaDB client initialization on startup and cleanup on shutdown.
- **Dependencies** — `get_current_user()` extracts and validates JWT claims. `get_workspace_or_404()` enforces tenant isolation.

### RAG Pipeline

1. **Upload** — Files are received via multipart form data.
2. **Extraction** — PyMuPDF for PDFs, UTF-8/Latin-1 decoding for text files.
3. **Chunking** — Recursive character splitting with configurable size and overlap. Splits on paragraph boundaries first, then sentences, then words.
4. **Embedding** — sentence-transformers (`all-MiniLM-L6-v2`) generates 384-dimensional vectors.
5. **Storage** — ChromaDB collections namespaced by workspace ID.
6. **Retrieval** — Similarity search returns top-k chunks with distance-to-similarity conversion.

### LLM Adapter

The adapter pattern in `services/llm.py` abstracts provider differences behind a unified interface:

- `generate(prompt, system_prompt, stream)` — returns either a string or an async generator.
- Ollama uses the `/api/generate` endpoint with JSON streaming.
- OpenAI uses the Chat Completions API with SSE streaming.

### Agent Executor

The ReAct loop in `services/agent_executor.py`:

1. Builds a system prompt with tool descriptions and output format instructions.
2. Sends the conversation to the LLM.
3. Parses the response for `TOOL: / INPUT:` patterns.
4. If found, executes the tool and appends the result to the conversation.
5. Repeats up to 5 iterations.
6. If no tool call is detected, the response is treated as the final answer.

### Multi-Tenancy

Tenant isolation is enforced at multiple levels:

- **API** — All workspace-scoped routes verify ownership via JWT `sub` claim.
- **ChromaDB** — Each workspace gets its own collection (`ws_{workspace_id}`).
- **In-Memory Stores** — Documents, chat history, and agents are keyed by workspace ID.

## Data Flow

```
User Message
    |
    v
[Chat Router] ---> [Embedding Service] --query--> [ChromaDB]
    |                                                  |
    |  <---------- top-k chunks -----------------------+
    |
    v
[Build RAG Prompt: context + question]
    |
    v
[LLM Service] --stream--> [SSE EventSourceResponse] ---> [Frontend]
```

## Security

- All secrets loaded from environment variables via Pydantic BaseSettings.
- Azure AD tokens validated against Microsoft's JWKS endpoint.
- Application JWTs signed with HS256 and a configurable secret key.
- CORS restricted to configured origins.
- File uploads limited to 20 MB with type validation.
