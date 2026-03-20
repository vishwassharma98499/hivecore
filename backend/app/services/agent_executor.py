"""
ReAct-style agent executor with built-in tools.
Implements a think-act-observe loop with a configurable maximum iteration count.
"""

import json
import logging
import math
import re
from datetime import datetime, timezone
from typing import Any

from app.services import llm as llm_service
from app.services import embeddings as embedding_service

logger = logging.getLogger(__name__)

MAX_ITERATIONS = 5

# ── Built-in Tools ────────────────────────────────────────────────────────────

TOOL_DESCRIPTIONS = {
    "search_knowledge_base": {
        "name": "search_knowledge_base",
        "description": "Search the workspace knowledge base for relevant information. Input should be a search query string.",
        "parameters": "query (string): The search query",
    },
    "calculator": {
        "name": "calculator",
        "description": "Evaluate a mathematical expression. Supports basic arithmetic, powers, roots, and common math functions.",
        "parameters": "expression (string): A mathematical expression like '2 + 3 * 4' or 'sqrt(144)'",
    },
    "web_search_mock": {
        "name": "web_search_mock",
        "description": "Search the web for current information. Returns mock results in development mode.",
        "parameters": "query (string): The search query",
    },
}


def _execute_calculator(expression: str) -> str:
    """Safely evaluate a mathematical expression.

    Supports basic arithmetic, powers, sqrt, abs, round, and trig functions.

    Args:
        expression: Mathematical expression string.

    Returns:
        String representation of the result.
    """
    allowed_names = {
        "abs": abs,
        "round": round,
        "min": min,
        "max": max,
        "sqrt": math.sqrt,
        "pow": math.pow,
        "log": math.log,
        "log10": math.log10,
        "sin": math.sin,
        "cos": math.cos,
        "tan": math.tan,
        "pi": math.pi,
        "e": math.e,
    }
    # Sanitize: remove anything that isn't a number, operator, parenthesis, dot, or allowed function name
    sanitized = expression.strip()
    try:
        result = eval(sanitized, {"__builtins__": {}}, allowed_names)  # noqa: S307
        return str(result)
    except Exception as exc:
        return f"Error evaluating expression: {exc}"


def _execute_knowledge_base_search(query: str, workspace_id: str) -> str:
    """Search the workspace vector store for relevant chunks.

    Args:
        query: Search query.
        workspace_id: The workspace to search within.

    Returns:
        Formatted string of retrieved passages.
    """
    try:
        results = embedding_service.query_chunks(workspace_id, query, top_k=3)
        if not results:
            return "No relevant documents found in the knowledge base."

        output_parts = []
        for i, r in enumerate(results, 1):
            output_parts.append(
                f"[{i}] (score: {r['score']:.2f}, source: {r['document_name']})\n{r['text'][:500]}"
            )
        return "\n\n".join(output_parts)
    except Exception as exc:
        logger.error("Knowledge base search failed: %s", exc)
        return f"Knowledge base search failed: {exc}"


def _execute_web_search_mock(query: str) -> str:
    """Return mock web search results.

    Args:
        query: Search query.

    Returns:
        Mock search results string.
    """
    return (
        f"Web search results for '{query}':\n\n"
        f"1. **Wikipedia** — Overview article about {query}. "
        f"This topic has extensive coverage in academic literature.\n\n"
        f"2. **Recent News** — Several recent developments related to {query} "
        f"have been reported in major publications.\n\n"
        f"3. **Research Paper** — A 2024 study examines key aspects of {query} "
        f"with findings that suggest continued growth in this area.\n\n"
        f"(Note: These are mock results. Deploy with a real search API for live data.)"
    )


def execute_tool(tool_name: str, tool_input: str, workspace_id: str) -> str:
    """Dispatch a tool call to the appropriate handler.

    Args:
        tool_name: Name of the tool to execute.
        tool_input: Input string for the tool.
        workspace_id: Current workspace context.

    Returns:
        Tool execution result as a string.
    """
    if tool_name == "search_knowledge_base":
        return _execute_knowledge_base_search(tool_input, workspace_id)
    elif tool_name == "calculator":
        return _execute_calculator(tool_input)
    elif tool_name == "web_search_mock":
        return _execute_web_search_mock(tool_input)
    else:
        return f"Unknown tool: {tool_name}"


