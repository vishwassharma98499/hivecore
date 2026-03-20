"""
LLM adapter supporting Ollama (local) and OpenAI (cloud) providers.
Provides both streaming and non-streaming generation interfaces.
"""

import json
import logging
from typing import AsyncGenerator

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


async def generate(
    prompt: str,
    system_prompt: str = "",
    stream: bool = False,
) -> str | AsyncGenerator[str, None]:
    """Generate text from the configured LLM provider.

    Args:
        prompt: The user message / prompt.
        system_prompt: Optional system-level instructions.
        stream: If True, returns an async generator yielding tokens.

    Returns:
        Complete response string (stream=False) or async generator of tokens (stream=True).
    """
    if settings.llm_provider == "openai":
        if stream:
            return _stream_openai(prompt, system_prompt)
        return await _call_openai(prompt, system_prompt)
    else:
        if stream:
            return _stream_ollama(prompt, system_prompt)
        return await _call_ollama(prompt, system_prompt)


# ── Ollama ────────────────────────────────────────────────────────────────────

async def _call_ollama(prompt: str, system_prompt: str = "") -> str:
    """Non-streaming call to Ollama."""
    url = f"{settings.ollama_base_url}/api/generate"
    payload = {
        "model": settings.ollama_model,
        "prompt": prompt,
        "stream": False,
    }
    if system_prompt:
        payload["system"] = system_prompt

    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(url, json=payload)
        response.raise_for_status()
        data = response.json()
        return data.get("response", "")


async def _stream_ollama(prompt: str, system_prompt: str = "") -> AsyncGenerator[str, None]:
    """Streaming call to Ollama, yielding tokens as they arrive."""
    url = f"{settings.ollama_base_url}/api/generate"
    payload = {
        "model": settings.ollama_model,
        "prompt": prompt,
        "stream": True,
    }
    if system_prompt:
        payload["system"] = system_prompt

    async with httpx.AsyncClient(timeout=120.0) as client:
        async with client.stream("POST", url, json=payload) as response:
            response.raise_for_status()
            async for line in response.aiter_lines():
                if line.strip():
                    try:
                        data = json.loads(line)
                        token = data.get("response", "")
                        if token:
                            yield token
                        if data.get("done", False):
                            break
                    except json.JSONDecodeError:
                        continue


# ── OpenAI ────────────────────────────────────────────────────────────────────

async def _call_openai(prompt: str, system_prompt: str = "") -> str:
    """Non-streaming call to OpenAI Chat Completions API."""
    url = "https://api.openai.com/v1/chat/completions"
    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": prompt})

    headers = {
        "Authorization": f"Bearer {settings.openai_api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": settings.openai_model,
        "messages": messages,
        "stream": False,
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(url, json=payload, headers=headers)
        response.raise_for_status()
        data = response.json()
        return data["choices"][0]["message"]["content"]


async def _stream_openai(prompt: str, system_prompt: str = "") -> AsyncGenerator[str, None]:
    """Streaming call to OpenAI, yielding tokens via SSE."""
    url = "https://api.openai.com/v1/chat/completions"
    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": prompt})

    headers = {
        "Authorization": f"Bearer {settings.openai_api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": settings.openai_model,
        "messages": messages,
        "stream": True,
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        async with client.stream("POST", url, json=payload, headers=headers) as response:
            response.raise_for_status()
            async for line in response.aiter_lines():
                if line.startswith("data: "):
                    data_str = line[6:]
                    if data_str.strip() == "[DONE]":
                        break
                    try:
                        data = json.loads(data_str)
                        delta = data["choices"][0].get("delta", {})
                        token = delta.get("content", "")
                        if token:
                            yield token
                    except (json.JSONDecodeError, KeyError, IndexError):
                        continue


async def generate_for_agent(
    prompt: str,
    system_prompt: str = "",
) -> str:
    """Non-streaming generation used by the agent executor.

    Always returns a complete string (never streams) because the agent loop
    needs to parse the full response to detect tool calls.
    """
    return await generate(prompt, system_prompt, stream=False)
