import React from 'react';

/**
 * Card displaying an agent with its tools and actions.
 */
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
          <span key={tool} className="badge badge-blue" style={styles.toolBadge}>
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
    background: 'white',
    borderRadius: '10px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
    padding: '1.2rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.6rem',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  name: {
    fontSize: '1.05rem',
    fontWeight: '700',
    color: '#1a1a2e',
    margin: 0,
  },
  deleteBtn: {
    background: 'none',
    border: 'none',
    color: '#999',
    fontSize: '0.9rem',
    cursor: 'pointer',
    padding: '0.1rem 0.3rem',
    borderRadius: '4px',
  },
  prompt: {
    fontSize: '0.82rem',
    color: '#666',
    lineHeight: '1.4',
    margin: 0,
  },
  tools: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.35rem',
  },
  toolBadge: {
    fontSize: '0.72rem',
  },
  footer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '0.3rem',
    paddingTop: '0.5rem',
    borderTop: '1px solid #f0f0f0',
  },
  model: {
    fontSize: '0.75rem',
    color: '#999',
  },
};

export default AgentCard;
