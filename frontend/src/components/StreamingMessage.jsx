import React from 'react';

/**
 * Renders streaming text with a blinking cursor indicator.
 */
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
    marginBottom: '0.75rem',
  },
  bubble: {
    maxWidth: '80%',
    padding: '0.7rem 1rem',
    borderRadius: '12px 12px 12px 2px',
    backgroundColor: '#f0f2f5',
    color: '#1a1a2e',
    fontSize: '0.9rem',
    lineHeight: '1.55',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  cursor: {
    display: 'inline-block',
    color: '#0078d4',
    animation: 'blink 1s step-end infinite',
    marginLeft: '1px',
    fontSize: '0.9rem',
  },
};

// Inject blink animation
if (typeof document !== 'undefined') {
  const styleEl = document.createElement('style');
  styleEl.textContent = `@keyframes blink { 50% { opacity: 0; } }`;
  if (!document.querySelector('[data-hivecore-blink]')) {
    styleEl.setAttribute('data-hivecore-blink', '');
    document.head.appendChild(styleEl);
  }
}

export default StreamingMessage;
