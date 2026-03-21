import React, { useState, useEffect, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { isDemoMode, demoService } from '../services/demoService';
import api from '../services/api';
import AgentCard from '../components/AgentCard';

const AVAILABLE_TOOLS = [
  { value: 'search_knowledge_base', label: 'Knowledge Base Search' },
  { value: 'calculator', label: 'Calculator' },
  { value: 'web_search_mock', label: 'Web Search (Mock)' },
];

const Agents = () => {
  const { isAuthenticated, loading, activeWorkspace } = useAuth();
  const [agents, setAgents] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [runningAgent, setRunningAgent] = useState(null);
  const [runInput, setRunInput] = useState('');
  const [runResult, setRunResult] = useState(null);
  const [runLoading, setRunLoading] = useState(false);
  const [error, setError] = useState('');

  const [formName, setFormName] = useState('');
  const [formPrompt, setFormPrompt] = useState('');
  const [formTools, setFormTools] = useState(['search_knowledge_base']);
  const [creating, setCreating] = useState(false);

  const loadAgents = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const data = isDemoMode
        ? await demoService.listAgents()
        : await api.listAgents(activeWorkspace.id);
      setAgents(Array.isArray(data) ? data : []);
    } catch {}
  }, [activeWorkspace]);

  useEffect(() => {
    if (isAuthenticated && activeWorkspace) loadAgents();
  }, [isAuthenticated, activeWorkspace, loadAgents]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formName.trim() || !formPrompt.trim()) return;
    setCreating(true);
    setError('');
    try {
      const data = {
        name: formName.trim(),
        system_prompt: formPrompt.trim(),
        tools: formTools,
        model: 'default',
        workspace_id: activeWorkspace.id,
      };
      if (isDemoMode) {
        await demoService.createAgent(data);
      } else {
        await api.createAgent(data);
      }
      setFormName('');
      setFormPrompt('');
      setFormTools(['search_knowledge_base']);
      setShowCreate(false);
      await loadAgents();
    } catch (err) {
      setError(err.message || 'Failed to create agent');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (agentId) => {
    if (!window.confirm('Delete this agent?')) return;
    try {
      if (isDemoMode) {
        await demoService.deleteAgent(agentId);
      } else {
        await api.deleteAgent(agentId);
      }
      await loadAgents();
    } catch (err) {
      setError(err.message || 'Failed to delete agent');
    }
  };

  const handleRun = (agent) => {
    setRunningAgent(agent);
    setRunResult(null);
    setRunInput('');
  };

  const executeRun = async () => {
    if (!runInput.trim() || !runningAgent) return;
    setRunLoading(true);
    setRunResult(null);
    try {
      const result = isDemoMode
        ? await demoService.runAgent(runningAgent.id, runInput.trim())
        : await api.runAgent(runningAgent.id, runInput.trim());
      setRunResult(result);
    } catch (err) {
      setError(err.message || 'Agent execution failed');
    } finally {
      setRunLoading(false);
    }
  };

  const toggleTool = (tool) => {
    setFormTools(prev =>
      prev.includes(tool)
        ? prev.filter(t => t !== tool)
        : [...prev, tool]
    );
  };

  if (loading) return <div style={styles.loading}><div className="spinner" /></div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return (
    <div>
      <div className="page-header">
        <h1>Agents</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>
          {showCreate ? 'Cancel' : '+ New Agent'}
        </button>
      </div>

      {error && <div style={styles.alert}>{error}</div>}

      {showCreate && (
        <div className="card" style={{ marginBottom: 'var(--sp-6)' }}>
          <h3 style={styles.formTitle}>Create Agent</h3>
          <div style={styles.form}>
            <div style={styles.field}>
              <label>Agent Name</label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Research Assistant"
              />
            </div>
            <div style={styles.field}>
              <label>System Prompt</label>
              <textarea
                value={formPrompt}
                onChange={(e) => setFormPrompt(e.target.value)}
                placeholder="Describe the agent's role and behavior..."
                rows={4}
              />
            </div>
            <div style={styles.field}>
              <label>Tools</label>
              <div style={styles.toolGrid}>
                {AVAILABLE_TOOLS.map(tool => (
                  <label key={tool.value} style={styles.toolCheckbox}>
                    <input
                      type="checkbox"
                      checked={formTools.includes(tool.value)}
                      onChange={() => toggleTool(tool.value)}
                    />
                    <span>{tool.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <button
              className="btn btn-primary"
              onClick={handleCreate}
              disabled={creating || !formName.trim() || !formPrompt.trim()}
            >
              {creating ? 'Creating...' : 'Create Agent'}
            </button>
          </div>
        </div>
      )}

      {runningAgent && (
        <div className="card" style={{ marginBottom: 'var(--sp-6)' }}>
          <div style={styles.runHeader}>
            <h3 style={styles.formTitle}>Run: {runningAgent.name}</h3>
            <button
              onClick={() => { setRunningAgent(null); setRunResult(null); }}
              style={styles.closeBtn}
            >
              ✕
            </button>
          </div>
          <div style={styles.runInput}>
            <input
              type="text"
              value={runInput}
              onChange={(e) => setRunInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && executeRun()}
              placeholder="Ask the agent something..."
              disabled={runLoading}
            />
            <button
              className="btn btn-primary"
              onClick={executeRun}
              disabled={runLoading || !runInput.trim()}
            >
              {runLoading ? 'Running...' : 'Run'}
            </button>
          </div>
          {runResult && (
            <div style={styles.runResult}>
              <div style={styles.resultSection}>
                <strong>Response:</strong>
                <p style={styles.resultText}>{runResult.output_message}</p>
              </div>
              {runResult.tool_calls?.length > 0 && (
                <div style={styles.resultSection}>
                  <strong>Tool Calls ({runResult.iterations - 1} iteration{runResult.iterations > 2 ? 's' : ''}):</strong>
                  {runResult.tool_calls.map((tc, i) => (
                    <div key={i} style={styles.toolCall}>
                      <div style={styles.tcHeader}>
                        <span className="badge badge-blue">{tc.tool_name}</span>
                        <span style={styles.tcIter}>Iteration {tc.iteration}</span>
                      </div>
                      <div style={styles.tcField}><strong>Input:</strong> {tc.tool_input}</div>
                      <div style={styles.tcField}><strong>Output:</strong> {tc.tool_output.substring(0, 200)}{tc.tool_output.length > 200 ? '...' : ''}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {agents.length === 0 && !showCreate ? (
        <div style={styles.empty} className="card">
          <div style={styles.emptyIcon}>⚙</div>
          <p style={styles.emptyText}>No agents yet</p>
          <p style={styles.emptyHint}>Create an agent to automate tasks using your knowledge base.</p>
        </div>
      ) : (
        <div style={styles.agentGrid}>
          {agents.map(agent => (
            <AgentCard
              key={agent.id}
              agent={agent}
              onRun={handleRun}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const styles = {
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '60vh',
  },
  alert: {
    padding: '0.5rem 1rem',
    backgroundColor: 'var(--c-danger-bg)',
    color: 'var(--c-danger)',
    borderRadius: 'var(--radius-sm)',
    marginBottom: 'var(--sp-4)',
    fontSize: 'var(--text-base)',
    fontWeight: '500',
  },
  formTitle: {
    fontSize: 'var(--text-lg)',
    fontWeight: '700',
    marginBottom: 'var(--sp-4)',
    color: 'var(--c-text)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--sp-4)',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--sp-1)',
  },
  toolGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--sp-2)',
  },
  toolCheckbox: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--sp-2)',
    fontSize: 'var(--text-base)',
    cursor: 'pointer',
    color: 'var(--c-text-secondary)',
  },
  runHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    fontSize: '1rem',
    color: 'var(--c-text-muted)',
    cursor: 'pointer',
    padding: '0.25rem',
    borderRadius: 'var(--radius-sm)',
  },
  runInput: {
    display: 'flex',
    gap: 'var(--sp-2)',
    marginBottom: 'var(--sp-4)',
  },
  runResult: {
    borderTop: '1px solid var(--c-border-light)',
    paddingTop: 'var(--sp-4)',
  },
  resultSection: {
    marginBottom: 'var(--sp-4)',
  },
  resultText: {
    marginTop: 'var(--sp-2)',
    fontSize: 'var(--text-base)',
    lineHeight: '1.6',
    color: 'var(--c-text)',
    whiteSpace: 'pre-wrap',
  },
  toolCall: {
    marginTop: 'var(--sp-2)',
    padding: '0.5rem 0.75rem',
    backgroundColor: 'var(--c-surface-raised)',
    borderRadius: 'var(--radius-sm)',
    borderLeft: '3px solid var(--c-primary)',
  },
  tcHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--sp-2)',
    marginBottom: 'var(--sp-2)',
  },
  tcIter: {
    fontSize: 'var(--text-xs)',
    color: 'var(--c-text-muted)',
  },
  tcField: {
    fontSize: 'var(--text-sm)',
    color: 'var(--c-text-secondary)',
    marginBottom: '0.125rem',
    lineHeight: '1.5',
  },
  empty: {
    textAlign: 'center',
    padding: 'var(--sp-12) var(--sp-6)',
  },
  emptyIcon: {
    fontSize: '2.5rem',
    marginBottom: 'var(--sp-2)',
    opacity: 0.5,
  },
  emptyText: {
    fontSize: 'var(--text-lg)',
    fontWeight: '600',
    color: 'var(--c-text-secondary)',
    margin: '0 0 0.25rem',
  },
  emptyHint: {
    fontSize: 'var(--text-sm)',
    color: 'var(--c-text-muted)',
  },
  agentGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
    gap: 'var(--sp-4)',
  },
};

export default Agents;
