# HiveCore

![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.104-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![ChromaDB](https://img.shields.io/badge/ChromaDB-Vector_Store-FF6F00?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

**Multi-tenant AI agent platform with SSO authentication, RAG pipelines, and autonomous agent execution.**

> Enterprise teams need RAG and AI agents but can't send proprietary data to external APIs. HiveCore runs entirely on your infrastructure — workspace-isolated, SSO-protected, and GDPR-friendly.

**[Live Demo](https://vishwassharma98499.github.io/hivecore/)** — runs in demo mode directly in the browser, no backend required.

---

## Screenshots

| Login (demo page) | Chat with RAG & Citations | Agent Dashboard |
|---|---|---|
| ![Login](docs/screenshots/login.png) | ![Chat](docs/screenshots/chat.png) | ![Agents](docs/screenshots/agents.png) |

| Document Management | Workspace Isolation |
|---|---|
| ![Documents](docs/screenshots/documents.png) | ![Workspaces](docs/screenshots/workspaces.png) |

---

## Features

- **Azure AD SSO** — OAuth 2.0 PKCE flow with JWT session management and role-based access control (user / developer / admin)
- **RAG Pipeline** — upload PDFs and text files, automatic chunking and embedding via sentence-transformers, semantic retrieval from ChromaDB
- **Chat with Streaming** — Server-Sent Events for real-time token delivery with inline source citations
- **Autonomous Agents** — ReAct-style execution loop with tool calling (knowledge base search, calculator, web search)
- **Multi-Tenancy** — workspace-level data isolation for documents, vectors, chat history, and agents
- **LLM Flexibility** — adapter pattern supporting Ollama (fully local) and OpenAI (cloud)
- **Demo Mode** — fully functional frontend with mock data for zero-setup GitHub Pages deployment

---

## Architecture

```
                        ┌───────────────────┐
                        │   React 18 SPA    │
                        │  (SSO + Streaming)│
                        └────────┬──────────┘
                                 │
                            REST / SSE
                                 │
                        ┌────────▼──────────┐
                        │   FastAPI Backend  │
                        │                    │
                        │  Auth → JWT + RBAC │
                        │  RAG  → Chunk/Embed│
                        │  Chat → SSE Stream │
                        │  Agents → ReAct    │
                        └──┬──────┬───────┬──┘
                           │      │       │
              ┌────────────┘  ┌───┘       └────────────┐
              │               │                        │
     ┌────────▼───────┐ ┌────▼─────┐  ┌───────────────▼┐
     │   ChromaDB      │ │  Ollama  │  │   Azure AD      │
     │  Vector Store   │ │  Local   │  │   SSO / PKCE    │
     │  (per-tenant)   │ │  LLM     │  │                 │
     └────────────────┘ └──────────┘  └─────────────────┘
```

### RAG Pipeline Flow

```
Document Upload                        User Query
      │                                      │
      ▼                                      ▼
 Parse PDF/TXT                        Embed query with
 (PyMuPDF)                            MiniLM-L6-v2
      │                                      │
      ▼                                      ▼
 Recursive chunking                   Cosine similarity search
 (800 tokens, 150 overlap)            in tenant ChromaDB collection
      │                                      │
      ▼                                      ▼
 Embed each chunk                     Retrieve top-k chunks
 (MiniLM-L6-v2)                       with metadata
      │                                      │
      ▼                                      ▼
 Store in ChromaDB                    Build prompt:
 (tenant-isolated collection)         [System + Context + History + Query]
                                             │
                                             ▼
                                      Stream response via SSE
                                      with source citations
```

### Agent Execution Loop

```
User Goal → Agent receives task
      │
      ▼
┌─────────────────────────────────┐
│  ReAct Loop (max N iterations)  │
│                                 │
│  1. THINK  → reason about goal  │
│  2. ACT    → pick & call tool   │
│  3. OBSERVE → process result    │
│  4. Repeat or FINISH            │
│                                 │
│  Available Tools:               │
│  ├── knowledge_search (RAG)     │
│  ├── calculator                 │
│  └── web_search                 │
└─────────────────────────────────┘
      │
      ▼
Final answer with reasoning trace
```

---

## Quick Start

### Option 1: Live Demo (no setup)

Visit **[https://vishwassharma98499.github.io/hivecore/](https://vishwassharma98499.github.io/hivecore/)** — the frontend runs entirely in the browser with pre-loaded sample data, mock authentication, and simulated streaming responses.

### Option 2: Docker Compose (recommended)

```bash
git clone https://github.com/vishwassharma98499/hivecore.git
cd hivecore
cp backend/.env.example backend/.env
docker compose up --build
```

Four services start automatically:

| Service   | URL                    | Purpose              |
|-----------|------------------------|----------------------|
| Frontend  | http://localhost:3000   | React SPA            |
| Backend   | http://localhost:8000   | FastAPI API          |
| ChromaDB  | http://localhost:8100   | Vector database      |
| Ollama    | http://localhost:11434  | Local LLM inference  |

After startup, pull a model:

```bash
docker exec -it hivecore-ollama-1 ollama pull llama3
```

### Option 3: Manual Setup

**Backend:**

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

**Frontend:**

```bash
cd frontend
npm install
cp .env.example .env.local
npm start
```

---

## Tech Stack

| Component        | Technology                                     |
|------------------|------------------------------------------------|
| Frontend         | React 18, React Router 6, SSE client           |
| Backend          | FastAPI, Python 3.11, Pydantic                  |
| Authentication   | Azure AD, OAuth 2.0 PKCE, JWT                  |
| Vector Database  | ChromaDB (tenant-isolated collections)          |
| Embeddings       | sentence-transformers (`all-MiniLM-L6-v2`)     |
| LLM              | Ollama (Llama 3, Mistral) / OpenAI (GPT-4)    |
| Containerization | Docker, Docker Compose                          |
| Testing          | pytest, React Testing Library                   |

---

## API Reference

### Authentication

| Method | Endpoint         | Description                    | Auth     |
|--------|------------------|--------------------------------|----------|
| POST   | `/auth/token`    | Exchange OAuth code for JWT    | Public   |
| POST   | `/auth/login`    | Mock login (dev/demo mode)     | Public   |
| GET    | `/auth/me`       | Current user profile + roles   | Bearer   |

### Workspaces

| Method | Endpoint               | Description            | Auth     |
|--------|------------------------|------------------------|----------|
| POST   | `/api/workspaces`      | Create workspace       | Bearer   |
| GET    | `/api/workspaces`      | List user workspaces   | Bearer   |
| PUT    | `/api/workspaces/{id}` | Update workspace       | Bearer   |

### Documents

| Method | Endpoint                 | Description                        | Auth     |
|--------|--------------------------|------------------------------------|----------|
| POST   | `/api/documents/upload`  | Upload PDF/TXT, chunk, and embed   | Bearer   |
| GET    | `/api/documents`         | List workspace documents           | Bearer   |
| DELETE | `/api/documents/{id}`    | Delete document + vectors          | Bearer   |

### Chat

| Method | Endpoint                      | Description                      | Auth     |
|--------|-------------------------------|----------------------------------|----------|
| POST   | `/api/chat`                   | Send message (JSON response)     | Bearer   |
| POST   | `/api/chat/stream`            | Send message (SSE streaming)     | Bearer   |
| GET    | `/api/chat/history/{ws_id}`   | Conversation history             | Bearer   |

### Agents

| Method | Endpoint                | Description              | Auth     |
|--------|-------------------------|--------------------------|----------|
| POST   | `/api/agents`           | Create agent definition  | Bearer   |
| GET    | `/api/agents`           | List workspace agents    | Bearer   |
| POST   | `/api/agents/{id}/run`  | Execute agent (ReAct)    | Bearer   |

### System

| Method | Endpoint   | Description   |
|--------|------------|---------------|
| GET    | `/health`  | Health check  |

---

## Project Structure

```
hivecore/
├── backend/
│   ├── app/
│   │   ├── main.py                # FastAPI app with lifespan, CORS, router registration
│   │   ├── config.py              # Pydantic settings (LLM, ChromaDB, Azure AD)
│   │   ├── dependencies.py        # Auth middleware, workspace resolution
│   │   ├── routers/
│   │   │   ├── auth.py            # SSO token exchange, mock login, /me
│   │   │   ├── chat.py            # Chat + SSE streaming endpoint
│   │   │   ├── documents.py       # Upload, list, delete with vector cleanup
│   │   │   ├── agents.py          # Agent CRUD + execution trigger
│   │   │   └── workspaces.py      # Workspace CRUD + tenant scoping
│   │   ├── services/
│   │   │   ├── rag.py             # Retrieval pipeline: query → embed → search → generate
│   │   │   ├── llm.py             # LLM adapter (Ollama / OpenAI) with streaming
│   │   │   ├── embeddings.py      # Sentence-transformer embedding service
│   │   │   └── agent_executor.py  # ReAct loop with tool dispatch
│   │   └── models/
│   │       └── schemas.py         # Pydantic request/response models
│   ├── tests/
│   │   ├── conftest.py            # Fixtures: test client, mock auth, mock LLM
│   │   ├── test_auth.py           # Auth flow tests
│   │   ├── test_rag.py            # RAG pipeline tests
│   │   └── test_agents.py         # Agent execution tests
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx                # Route definitions + auth guard
│   │   ├── contexts/
│   │   │   ├── AuthContext.jsx     # Auth state, token refresh, role checks
│   │   │   └── ChatContext.jsx     # Chat state, SSE connection management
│   │   ├── components/
│   │   │   ├── ChatWindow.jsx      # Message list + streaming display
│   │   │   ├── StreamingMessage.jsx # Token-by-token rendering
│   │   │   ├── SourceCitations.jsx  # Expandable source chunk viewer
│   │   │   ├── FileUpload.jsx       # Drag-and-drop with progress
│   │   │   ├── Sidebar.jsx          # Workspace + navigation
│   │   │   └── AgentCard.jsx        # Agent config + execution UI
│   │   ├── pages/
│   │   │   ├── Login.jsx            # Azure AD redirect + demo login
│   │   │   ├── AuthCallback.jsx     # OAuth callback handler
│   │   │   ├── Dashboard.jsx        # Workspace overview
│   │   │   ├── Chat.jsx             # Main chat interface
│   │   │   ├── Documents.jsx        # Document management
│   │   │   └── Agents.jsx           # Agent builder + runner
│   │   └── services/
│   │       ├── api.js               # Axios client with JWT interceptor
│   │       └── demoService.js       # Mock backend for GitHub Pages demo
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docs/
│   ├── ARCHITECTURE.md
│   └── SETUP_GUIDE.md
├── docker-compose.yml
├── Makefile
└── .gitignore
```

---

## Testing

```bash
cd backend
pip install -r requirements.txt
pytest tests/ -v
```

Tests cover authentication flows, RAG retrieval accuracy, and agent execution with mocked LLM responses.

---

## Configuration

All configuration is in `backend/.env` (copy from `.env.example`):

```bash
# LLM Provider — "ollama" or "openai"
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://ollama:11434
OLLAMA_MODEL=llama3

# OpenAI fallback
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4

# Embeddings
EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2

# ChromaDB
CHROMA_HOST=chromadb
CHROMA_PORT=8100

# Azure AD (production SSO)
AZURE_CLIENT_ID=
AZURE_TENANT_ID=
AZURE_REDIRECT_URI=http://localhost:3000/auth/callback

# App
DEMO_MODE=false
SECRET_KEY=change-me-in-production
```

---

## Deployment

### Docker (any cloud)

```bash
docker build -t hivecore-backend ./backend
docker build -t hivecore-frontend ./frontend
```

Deploy with ChromaDB and Ollama as sidecars or managed services. Configure environment variables for Azure AD credentials and your LLM provider.

### GitHub Pages (demo frontend only)

The demo mode activates automatically when deployed to GitHub Pages — no backend required. The `demoService.js` provides mock data, simulated streaming, and sample documents.

---

## License

MIT