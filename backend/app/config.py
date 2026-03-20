"""
Application configuration using Pydantic BaseSettings.
All settings are loaded from environment variables with sensible defaults.
"""

from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Central configuration for the HiveCore backend."""

    # Application
    app_name: str = "HiveCore"
    app_version: str = "1.0.0"
    debug: bool = False
    secret_key: str = "dev-secret-change-me"
    cors_origins: str = "http://localhost:3000"

    # Azure AD
    azure_tenant_id: str = ""
    azure_client_id: str = ""
    azure_client_secret: str = ""
    redirect_uri: str = "http://localhost:3000/auth/callback"

    # LLM Provider
    llm_provider: str = "ollama"  # "ollama" or "openai"
    ollama_base_url: str = "http://ollama:11434"
    ollama_model: str = "llama3"
    openai_api_key: str = ""
    openai_model: str = "gpt-3.5-turbo"

    # ChromaDB
    chroma_host: str = "chromadb"
    chroma_port: int = 8100

    # Embedding
    embedding_model: str = "all-MiniLM-L6-v2"

    # RAG
    chunk_size: int = 500
    chunk_overlap: int = 50
    retrieval_top_k: int = 5

    # Auth
    jwt_algorithm: str = "HS256"
    token_expiry_hours: int = 24

    # Mock mode (for local dev without Azure AD)
    mock_auth: bool = True

    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated CORS origins into a list."""
        return [origin.strip() for origin in self.cors_origins.split(",")]

    @property
    def azure_authority(self) -> str:
        return f"https://login.microsoftonline.com/{self.azure_tenant_id}"

    @property
    def azure_token_endpoint(self) -> str:
        return f"{self.azure_authority}/oauth2/v2.0/token"

    @property
    def azure_jwks_uri(self) -> str:
        return f"{self.azure_authority}/discovery/v2.0/keys"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
