"""
HiveCore API — FastAPI application factory.

Multi-tenant AI agent platform with RAG, secure authentication,
and autonomous agent execution.
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler for startup/shutdown tasks."""
    # Startup
    logger.info("Starting HiveCore API v%s", settings.app_version)
    try:
        from app.services.embeddings import init_chroma_client
        init_chroma_client()
        logger.info("ChromaDB connection established")
    except Exception as exc:
        logger.warning("ChromaDB not available (running without vector store): %s", exc)

    yield

    # Shutdown
    try:
        from app.services.embeddings import close_chroma_client
        close_chroma_client()
    except Exception:
        pass
    logger.info("HiveCore API shut down")


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Multi-tenant AI agent platform with RAG and secure authentication.",
        lifespan=lifespan,
    )

    # CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Register routers
    from app.routers import auth, chat, documents, agents, workspaces
    app.include_router(auth.router)
    app.include_router(workspaces.router)
    app.include_router(documents.router)
    app.include_router(chat.router)
    app.include_router(agents.router)

    @app.get("/health", tags=["Health"])
    async def health_check():
        """Health check endpoint for container orchestration."""
        return {"status": "healthy", "version": settings.app_version}

    @app.get("/", tags=["Root"])
    async def root():
        """API root with service information."""
        return {
            "service": settings.app_name,
            "version": settings.app_version,
            "status": "running",
            "docs": "/docs",
        }

    return app


app = create_app()