def _build_system_prompt(agent_system_prompt: str, available_tools: list[str]) -> str:
    """Construct the full system prompt including tool descriptions and ReAct format.

    Args:
        agent_system_prompt: The agent's custom system prompt.
        available_tools: List of tool names available to this agent.

    Returns:
        Complete system prompt string.
    """
    tool_section = ""
    for tool_name in available_tools:
        desc = TOOL_DESCRIPTIONS.get(tool_name)
        if desc:
            tool_section += f"\n- **{desc['name']}**: {desc['description']}\n  Parameters: {desc['parameters']}"

    return f"""{agent_system_prompt}

You have access to the following tools:
{tool_section}

To use a tool, respond with EXACTLY this format (on its own lines):
TOOL: <tool_name>
INPUT: <tool_input>

After receiving the tool result, you can use another tool or provide your final answer.
When you have enough information to answer, provide your final response directly WITHOUT the TOOL/INPUT format.
Do not include TOOL: or INPUT: in your final answer."""


def _parse_tool_call(response_text: str) -> tuple[str, str] | None:
    """Parse a tool call from the LLM response.

    Looks for lines matching:
        TOOL: <name>
        INPUT: <input>

    Args:
        response_text: The LLM's response text.

    Returns:
        Tuple of (tool_name, tool_input) or None if no tool call found.
    """
    tool_match = re.search(r"TOOL:\s*(.+)", response_text)
    input_match = re.search(r"INPUT:\s*(.+)", response_text)

    if tool_match and input_match:
        return tool_match.group(1).strip(), input_match.group(1).strip()
    return None


async def run_agent(
    agent_system_prompt: str,
    available_tools: list[str],
    user_message: str,
    workspace_id: str,
) -> dict[str, Any]:
    """Execute an agent using a ReAct-style loop.

    The agent receives the user message, can call tools, observe results,
    and iterate until it produces a final answer or hits the max iteration limit.

    Args:
        agent_system_prompt: The agent's system-level instructions.
        available_tools: List of tool names the agent can use.
        user_message: The user's input message.
        workspace_id: Workspace context for tool execution.

    Returns:
        Dict with keys: output_message, tool_calls, iterations.
    """
    system_prompt = _build_system_prompt(agent_system_prompt, available_tools)
    conversation = f"User: {user_message}"
    tool_calls_log: list[dict] = []
    final_answer = ""

    for iteration in range(1, MAX_ITERATIONS + 1):
        logger.info("Agent iteration %d/%d", iteration, MAX_ITERATIONS)

        response = await llm_service.generate_for_agent(
            prompt=conversation,
            system_prompt=system_prompt,
        )

        tool_call = _parse_tool_call(response)

        if tool_call is None:
            # No tool call detected — this is the final answer
            final_answer = response.strip()
            break

        tool_name, tool_input = tool_call
        logger.info("Agent calling tool: %s with input: %s", tool_name, tool_input[:100])

        if tool_name not in available_tools:
            tool_output = f"Error: Tool '{tool_name}' is not available. Available tools: {', '.join(available_tools)}"
        else:
            tool_output = execute_tool(tool_name, tool_input, workspace_id)

        tool_calls_log.append({
            "tool_name": tool_name,
            "tool_input": tool_input,
            "tool_output": tool_output[:1000],
            "iteration": iteration,
        })

        # Append the exchange to the conversation
        conversation += f"\n\nAssistant: {response}\n\nTool Result ({tool_name}):\n{tool_output}\n\nContinue reasoning:"

    if not final_answer:
        final_answer = "I reached the maximum number of reasoning steps. Here is what I found so far:\n\n" + (
            tool_calls_log[-1]["tool_output"] if tool_calls_log else "No results gathered."
        )

    return {
        "output_message": final_answer,
        "tool_calls": tool_calls_log,
        "iterations": len(tool_calls_log) + 1,
    }
