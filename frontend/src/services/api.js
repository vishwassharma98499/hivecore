/**
 * API client with automatic auth headers and demo mode fallback.
 */

import { isDemoMode, demoService } from './demoService';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000';

function getToken() {
  return localStorage.getItem('access_token');
}

function authHeaders(extra = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...extra };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: authHeaders(options.headers),
  });

  if (response.status === 401) {
    localStorage.removeItem('access_token');
    window.location.href = '/login';
    throw new Error('Session expired');
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(err.detail || `HTTP ${response.status}`);
  }

  if (response.status === 204) return null;
  return response.json();
}

const api = {
  // Auth
  exchangeToken: (code, codeVerifier) =>
    request('/auth/token', { method: 'POST', body: JSON.stringify({ code, code_verifier: codeVerifier }) }),
  mockLogin: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  getProfile: () => request('/auth/me'),
  logout: () => request('/auth/logout', { method: 'POST' }),

  // Workspaces
  listWorkspaces: () => request('/api/workspaces'),
  createWorkspace: (data) =>
    request('/api/workspaces', { method: 'POST', body: JSON.stringify(data) }),
  updateWorkspace: (id, data) =>
    request(`/api/workspaces/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Documents
  listDocuments: (workspaceId) =>
    request(`/api/documents?workspace_id=${workspaceId}`),
  uploadDocument: async (workspaceId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('workspace_id', workspaceId);
    const token = getToken();
    const response = await fetch(`${API_BASE}/api/documents/upload?workspace_id=${workspaceId}`, {
      method: 'POST',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      body: formData,
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({ detail: 'Upload failed' }));
      throw new Error(err.detail || 'Upload failed');
    }
    return response.json();
  },
  deleteDocument: (documentId) =>
    request(`/api/documents/${documentId}`, { method: 'DELETE' }),

  // Chat
  chat: (message, workspaceId) =>
    request('/api/chat', { method: 'POST', body: JSON.stringify({ message, workspace_id: workspaceId }) }),
  chatStream: (message, workspaceId, onToken, onSources, onDone, onError) => {
    const token = getToken();
    const controller = new AbortController();

    fetch(`${API_BASE}/api/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ message, workspace_id: workspaceId }),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let fullText = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('event: ')) {
              const eventType = line.slice(7).trim();
              continue;
            }
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              // Parse based on what we see
              try {
                const parsed = JSON.parse(data);
                if (Array.isArray(parsed)) {
                  onSources(parsed);
                  continue;
                }
              } catch {}
              if (data === '') {
                onDone(fullText);
                continue;
              }
              fullText += data;
              onToken(data);
            }
          }
        }
        onDone(fullText);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          onError?.(err.message);
        }
      });

    return () => controller.abort();
  },
  getChatHistory: (workspaceId) =>
    request(`/api/chat/history/${workspaceId}`),

  // Agents
  listAgents: (workspaceId) =>
    request(`/api/agents?workspace_id=${workspaceId}`),
  createAgent: (data) =>
    request('/api/agents', { method: 'POST', body: JSON.stringify(data) }),
  deleteAgent: (agentId) =>
    request(`/api/agents/${agentId}`, { method: 'DELETE' }),
  runAgent: (agentId, message) =>
    request(`/api/agents/${agentId}/run`, { method: 'POST', body: JSON.stringify({ message }) }),
};

export default api;
