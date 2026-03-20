import React, { createContext, useContext, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { isDemoMode, demoService } from '../services/demoService';
import api from '../services/api';

const ChatContext = createContext(null);

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat must be used within ChatProvider');
  return context;
};

export const ChatProvider = ({ children }) => {
  const { activeWorkspace } = useAuth();
  const [messages, setMessages] = useState([]);
  const [sources, setSources] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');

  const loadHistory = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const data = isDemoMode
        ? await demoService.getChatHistory()
        : await api.getChatHistory(activeWorkspace.id);
      setMessages(data.messages || []);
    } catch {}
  }, [activeWorkspace]);

  const sendMessage = useCallback(async (text) => {
    if (!activeWorkspace || !text.trim()) return;

    const userMsg = {
      id: 'msg-' + Date.now(),
      workspace_id: activeWorkspace.id,
      role: 'user',
      content: text,
      sources: [],
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);
    setIsStreaming(true);
    setStreamingText('');
    setSources([]);

    if (isDemoMode) {
      const cancel = demoService.chatStream(
        text,
        (token) => setStreamingText(prev => prev + token),
        (src) => setSources(src),
        (fullText) => {
          setMessages(prev => [
            ...prev,
            {
              id: 'msg-' + Date.now(),
              workspace_id: activeWorkspace.id,
              role: 'assistant',
              content: fullText,
              sources: [],
              created_at: new Date().toISOString(),
            },
          ]);
          setStreamingText('');
          setIsStreaming(false);
        },
      );
      return cancel;
    }

    const cancel = api.chatStream(
      text,
      activeWorkspace.id,
      (token) => setStreamingText(prev => prev + token),
      (src) => setSources(src),
      (fullText) => {
        setMessages(prev => [
          ...prev,
          {
            id: 'msg-' + Date.now(),
            workspace_id: activeWorkspace.id,
            role: 'assistant',
            content: fullText,
            sources: [],
            created_at: new Date().toISOString(),
          },
        ]);
        setStreamingText('');
        setIsStreaming(false);
      },
      (err) => {
        setStreamingText('');
        setIsStreaming(false);
        setMessages(prev => [
          ...prev,
          {
            id: 'msg-err-' + Date.now(),
            workspace_id: activeWorkspace.id,
            role: 'assistant',
            content: `Error: ${err}. Please try again.`,
            sources: [],
            created_at: new Date().toISOString(),
          },
        ]);
      },
    );
    return cancel;
  }, [activeWorkspace]);

  const clearChat = useCallback(() => {
    setMessages([]);
    setSources([]);
    setStreamingText('');
  }, []);

  const value = {
    messages,
    sources,
    isStreaming,
    streamingText,
    sendMessage,
    loadHistory,
    clearChat,
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};
