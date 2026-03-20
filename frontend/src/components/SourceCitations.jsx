import React, { useState } from 'react';

/**
 * Collapsible panel showing which documents contributed to a response.
 */
const SourceCitations = ({ sources }) => {
  const [expanded, setExpanded] = useState(false);

  if (!sources || sources.length === 0) return null;

  return (
    <div style={styles.container}>
      <button
        onClick={() => setExpanded(!expanded)}
        style={styles.toggle}
      >
        <span>{expanded ? '▾' : '▸'} Sources ({sources.length})</span>
      </button>
      {expanded && (
        <div style={styles.list}>
          {sources.map((source, idx) => (
            <div key={idx} style={styles.item}>
              <div style={styles.itemHeader}>
                <span style={styles.docName}>{source.document_name}</span>
                {source.score != null && (
                  <span style={styles.score}>{(source.score * 100).toFixed(0)}% match</span>
                )}
              </div>
              <div style={styles.text}>{source.text}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    margin: '0.5rem 0',
  },
  toggle: {
    background: 'none',
    border: 'none',
    color: '#0078d4',
    fontSize: '0.82rem',
    cursor: 'pointer',
    padding: '0.2rem 0',
    fontWeight: '600',
  },
  list: {
    marginTop: '0.4rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  item: {
    padding: '0.6rem 0.8rem',
    backgroundColor: '#f8f9fa',
    borderRadius: '6px',
    borderLeft: '3px solid #0078d4',
  },
  itemHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.3rem',
  },
  docName: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: '#333',
  },
  score: {
    fontSize: '0.72rem',
    color: '#0078d4',
    fontWeight: '600',
  },
  text: {
    fontSize: '0.78rem',
    color: '#666',
    lineHeight: '1.4',
    overflow: 'hidden',
    display: '-webkit-box',
    WebkitLineClamp: 3,
    WebkitBoxOrient: 'vertical',
  },
};

export default SourceCitations;
