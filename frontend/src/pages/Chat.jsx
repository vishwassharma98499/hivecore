import React, { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useChat } from '../contexts/ChatContext';
import ChatWindow from '../components/ChatWindow';

const Chat = () => {
  const { isAuthenticated, loading, activeWorkspace } = useAuth();
  const { messages, sources, isStreaming, streamingText, sendMessage, loadHistory, clearChat } = useChat();

  useEffect(() => {
    if (isAuthenticated && activeWorkspace) {
      loadHistory();
    }
  }, [isAuthenticated, activeWorkspace]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <div style={styles.loading}><div className="spinner" /></div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Chat</h1>
          {activeWorkspace && (
            <span style={styles.wsName}>{activeWorkspace.name}</span>
          )}
        </div>
        <button onClick={clearChat} className="btn btn-secondary btn-sm">
          Clear Chat
        </button>
      </div>

      <div style={styles.chatContainer} className="card">
        <ChatWindow
          messages={messages}
          sources={sources}
          isStreaming={isStreaming}
          streamingText={streamingText}
          onSend={sendMessage}
          placeholder="Ask a question about your documents..."
        />
      </div>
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
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: 'calc(100vh - 3rem)',
    maxHeight: 'calc(100vh - 3rem)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 'var(--sp-4)',
    flexShrink: 0,
  },
  title: {
    fontSize: 'var(--text-2xl)',
    fontWeight: '700',
    color: 'var(--c-text)',
    margin: 0,
    letterSpacing: '-0.02em',
  },
  wsName: {
    fontSize: 'var(--text-sm)',
    color: 'var(--c-primary)',
    fontWeight: '600',
  },
  chatContainer: {
    flex: 1,
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    padding: 0,
    overflow: 'hidden',
  },
};

export default Chat;
