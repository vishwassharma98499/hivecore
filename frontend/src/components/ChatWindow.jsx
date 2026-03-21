import React, { useState, useRef, useEffect } from 'react';
import StreamingMessage from './StreamingMessage';
import SourceCitations from './SourceCitations';

const ChatWindow = ({ messages, sources, isStreaming, streamingText, onSend, placeholder }) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;
    onSend(input.trim());
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.messages}>
        {messages.length === 0 && !isStreaming && (
          <div style={styles.empty}>
            <div style={styles.emptyIcon}>💬</div>
            <div style={styles.emptyText}>Start a conversation</div>
            <div style={styles.emptyHint}>Ask a question about your documents</div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} style={styles.msgRow}>
            <div
              style={{
                ...styles.bubble,
                ...(msg.role === 'user' ? styles.userBubble : styles.assistantBubble),
              }}
            >
              <div>{msg.content}</div>
            </div>
            {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
              <SourceCitations sources={msg.sources} />
            )}
          </div>
        ))}

        {isStreaming && (
          <div style={styles.msgRow}>
            <StreamingMessage text={streamingText} />
            {sources.length > 0 && <SourceCitations sources={sources} />}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} style={styles.inputArea}>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || 'Type your message...'}
          style={styles.input}
          disabled={isStreaming}
        />
        <button
          type="submit"
          disabled={!input.trim() || isStreaming}
          style={{
            ...styles.sendBtn,
            ...(!input.trim() || isStreaming ? styles.sendBtnDisabled : {}),
          }}
        >
          {isStreaming ? '...' : '→'}
        </button>
      </form>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: 0,
  },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: 'var(--sp-4)',
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--sp-2)',
  },
  empty: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--c-text-muted)',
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
  },
  emptyHint: {
    fontSize: 'var(--text-sm)',
    marginTop: 'var(--sp-1)',
  },
  msgRow: {
    marginBottom: 'var(--sp-1)',
  },
  bubble: {
    maxWidth: '80%',
    padding: '0.625rem 1rem',
    borderRadius: 'var(--radius-xl)',
    fontSize: 'var(--text-base)',
    lineHeight: '1.6',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  userBubble: {
    marginLeft: 'auto',
    backgroundColor: 'var(--c-primary)',
    color: 'white',
    borderRadius: '12px 12px 2px 12px',
  },
  assistantBubble: {
    backgroundColor: '#f0f2f5',
    color: 'var(--c-text)',
    borderRadius: '12px 12px 12px 2px',
  },
  inputArea: {
    display: 'flex',
    gap: 'var(--sp-2)',
    padding: '0.75rem 1rem',
    borderTop: '1px solid var(--c-border)',
    backgroundColor: 'var(--c-surface)',
  },
  input: {
    flex: 1,
    padding: '0.5rem 0.75rem',
    border: '1px solid var(--c-input-border)',
    borderRadius: 'var(--radius-md)',
    fontSize: 'var(--text-base)',
    outline: 'none',
    transition: 'border-color 0.15s, box-shadow 0.15s',
  },
  sendBtn: {
    padding: '0.5rem 1rem',
    backgroundColor: 'var(--c-primary)',
    color: 'white',
    border: 'none',
    borderRadius: 'var(--radius-md)',
    fontSize: '1rem',
    fontWeight: '700',
    cursor: 'pointer',
    minWidth: '44px',
    transition: 'background-color 0.15s',
  },
  sendBtnDisabled: {
    opacity: 0.4,
    cursor: 'not-allowed',
  },
};

export default ChatWindow;
