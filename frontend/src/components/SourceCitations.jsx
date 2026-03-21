import React, { useState } from 'react';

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
    margin: 'var(--sp-2) 0',
  },
  toggle: {
    background: 'none',
    border: 'none',
    color: 'var(--c-primary)',
    fontSize: 'var(--text-sm)',
    cursor: 'pointer',
    padding: '0.125rem 0',
    fontWeight: '600',
  },
  list: {
    marginTop: 'var(--sp-2)',
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--sp-2)',
  },
  item: {
    padding: '0.5rem 0.75rem',
    backgroundColor: 'var(--c-surface-raised)',
    borderRadius: 'var(--radius-sm)',
    borderLeft: '3px solid var(--c-primary)',
  },
  itemHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 'var(--sp-1)',
  },
  docName: {
    fontSize: 'var(--text-sm)',
    fontWeight: '600',
    color: 'var(--c-text)',
  },
  score: {
    fontSize: 'var(--text-xs)',
    color: 'var(--c-primary)',
    fontWeight: '600',
  },
  text: {
    fontSize: 'var(--text-xs)',
    color: 'var(--c-text-secondary)',
    lineHeight: '1.5',
    overflow: 'hidden',
    display: '-webkit-box',
    WebkitLineClamp: 3,
    WebkitBoxOrient: 'vertical',
  },
};

export default SourceCitations;
