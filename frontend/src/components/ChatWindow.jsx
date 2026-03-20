import React, { useState, useRef, useEffect } from 'react';
import StreamingMessage from './StreamingMessage';
import SourceCitations from './SourceCitations';

/**
 * Reusable chat UI with message list, streaming display, and input box.
 */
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
              <div style={styles.msgContent}>{msg.content}</div>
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
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  empty: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#999',
  },
  emptyIcon: {
    fontSize: '2.5rem',
    marginBottom: '0.5rem',
    opacity: 0.5,
  },
  emptyText: {
    fontSize: '1.1rem',
    fontWeight: '600',
    color: '#666',
  },
  emptyHint: {
    fontSize: '0.85rem',
    marginTop: '0.3rem',
  },
  msgRow: {
    marginBottom: '0.25rem',
  },
  bubble: {
    maxWidth: '80%',
    padding: '0.7rem 1rem',
    borderRadius: '12px',
    fontSize: '0.9rem',
    lineHeight: '1.55',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  userBubble: {
    marginLeft: 'auto',
    backgroundColor: '#0078d4',
    color: 'white',
    borderRadius: '12px 12px 2px 12px',
  },
  assistantBubble: {
    backgroundColor: '#f0f2f5',
    color: '#1a1a2e',
    borderRadius: '12px 12px 12px 2px',
  },
  msgContent: {},
  inputArea: {
    display: 'flex',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
    borderTop: '1px solid #e8e8e8',
    backgroundColor: 'white',
  },
  input: {
    flex: 1,
    padding: '0.6rem 0.8rem',
    border: '1px solid #d0d0d0',
    borderRadius: '8px',
    fontSize: '0.9rem',
    outline: 'none',
  },
  sendBtn: {
    padding: '0.6rem 1rem',
    backgroundColor: '#0078d4',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '1rem',
    fontWeight: '700',
    cursor: 'pointer',
    minWidth: '44px',
  },
  sendBtnDisabled: {
    opacity: 0.4,
    cursor: 'not-allowed',
  },
};

export default ChatWindow;
