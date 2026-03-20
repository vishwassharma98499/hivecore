"""
Chat router: RAG-augmented conversation with SSE streaming responses.
Retrieves relevant document chunks and injects them as context for the LLM.
"""

import json
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sse_starlette.sse import EventSourceResponse

from app.config import settings
from app.dependencies import (
    get_current_user,
    get_workspace_or_404,
    chat_history_db,
)
from app.models.schemas import (
    ChatHistory,
    ChatMessage,
    ChatRequest,
    ChatResponse,
    SourceChunk,
    User,
)
from app.services import embeddings as embedding_service
from app.services import llm as llm_service

router = APIRouter(prefix="/api/chat", tags=["Chat"])


def _build_rag_prompt(user_message: str, context_chunks: list[dict]) -> str:
    """Construct a RAG-augmented prompt with retrieved context.

    Args:
        user_message: The user's question or message.
        context_chunks: List of retrieved document chunks with metadata.

    Returns:
        Complete prompt string with injected context.
    """
    if not context_chunks:
        return user_message

    context_parts = []
    for i, chunk in enumerate(context_chunks, 1):
        context_parts.append(f"[Source {i}: {chunk['document_name']}]\n{chunk['text']}")

    context_block = "\n\n---\n\n".join(context_parts)

    return (
        f"Use the following context to answer the user's question. "
        f"If the context doesn't contain relevant information, say so and answer "
        f"based on your general knowledge. Cite sources when using context.\n\n"
        f"Context:\n{context_block}\n\n"
        f"Question: {user_message}"
    )


@router.post("", response_model=ChatResponse)
async def chat(
    body: ChatRequest,
    current_user: User = Depends(get_current_user),
):
    """Send a message and receive a RAG-augmented response (non-streaming).

    Retrieves relevant document chunks from ChromaDB, injects them into the
    prompt, and returns the LLM response along with source citations.
    """
    get_workspace_or_404(body.workspace_id, current_user.id)

    # Retrieve relevant chunks
    try:
        chunks = embedding_service.query_chunks(
            body.workspace_id,
            body.message,
            top_k=settings.retrieval_top_k,
        )
    except Exception:
        chunks = []

    # Build augmented prompt and generate
    prompt = _build_rag_prompt(body.message, chunks)
    system_prompt = "You are HiveCore AI, a helpful assistant. Answer clearly and cite sources when available."

    try:
        response_text = await llm_service.generate(prompt, system_prompt, stream=False)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"LLM generation failed: {exc}",
        )

    # Build source citations
    sources = [
        SourceChunk(
            document_id=c["document_id"],
            document_name=c["document_name"],
            text=c["text"][:300],
            score=c["score"],
        )
        for c in chunks
    ]

    # Save to history
    now = datetime.now(timezone.utc).isoformat()
    user_msg = {
        "id": str(uuid.uuid4()),
        "workspace_id": body.workspace_id,
        "role": "user",
        "content": body.message,
        "sources": [],
        "created_at": now,
    }
    assistant_msg = {
        "id": str(uuid.uuid4()),
        "workspace_id": body.workspace_id,
        "role": "assistant",
        "content": response_text,
        "sources": [s.model_dump() for s in sources],
        "created_at": now,
    }

    if body.workspace_id not in chat_history_db:
        chat_history_db[body.workspace_id] = []
    chat_history_db[body.workspace_id].append(user_msg)
    chat_history_db[body.workspace_id].append(assistant_msg)

    return ChatResponse(
        message=ChatMessage(**assistant_msg),
        sources=sources,
    )


@router.post("/stream")
async def chat_stream(
    body: ChatRequest,
    current_user: User = Depends(get_current_user),
):
    """Send a message and receive a RAG-augmented response via Server-Sent Events.

    Events emitted:
    - `sources`: JSON array of source citations (sent first)
    - `token`: Individual text tokens as they're generated
    - `done`: Signal that generation is complete
    """
    get_workspace_or_404(body.workspace_id, current_user.id)

    # Retrieve relevant chunks
    try:
        chunks = embedding_service.query_chunks(
            body.workspace_id,
            body.message,
            top_k=settings.retrieval_top_k,
        )
    except Exception:
        chunks = []

    prompt = _build_rag_prompt(body.message, chunks)
    system_prompt = "You are HiveCore AI, a helpful assistant. Answer clearly and cite sources when available."

    sources = [
        {
            "document_id": c["document_id"],
            "document_name": c["document_name"],
            "text": c["text"][:300],
            "score": c["score"],
        }
        for c in chunks
    ]

    async def event_generator():
        # Send sources first
        yield {"event": "sources", "data": json.dumps(sources)}

        full_response = ""
        try:
            token_gen = await llm_service.generate(prompt, system_prompt, stream=True)
            async for token in token_gen:
                full_response += token
                yield {"event": "token", "data": token}
        except Exception as exc:
            yield {"event": "error", "data": str(exc)}
            return

        yield {"event": "done", "data": ""}

        # Save to history
        now = datetime.now(timezone.utc).isoformat()
        user_msg = {
            "id": str(uuid.uuid4()),
            "workspace_id": body.workspace_id,
            "role": "user",
            "content": body.message,
            "sources": [],
            "created_at": now,
        }
        assistant_msg = {
            "id": str(uuid.uuid4()),
            "workspace_id": body.workspace_id,
            "role": "assistant",
            "content": full_response,
            "sources": sources,
            "created_at": now,
        }
        if body.workspace_id not in chat_history_db:
            chat_history_db[body.workspace_id] = []
        chat_history_db[body.workspace_id].append(user_msg)
        chat_history_db[body.workspace_id].append(assistant_msg)

    return EventSourceResponse(event_generator())


@router.get("/history/{workspace_id}", response_model=ChatHistory)
async def get_chat_history(
    workspace_id: str,
    current_user: User = Depends(get_current_user),
):
    """Retrieve the conversation history for a workspace."""
    get_workspace_or_404(workspace_id, current_user.id)

    messages = chat_history_db.get(workspace_id, [])
    return ChatHistory(
        messages=[ChatMessage(**m) for m in messages],
        workspace_id=workspace_id,
    )
