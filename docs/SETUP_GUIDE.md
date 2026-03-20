# Setup Guide

## Prerequisites

- Docker and Docker Compose (v2+)
- Node.js 18+ (for local frontend development)
- Python 3.11+ (for local backend development)

## Environment Configuration

### Backend (`backend/.env`)

Copy the example file and adjust values:

```bash
cp backend/.env.example backend/.env
```

Key variables:

| Variable            | Required | Description                                    |
|---------------------|----------|------------------------------------------------|
| `SECRET_KEY`        | Yes      | JWT signing key. Generate with `openssl rand -hex 32` |
| `MOCK_AUTH`         | No       | Set `true` for local dev without Azure AD      |
| `AZURE_TENANT_ID`   | For SSO  | Azure AD tenant ID                             |
| `AZURE_CLIENT_ID`   | For SSO  | Azure AD app registration client ID            |
| `AZURE_CLIENT_SECRET`| For SSO | Azure AD client secret                         |
| `LLM_PROVIDER`     | No       | `ollama` (default) or `openai`                 |
| `OPENAI_API_KEY`   | For OpenAI | Required when `LLM_PROVIDER=openai`          |

### Frontend (`frontend/.env.local`)

```bash
cp frontend/.env.example frontend/.env.local
```

Leave `REACT_APP_API_URL` empty to activate demo mode.

## Running with Docker Compose

```bash
docker-compose up --build
```

This starts four services:

| Service  | Port  | Description              |
|----------|-------|--------------------------|
| backend  | 8000  | FastAPI API server       |
| frontend | 3000  | React dev server         |
| chromadb | 8100  | Vector database          |
| ollama   | 11434 | Local LLM inference      |

After the stack is running, pull a model into Ollama:

```bash
docker exec -it hivecore-ollama-1 ollama pull llama3
```

## Running Without Docker

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env       # Edit as needed
uvicorn app.main:app --reload --port 8000
```

Note: You need a running ChromaDB instance for vector storage. Either use Docker (`docker run -p 8100:8000 chromadb/chroma`) or set `CHROMA_HOST` accordingly.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm start
```

The development server starts at `http://localhost:3000`.

## Azure AD Configuration

To enable real SSO instead of mock auth:

1. Register an application in Azure AD (App registrations).
2. Set the redirect URI to `http://localhost:3000/auth/callback`.
3. Under "Authentication", enable "Single-page application" platform.
4. Under "API Permissions", add `openid`, `profile`, and `email` scopes.
5. Create a client secret under "Certificates & secrets".
6. Copy Tenant ID, Client ID, and Client Secret to your `.env` files.
7. Set `MOCK_AUTH=false` in the backend `.env`.

## Running Tests

```bash
cd backend
pip install -r requirements.txt
pytest tests/ -v
```

Tests use `httpx.AsyncClient` with `ASGITransport` for in-process testing without a running server.

## Deploying to GitHub Pages

The frontend can be deployed to GitHub Pages for a zero-backend demo:

```bash
cd frontend
npm run deploy
```

This builds the app and pushes the `build/` directory to the `gh-pages` branch. Demo mode activates automatically when the hostname includes `github.io`.

## Troubleshooting

**ChromaDB connection refused**: Ensure ChromaDB is running and `CHROMA_HOST`/`CHROMA_PORT` match your setup. The backend continues without vector storage if ChromaDB is unavailable.

**Ollama model not found**: Run `ollama pull llama3` inside the Ollama container. The model name must match `OLLAMA_MODEL` in your env.

**CORS errors**: Verify `CORS_ORIGINS` in the backend includes your frontend URL.

**Token expired**: Application JWTs expire after 24 hours by default. Log out and log back in.
