# HiveCore

Multi-tenant AI agent platform with secure authentication and retrieval-augmented generation.

**[Live Demo](https://vishwassharma98499.github.io/hivecore/)** — runs in demo mode, no backend required.

---

## Features

- **Azure AD SSO** with PKCE flow, JWT session management, and role-based access control
- **RAG Pipeline** — upload PDFs and text files, automatic chunking and embedding via sentence-transformers
- **Vector Search** — ChromaDB-backed semantic retrieval with tenant-isolated collections
- **Chat with Streaming** — Server-Sent Events for real-time token delivery with source citations
- **Autonomous Agents** — ReAct-style execution loop with tool calling (knowledge base search, calculator, web search)
- **Multi-Tenancy** — workspace-level data isolation for documents, vectors, chat history, and agents
- **LLM Flexibility** — adapter pattern supporting Ollama (local) and OpenAI (cloud)
- **Demo Mode** — fully functional frontend with mock data for GitHub Pages deployment

## Architecture

```
                        +-------------------+
                        |   React 18 SPA    |
                        |  (SSO + Streaming)|
                        +--------+----------+
                                 |
                            REST / SSE
                                 |
                        +--------v----------+
                        |   FastAPI Backend  |
                        |  (Auth, RAG, Chat, |
                        |   Agents, RBAC)    |
                        +--+------+------+--+
                           |      |      |
              +------------+  +---+---+  +------------+
              |               |       |               |
     +--------v-------+ +----v----+ +v--------------+
     |   ChromaDB      | | Ollama  | |  Azure AD     |
     | (Vector Store)  | | (LLM)   | |  (SSO/PKCE)   |
     +----------------+ +---------+ +---------------+
```

## Quick Start

### Option 1: Demo Mode (no setup)

Visit **[https://vishwassharma98499.github.io/hivecore/](https://vishwassharma98499.github.io/hivecore/)** — the frontend runs entirely in the browser with pre-loaded sample data.

### Option 2: Docker Compose

```bash
git clone https://github.com/vishwassharma98499/hivecore.git
cd hivecore
cp backend/.env.example backend/.env
docker-compose up --build
```

The stack starts four services: the API at `localhost:8000`, the frontend at `localhost:3000`, ChromaDB at `localhost:8100`, and Ollama at `localhost:11434`.

After startup, pull a model for Ollama:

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

## Tech Stack

| Component       | Technology                          |
|-----------------|-------------------------------------|
| Frontend        | React 18, React Router 6            |
| Backend         | FastAPI, Python 3.11                |
| Authentication  | Azure AD, OAuth 2.0 PKCE, JWT      |
| Vector Database | ChromaDB                            |
| Embeddings      | sentence-transformers (MiniLM-L6)   |
| LLM             | Ollama (local) / OpenAI (cloud)     |
| Containerization| Docker, Docker Compose              |

## API Endpoints

| Group      | Method   | Endpoint                        | Description                      |
|------------|----------|---------------------------------|----------------------------------|
| Auth       | POST     | `/auth/token`                   | Exchange OAuth code for JWT      |
| Auth       | POST     | `/auth/login`                   | Mock login (dev mode)            |
| Auth       | GET      | `/auth/me`                      | Current user profile             |
| Workspaces | POST     | `/api/workspaces`               | Create workspace                 |
| Workspaces | GET      | `/api/workspaces`               | List user workspaces             |
| Workspaces | PUT      | `/api/workspaces/{id}`          | Update workspace                 |
| Documents  | POST     | `/api/documents/upload`         | Upload and process document      |
| Documents  | GET      | `/api/documents`                | List workspace documents         |
| Documents  | DELETE   | `/api/documents/{id}`           | Delete document and vectors      |
| Chat       | POST     | `/api/chat`                     | Send message (non-streaming)     |
| Chat       | POST     | `/api/chat/stream`              | Send message (SSE streaming)     |
| Chat       | GET      | `/api/chat/history/{ws_id}`     | Get conversation history         |
| Agents     | POST     | `/api/agents`                   | Create agent                     |
| Agents     | GET      | `/api/agents`                   | List workspace agents            |
| Agents     | POST     | `/api/agents/{id}/run`          | Execute agent                    |
| Health     | GET      | `/health`                       | Health check                     |

## Project Structure

```
hivecore/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app factory
│   │   ├── config.py            # Pydantic settings
│   │   ├── dependencies.py      # Auth + workspace deps
│   │   ├── routers/             # auth, chat, documents, agents, workspaces
│   │   ├── services/            # rag, llm, embeddings, agent_executor
│   │   └── models/schemas.py    # Pydantic models
│   ├── tests/                   # pytest test suites
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Routing + layout
│   │   ├── contexts/            # AuthContext, ChatContext
│   │   ├── components/          # Sidebar, ChatWindow, FileUpload, etc.
│   │   ├── pages/               # Dashboard, Chat, Documents, Agents
│   │   └── services/            # API client, demo service
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── docs/
```

## Testing

```bash
cd backend
pip install -r requirements.txt
pytest tests/ -v
```

## Deployment

For Azure Container Apps or any Docker-based platform:

1. Build and push images:
   ```bash
   docker build -t hivecore-backend ./backend
   docker build -t hivecore-frontend ./frontend
   ```

2. Deploy ChromaDB and Ollama as sidecar containers or managed services.

3. Configure environment variables (Azure AD credentials, LLM provider, ChromaDB host).

4. For the frontend on GitHub Pages, no changes are needed — demo mode activates automatically.

## License

MIT
