"""
Embedding generation and vector storage using sentence-transformers and ChromaDB.
Each workspace gets its own ChromaDB collection for tenant isolation.
"""

import logging
from typing import Optional

import chromadb
from chromadb.config import Settings as ChromaSettings

from app.config import settings

logger = logging.getLogger(__name__)

# Module-level ChromaDB client (initialized in app lifespan)
_chroma_client: Optional[chromadb.HttpClient] = None
_embed_fn: Optional[object] = None


def init_chroma_client() -> chromadb.HttpClient:
    """Create and return a ChromaDB HTTP client."""
    global _chroma_client
    _chroma_client = chromadb.HttpClient(
        host=settings.chroma_host,
        port=settings.chroma_port,
    )
    logger.info("ChromaDB client initialized at %s:%s", settings.chroma_host, settings.chroma_port)
    return _chroma_client


def get_chroma_client() -> chromadb.HttpClient:
    """Return the current ChromaDB client, initializing if needed."""
    global _chroma_client
    if _chroma_client is None:
        return init_chroma_client()
    return _chroma_client


def close_chroma_client() -> None:
    """Cleanup the ChromaDB client reference."""
    global _chroma_client
    _chroma_client = None
    logger.info("ChromaDB client closed")


def _get_embedding_function():
    """Lazy-load the sentence-transformers embedding function."""
    global _embed_fn
    if _embed_fn is None:
        from chromadb.utils import embedding_functions
        _embed_fn = embedding_functions.SentenceTransformerEmbeddingFunction(
            model_name=settings.embedding_model,
        )
        logger.info("Loaded embedding model: %s", settings.embedding_model)
    return _embed_fn


def get_collection(workspace_id: str) -> chromadb.Collection:
    """Get or create a ChromaDB collection for a workspace.

    Args:
        workspace_id: Unique workspace identifier used as collection name prefix.

    Returns:
        A ChromaDB collection scoped to the workspace.
    """
    client = get_chroma_client()
    collection_name = f"ws_{workspace_id.replace('-', '_')[:50]}"
    return client.get_or_create_collection(
        name=collection_name,
        embedding_function=_get_embedding_function(),
        metadata={"workspace_id": workspace_id},
    )


def add_chunks(
    workspace_id: str,
    document_id: str,
    document_name: str,
    chunks: list[str],
) -> int:
    """Embed and store text chunks in the workspace's vector collection.

    Args:
        workspace_id: Target workspace.
        document_id: Source document identifier.
        document_name: Human-readable document name.
        chunks: List of text chunks to embed and store.

    Returns:
        Number of chunks successfully stored.
    """
    collection = get_collection(workspace_id)
    ids = [f"{document_id}_chunk_{i}" for i in range(len(chunks))]
    metadatas = [
        {"document_id": document_id, "document_name": document_name, "chunk_index": i}
        for i in range(len(chunks))
    ]
    collection.add(documents=chunks, ids=ids, metadatas=metadatas)
    logger.info("Stored %d chunks for document %s in workspace %s", len(chunks), document_id, workspace_id)
    return len(chunks)


def query_chunks(
    workspace_id: str,
    query_text: str,
    top_k: int = 5,
) -> list[dict]:
    """Perform similarity search over a workspace's document chunks.

    Args:
        workspace_id: The workspace to search within.
        query_text: The query string to find similar chunks for.
        top_k: Number of results to return.

    Returns:
        List of dicts with keys: text, document_id, document_name, score, chunk_index.
    """
    collection = get_collection(workspace_id)

    if collection.count() == 0:
        return []

    results = collection.query(
        query_texts=[query_text],
        n_results=min(top_k, collection.count()),
        include=["documents", "metadatas", "distances"],
    )

    chunks = []
    if results["documents"] and results["documents"][0]:
        for i, doc_text in enumerate(results["documents"][0]):
            meta = results["metadatas"][0][i] if results["metadatas"] else {}
            distance = results["distances"][0][i] if results["distances"] else 0.0
            # ChromaDB returns L2 distance; convert to a similarity score (0-1)
            score = max(0.0, 1.0 - (distance / 2.0))
            chunks.append({
                "text": doc_text,
                "document_id": meta.get("document_id", ""),
                "document_name": meta.get("document_name", ""),
                "score": round(score, 4),
                "chunk_index": meta.get("chunk_index", 0),
            })

    return chunks


def delete_document_chunks(workspace_id: str, document_id: str) -> None:
    """Remove all chunks belonging to a specific document from the collection.

    Args:
        workspace_id: The workspace containing the document.
        document_id: The document whose chunks should be removed.
    """
    collection = get_collection(workspace_id)
    # Get IDs matching this document
    all_items = collection.get(where={"document_id": document_id})
    if all_items["ids"]:
        collection.delete(ids=all_items["ids"])
        logger.info("Deleted %d chunks for document %s", len(all_items["ids"]), document_id)


def delete_collection(workspace_id: str) -> None:
    """Delete an entire workspace collection from ChromaDB.

    Args:
        workspace_id: The workspace whose collection should be removed.
    """
    client = get_chroma_client()
    collection_name = f"ws_{workspace_id.replace('-', '_')[:50]}"
    try:
        client.delete_collection(name=collection_name)
        logger.info("Deleted collection for workspace %s", workspace_id)
    except Exception as exc:
        logger.warning("Could not delete collection %s: %s", collection_name, exc)
