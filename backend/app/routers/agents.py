"""
Agent management router: create, list, and execute autonomous AI agents.
Each agent has a system prompt, selected tools, and runs within a workspace context.
"""

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import (
    get_current_user,
    get_workspace_or_404,
    agents_db,
)
from app.models.schemas import (
    Agent,
    AgentCreate,
    AgentRun,
    AgentRunRequest,
    ToolCall,
    User,
)
from app.services.agent_executor import run_agent

router = APIRouter(prefix="/api/agents", tags=["Agents"])


@router.post("", response_model=Agent, status_code=status.HTTP_201_CREATED)
async def create_agent(
    body: AgentCreate,
    current_user: User = Depends(get_current_user),
):
    """Create a new AI agent in a workspace.

    An agent consists of a system prompt defining its personality and behavior,
    a set of tools it can use, and a target model.
    """
    get_workspace_or_404(body.workspace_id, current_user.id)

    agent_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    agent_record = {
        "id": agent_id,
        "name": body.name,
        "system_prompt": body.system_prompt,
        "tools": [t.value for t in body.tools],
        "model": body.model,
        "workspace_id": body.workspace_id,
        "owner_id": current_user.id,
        "created_at": now,
    }
    agents_db[agent_id] = agent_record
    return Agent(**agent_record)


@router.get("", response_model=list[Agent])
async def list_agents(
    workspace_id: str,
    current_user: User = Depends(get_current_user),
):
    """List all agents in a workspace."""
    get_workspace_or_404(workspace_id, current_user.id)

    agents = [
        Agent(**a)
        for a in agents_db.values()
        if a["workspace_id"] == workspace_id
    ]
    return sorted(agents, key=lambda a: a.created_at, reverse=True)


@router.get("/{agent_id}", response_model=Agent)
async def get_agent(
    agent_id: str,
    current_user: User = Depends(get_current_user),
):
    """Get a single agent by ID."""
    agent = agents_db.get(agent_id)
    if not agent:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")
    get_workspace_or_404(agent["workspace_id"], current_user.id)
    return Agent(**agent)


@router.delete("/{agent_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_agent(
    agent_id: str,
    current_user: User = Depends(get_current_user),
):
    """Delete an agent."""
    agent = agents_db.get(agent_id)
    if not agent:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")
    get_workspace_or_404(agent["workspace_id"], current_user.id)
    del agents_db[agent_id]


@router.post("/{agent_id}/run", response_model=AgentRun)
async def execute_agent(
    agent_id: str,
    body: AgentRunRequest,
    current_user: User = Depends(get_current_user),
):
    """Execute an agent with a user message.

    The agent will use a ReAct-style loop to reason about the message,
    optionally call tools, and produce a final answer.
    """
    agent = agents_db.get(agent_id)
    if not agent:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")
    get_workspace_or_404(agent["workspace_id"], current_user.id)

    try:
        result = await run_agent(
            agent_system_prompt=agent["system_prompt"],
            available_tools=agent["tools"],
            user_message=body.message,
            workspace_id=agent["workspace_id"],
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Agent execution failed: {exc}",
        )

    tool_calls = [
        ToolCall(
            tool_name=tc["tool_name"],
            tool_input=tc["tool_input"],
            tool_output=tc["tool_output"],
            iteration=tc["iteration"],
        )
        for tc in result["tool_calls"]
    ]

    return AgentRun(
        agent_id=agent_id,
        input_message=body.message,
        output_message=result["output_message"],
        tool_calls=tool_calls,
        iterations=result["iterations"],
        completed_at=datetime.now(timezone.utc).isoformat(),
    )
