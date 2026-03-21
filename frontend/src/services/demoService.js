/**
 * Demo service for running HiveCore without a backend.
 * Provides mock data, keyword-based search, and simulated streaming.
 * Used when deployed to GitHub Pages or when no API URL is configured.
 */

export const isDemoMode =
  !process.env.REACT_APP_API_URL ||
  process.env.REACT_APP_API_URL === '' ||
  (typeof window !== 'undefined' && window.location.hostname.includes('github.io')) ||
  (typeof window !== 'undefined' && window.location.hostname === 'localhost' && !process.env.REACT_APP_API_URL);

// ── Sample Knowledge Base ────────────────────────────────────────────────────

const SAMPLE_CHUNKS = [
  {
    id: 'chunk-1',
    document_id: 'doc-1',
    document_name: 'Introduction to RAG.pdf',
    text: 'Retrieval-Augmented Generation (RAG) combines information retrieval with text generation. The system first retrieves relevant documents from a knowledge base using semantic search, then uses those documents as context for a language model to generate accurate, grounded responses.',
  },
  {
    id: 'chunk-2',
    document_id: 'doc-1',
    document_name: 'Introduction to RAG.pdf',
    text: 'Vector databases like ChromaDB store document embeddings and enable fast similarity search. When a user asks a question, the query is embedded using the same model and compared against stored vectors to find the most relevant passages.',
  },
  {
    id: 'chunk-3',
    document_id: 'doc-2',
    document_name: 'Agent Systems Overview.md',
    text: 'Autonomous AI agents use a ReAct (Reasoning + Acting) loop. The agent receives a task, reasons about what information it needs, selects and executes appropriate tools, observes the results, and iterates until it can provide a final answer.',
  },
  {
    id: 'chunk-4',
    document_id: 'doc-2',
    document_name: 'Agent Systems Overview.md',
    text: 'Tool-calling enables agents to interact with external systems. Common tools include knowledge base search, calculators, web search, and API integrations. The agent decides which tool to use based on the current task context.',
  },
  {
    id: 'chunk-5',
    document_id: 'doc-3',
    document_name: 'Multi-Tenancy Architecture.txt',
    text: 'Multi-tenant systems isolate data between different organizations or workspaces. Each tenant has its own document collection, vector store namespace, chat history, and agent configurations. This ensures data privacy and prevents cross-tenant data leakage.',
  },
  {
    id: 'chunk-6',
    document_id: 'doc-3',
    document_name: 'Multi-Tenancy Architecture.txt',
    text: 'Authentication in multi-tenant platforms typically uses OAuth 2.0 or SAML for SSO. Azure AD provides enterprise-grade SSO with support for PKCE flow, RBAC through JWT claims, and conditional access policies.',
  },
  {
    id: 'chunk-7',
    document_id: 'doc-4',
    document_name: 'LLM Integration Patterns.pdf',
    text: 'Streaming responses improve user experience by showing tokens as they are generated. Server-Sent Events (SSE) provide a simple protocol for server-to-client streaming over HTTP. The frontend progressively renders text as tokens arrive.',
  },
  {
    id: 'chunk-8',
    document_id: 'doc-4',
    document_name: 'LLM Integration Patterns.pdf',
    text: 'The adapter pattern allows switching between LLM providers without changing application code. A common interface abstracts differences between Ollama (local), OpenAI, and Azure OpenAI, making the system flexible and vendor-independent.',
  },
  {
    id: 'chunk-9',
    document_id: 'doc-5',
    document_name: 'Docker Deployment Guide.md',
    text: 'Container orchestration with Docker Compose simplifies deploying multi-service applications. A typical AI platform stack includes the API server, frontend, vector database (ChromaDB), and LLM inference server (Ollama), all connected via a shared network.',
  },
  {
    id: 'chunk-10',
    document_id: 'doc-5',
    document_name: 'Docker Deployment Guide.md',
    text: 'Production deployments should use multi-stage Docker builds to minimize image size, health checks for container orchestration, environment variable configuration, and persistent volumes for data that must survive container restarts.',
  },
];

const SAMPLE_DOCUMENTS = [
  { id: 'doc-1', filename: 'Introduction to RAG.pdf', content_type: 'application/pdf', size_bytes: 245000, chunk_count: 2, uploaded_at: '2025-11-15T10:30:00Z' },
  { id: 'doc-2', filename: 'Agent Systems Overview.md', content_type: 'text/markdown', size_bytes: 18400, chunk_count: 2, uploaded_at: '2025-11-16T14:22:00Z' },
  { id: 'doc-3', filename: 'Multi-Tenancy Architecture.txt', content_type: 'text/plain', size_bytes: 12300, chunk_count: 2, uploaded_at: '2025-11-17T09:15:00Z' },
  { id: 'doc-4', filename: 'LLM Integration Patterns.pdf', content_type: 'application/pdf', size_bytes: 189000, chunk_count: 2, uploaded_at: '2025-11-18T11:45:00Z' },
  { id: 'doc-5', filename: 'Docker Deployment Guide.md', content_type: 'text/markdown', size_bytes: 9800, chunk_count: 2, uploaded_at: '2025-11-19T16:00:00Z' },
];

