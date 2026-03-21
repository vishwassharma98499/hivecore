import React, { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { isDemoMode, demoService } from '../services/demoService';
import api from '../services/api';

const Dashboard = () => {
  const { user, isAuthenticated, loading, activeWorkspace } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ documents: 0, agents: 0, messages: 0 });

  useEffect(() => {
    if (!isAuthenticated || !activeWorkspace) return;
    const load = async () => {
      try {
        const [docs, agents, history] = await Promise.all([
          isDemoMode ? demoService.listDocuments() : api.listDocuments(activeWorkspace.id),
          isDemoMode ? demoService.listAgents() : api.listAgents(activeWorkspace.id),
          isDemoMode ? demoService.getChatHistory() : api.getChatHistory(activeWorkspace.id),
        ]);
        setStats({
          documents: docs.total || docs.documents?.length || 0,
          agents: Array.isArray(agents) ? agents.length : 0,
          messages: history.messages?.length || 0,
        });
      } catch {}
    };
    load();
  }, [isAuthenticated, activeWorkspace]);

  if (loading) return <div style={styles.loading}><div className="spinner" /></div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const cards = [
    { label: 'Documents', value: stats.documents, icon: '📄', path: '/documents', color: 'var(--c-primary)' },
    { label: 'Agents', value: stats.agents, icon: '⚙', path: '/agents', color: 'var(--c-success)' },
    { label: 'Messages', value: stats.messages, icon: '💬', path: '/chat', color: 'var(--c-purple)' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
      </div>

      <div style={styles.welcome} className="card">
        <div style={styles.welcomeContent}>
          <div style={styles.avatar}>
            {user?.name?.charAt(0).toUpperCase() || '?'}
          </div>
          <div>
            <h2 style={styles.greeting}>Welcome back, {user?.name?.split(' ')[0]}</h2>
            <p style={styles.email}>{user?.email}</p>
            {activeWorkspace && (
              <p style={styles.wsInfo}>Workspace: {activeWorkspace.name}</p>
            )}
            {user?.roles?.length > 0 && (
              <div style={styles.roles}>
                {user.roles.map(role => (
                  <span key={role} className="badge badge-blue">{role}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={styles.statsGrid}>
        {cards.map(card => (
          <div
            key={card.label}
            className="card"
            style={styles.statCard}
            onClick={() => navigate(card.path)}
          >
            <div style={styles.statIcon}>{card.icon}</div>
            <div style={{ ...styles.statValue, color: card.color }}>{card.value}</div>
            <div style={styles.statLabel}>{card.label}</div>
          </div>
        ))}
      </div>

      <div style={styles.quickActions}>
        <h3 style={styles.sectionTitle}>Quick Actions</h3>
        <div style={styles.actionGrid}>
          <button className="btn btn-primary" onClick={() => navigate('/chat')}>
            Start Chat
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/documents')}>
            Upload Document
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/agents')}>
            Create Agent
          </button>
        </div>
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
  welcome: {
    marginBottom: 'var(--sp-6)',
  },
  welcomeContent: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--sp-5)',
  },
  avatar: {
    width: '52px',
    height: '52px',
    borderRadius: '50%',
    backgroundColor: 'var(--c-primary)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.25rem',
    fontWeight: '700',
    flexShrink: 0,
  },
  greeting: {
    margin: '0 0 0.125rem',
    fontSize: 'var(--text-xl)',
    fontWeight: '700',
    color: 'var(--c-text)',
  },
  email: {
    margin: 0,
    color: 'var(--c-text-secondary)',
    fontSize: 'var(--text-base)',
  },
  wsInfo: {
    margin: '0.25rem 0 0',
    color: 'var(--c-primary)',
    fontSize: 'var(--text-sm)',
    fontWeight: '600',
  },
  roles: {
    display: 'flex',
    gap: 'var(--sp-2)',
    marginTop: 'var(--sp-2)',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
    gap: 'var(--sp-4)',
    marginBottom: 'var(--sp-6)',
  },
  statCard: {
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'box-shadow 0.15s, transform 0.15s',
    padding: 'var(--sp-6)',
  },
  statIcon: {
    fontSize: '1.75rem',
    marginBottom: 'var(--sp-2)',
  },
  statValue: {
    fontSize: 'var(--text-3xl)',
    fontWeight: '800',
    lineHeight: 1.2,
  },
  statLabel: {
    fontSize: 'var(--text-sm)',
    color: 'var(--c-text-secondary)',
    fontWeight: '600',
    marginTop: 'var(--sp-1)',
  },
  quickActions: {
    marginTop: 'var(--sp-2)',
  },
  sectionTitle: {
    fontSize: 'var(--text-lg)',
    fontWeight: '700',
    color: 'var(--c-text)',
    marginBottom: 'var(--sp-3)',
  },
  actionGrid: {
    display: 'flex',
    gap: 'var(--sp-3)',
    flexWrap: 'wrap',
  },
};

export default Dashboard;
