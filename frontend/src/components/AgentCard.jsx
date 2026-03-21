import React from 'react';

const AgentCard = ({ agent, onRun, onDelete }) => {
  const toolLabels = {
    search_knowledge_base: 'Knowledge Base',
    calculator: 'Calculator',
    web_search_mock: 'Web Search',
  };

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <h3 style={styles.name}>{agent.name}</h3>
        <button onClick={() => onDelete(agent.id)} style={styles.deleteBtn} title="Delete agent">
          ✕
        </button>
      </div>

      <p style={styles.prompt}>
        {agent.system_prompt.length > 120
          ? agent.system_prompt.substring(0, 120) + '...'
          : agent.system_prompt}
      </p>

      <div style={styles.tools}>
        {agent.tools.map(tool => (
          <span key={tool} className="badge badge-blue">
            {toolLabels[tool] || tool}
          </span>
        ))}
      </div>

      <div style={styles.footer}>
        <span style={styles.model}>Model: {agent.model || 'default'}</span>
        <button onClick={() => onRun(agent)} className="btn btn-primary btn-sm">
          Run
        </button>
      </div>
    </div>
  );
};

const styles = {
  card: {
    background: 'var(--c-surface)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: 'var(--shadow-sm)',
    padding: 'var(--sp-5)',
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--sp-3)',
    transition: 'box-shadow 0.15s',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  name: {
    fontSize: 'var(--text-lg)',
    fontWeight: '700',
    color: 'var(--c-text)',
    margin: 0,
  },
  deleteBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--c-text-muted)',
    fontSize: '0.875rem',
    cursor: 'pointer',
    padding: '0.125rem 0.25rem',
    borderRadius: '4px',
    transition: 'color 0.12s',
  },
  prompt: {
    fontSize: 'var(--text-sm)',
    color: 'var(--c-text-secondary)',
    lineHeight: '1.5',
    margin: 0,
  },
  tools: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 'var(--sp-2)',
  },
  footer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 'var(--sp-1)',
    paddingTop: 'var(--sp-3)',
    borderTop: '1px solid var(--c-border-light)',
  },
  model: {
    fontSize: 'var(--text-xs)',
    color: 'var(--c-text-muted)',
  },
};

export default AgentCard;
