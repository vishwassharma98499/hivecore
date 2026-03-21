import React from 'react';

const StreamingMessage = ({ text }) => {
  if (!text) return null;

  return (
    <div style={styles.container}>
      <div style={styles.bubble}>
        <span>{text}</span>
        <span style={styles.cursor}>▊</span>
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'flex-start',
    marginBottom: 'var(--sp-3)',
  },
  bubble: {
    maxWidth: '80%',
    padding: '0.625rem 1rem',
    borderRadius: '12px 12px 12px 2px',
    backgroundColor: '#f0f2f5',
    color: 'var(--c-text)',
    fontSize: 'var(--text-base)',
    lineHeight: '1.6',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  cursor: {
    display: 'inline-block',
    color: 'var(--c-primary)',
    animation: 'blink 1s step-end infinite',
    marginLeft: '1px',
    fontSize: 'var(--text-base)',
  },
};

if (typeof document !== 'undefined') {
  const styleEl = document.createElement('style');
  styleEl.textContent = `@keyframes blink { 50% { opacity: 0; } }`;
  if (!document.querySelector('[data-hivecore-blink]')) {
    styleEl.setAttribute('data-hivecore-blink', '');
    document.head.appendChild(styleEl);
  }
}

export default StreamingMessage;