const SAMPLE_AGENTS = [
  {
    id: 'agent-1',
    name: 'Research Assistant',
    system_prompt: 'You are a research assistant that helps users find and synthesize information from their knowledge base.',
    tools: ['search_knowledge_base', 'calculator'],
    model: 'default',
    created_at: '2025-11-15T10:00:00Z',
  },
  {
    id: 'agent-2',
    name: 'Technical Writer',
    system_prompt: 'You are a technical writer that helps create documentation based on the uploaded documents.',
    tools: ['search_knowledge_base'],
    model: 'default',
    created_at: '2025-11-16T12:00:00Z',
  },
];

// ── Search ───────────────────────────────────────────────────────────────────

function keywordSearch(query, topK = 5) {
  const queryTerms = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
  if (queryTerms.length === 0) return SAMPLE_CHUNKS.slice(0, topK);

  const scored = SAMPLE_CHUNKS.map(chunk => {
    const text = chunk.text.toLowerCase();
    let score = 0;
    queryTerms.forEach(term => {
      const regex = new RegExp(term, 'gi');
      const matches = text.match(regex);
      if (matches) score += matches.length;
    });
    return { ...chunk, score: Math.min(score / queryTerms.length, 1) };
  });

  return scored
    .filter(c => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

// ── Mock Responses ───────────────────────────────────────────────────────────

const CANNED_RESPONSES = {
  rag: 'RAG (Retrieval-Augmented Generation) is a technique that combines document retrieval with language model generation. It works by first searching a knowledge base for relevant passages using semantic similarity, then injecting those passages as context into the LLM prompt. This approach grounds the model\'s responses in actual data, reducing hallucination and improving accuracy. In HiveCore, documents are chunked, embedded using sentence-transformers, and stored in ChromaDB for fast vector search.',
  agent: 'AI agents in HiveCore use a ReAct (Reasoning + Acting) pattern. When given a task, the agent reasons about what it needs to know, selects an appropriate tool (like knowledge base search or calculator), executes it, observes the result, and repeats this cycle up to 5 times. This allows the agent to break down complex questions into steps and gather information iteratively before providing a final answer.',
  architecture: 'HiveCore\'s architecture is built on a modern stack: React 18 frontend communicating with a FastAPI backend via REST and SSE. ChromaDB provides vector storage for RAG, while Ollama or OpenAI serve as the LLM backend. The system supports multi-tenancy through workspace isolation — each workspace has its own vector collection, chat history, and agent configurations. Authentication uses Azure AD SSO with PKCE flow.',
  docker: 'The Docker Compose setup includes four services: the FastAPI backend, React frontend (via nginx), ChromaDB for vector storage, and Ollama for local LLM inference. All services communicate over a shared bridge network. Persistent volumes ensure data survives container restarts. Multi-stage builds keep production images lean.',
};

function generateResponse(query, sources) {
  const q = query.toLowerCase();
  if (q.includes('rag') || q.includes('retrieval')) return CANNED_RESPONSES.rag;
  if (q.includes('agent')) return CANNED_RESPONSES.agent;
  if (q.includes('architect') || q.includes('stack') || q.includes('how does')) return CANNED_RESPONSES.architecture;
  if (q.includes('docker') || q.includes('deploy')) return CANNED_RESPONSES.docker;

  // Fallback: synthesize from sources
  if (sources.length > 0) {
    const contextSummary = sources.map((s, i) => `[${i + 1}] ${s.text.substring(0, 120)}...`).join('\n');
    return `Based on the documents in your workspace, here is what I found:\n\n${contextSummary}\n\nThe retrieved passages suggest relevant information about your query. For more detailed analysis, you can upload additional documents or refine your question.`;
  }

  return 'I don\'t have specific information about that topic in the current workspace. Try uploading relevant documents first, or ask about RAG, agents, architecture, or Docker deployment.';
}

// ── Demo API ─────────────────────────────────────────────────────────────────

export const DEMO_USER = {
  id: 'demo-user-001',
  email: 'demo@hivecore.dev',
  name: 'Demo User',
  roles: ['user'],
};

export const DEMO_WORKSPACE = {
  id: 'demo-ws-001',
  name: 'Demo Workspace',
  description: 'Pre-loaded with sample AI/ML documents',
  owner_id: 'demo-user-001',
  created_at: '2025-11-15T00:00:00Z',
  updated_at: '2025-11-15T00:00:00Z',
};

let demoAgents = [...SAMPLE_AGENTS.map(a => ({ ...a, workspace_id: DEMO_WORKSPACE.id, owner_id: DEMO_USER.id }))];
let demoChatHistory = [];
let demoWorkspaces = [DEMO_WORKSPACE];

export const demoService = {
  // Auth
  login: async () => ({ access_token: 'demo-token', token_type: 'Bearer', expires_in: 86400, user: DEMO_USER }),
  getProfile: async () => DEMO_USER,

  // Workspaces
  listWorkspaces: async () => demoWorkspaces,
  createWorkspace: async (data) => {
    const newWs = {
      id: 'ws-' + Date.now(),
      name: data.name || 'New Workspace',
      description: data.description || '',
      owner_id: DEMO_USER.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    demoWorkspaces.push(newWs);
    return newWs;
  },

  // Documents
  listDocuments: async () => ({ documents: SAMPLE_DOCUMENTS.map(d => ({ ...d, workspace_id: DEMO_WORKSPACE.id })), total: SAMPLE_DOCUMENTS.length }),
  uploadDocument: async (file) => {
    const newDoc = {
      id: 'doc-' + Date.now(),
      workspace_id: DEMO_WORKSPACE.id,
      filename: file.name,
      content_type: file.type || 'text/plain',
      size_bytes: file.size,
      chunk_count: Math.max(1, Math.floor(file.size / 500)),
      uploaded_at: new Date().toISOString(),
    };
    SAMPLE_DOCUMENTS.push(newDoc);
    return newDoc;
  },
  deleteDocument: async (docId) => {
    const idx = SAMPLE_DOCUMENTS.findIndex(d => d.id === docId);
    if (idx !== -1) SAMPLE_DOCUMENTS.splice(idx, 1);
  },

  // Chat
  chat: async (message) => {
    const sources = keywordSearch(message, 3);
    const responseText = generateResponse(message, sources);
    const now = new Date().toISOString();
    const userMsg = { id: 'msg-' + Date.now(), workspace_id: DEMO_WORKSPACE.id, role: 'user', content: message, sources: [], created_at: now };
    const assistantMsg = { id: 'msg-' + (Date.now() + 1), workspace_id: DEMO_WORKSPACE.id, role: 'assistant', content: responseText, sources: sources.map(s => ({ document_id: s.document_id, document_name: s.document_name, text: s.text.substring(0, 200), score: s.score })), created_at: now };
    demoChatHistory.push(userMsg, assistantMsg);
    return { message: assistantMsg, sources: assistantMsg.sources };
  },

  chatStream: (message, onToken, onSources, onDone) => {
    const sources = keywordSearch(message, 3);
    const responseText = generateResponse(message, sources);
    const sourcesData = sources.map(s => ({ document_id: s.document_id, document_name: s.document_name, text: s.text.substring(0, 200), score: s.score }));

    onSources(sourcesData);

    const words = responseText.split(' ');
    let index = 0;
    let cancelled = false;

    const interval = setInterval(() => {
      if (cancelled || index >= words.length) {
        clearInterval(interval);
        if (!cancelled) {
          const now = new Date().toISOString();
          demoChatHistory.push(
            { id: 'msg-' + Date.now(), workspace_id: DEMO_WORKSPACE.id, role: 'user', content: message, sources: [], created_at: now },
            { id: 'msg-' + (Date.now() + 1), workspace_id: DEMO_WORKSPACE.id, role: 'assistant', content: responseText, sources: sourcesData, created_at: now }
          );
          onDone(responseText);
        }
        return;
      }
      onToken(words[index] + (index < words.length - 1 ? ' ' : ''));
      index++;
    }, 30);

    return () => { cancelled = true; clearInterval(interval); };
  },

  getChatHistory: async () => ({ messages: demoChatHistory, workspace_id: DEMO_WORKSPACE.id }),

  // Agents
  listAgents: async () => demoAgents,
  createAgent: async (data) => {
    const agent = { id: 'agent-' + Date.now(), ...data, workspace_id: DEMO_WORKSPACE.id, owner_id: DEMO_USER.id, created_at: new Date().toISOString() };
    demoAgents.push(agent);
    return agent;
  },
  deleteAgent: async (agentId) => {
    demoAgents = demoAgents.filter(a => a.id !== agentId);
  },
  runAgent: async (agentId, message) => {
    const agent = demoAgents.find(a => a.id === agentId);
    const sources = keywordSearch(message, 3);
    const toolCalls = agent && agent.tools.includes('search_knowledge_base') ? [{
      tool_name: 'search_knowledge_base',
      tool_input: message,
      tool_output: sources.length > 0 ? sources[0].text.substring(0, 200) : 'No results found.',
      iteration: 1,
    }] : [];
    const responseText = generateResponse(message, sources);
    return {
      agent_id: agentId,
      input_message: message,
      output_message: responseText,
      tool_calls: toolCalls,
      iterations: toolCalls.length + 1,
      completed_at: new Date().toISOString(),
    };
  },
};

export default demoService;
