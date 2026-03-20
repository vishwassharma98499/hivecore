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
    { label: 'Documents', value: stats.documents, icon: '📄', path: '/documents', color: '#0078d4' },
    { label: 'Agents', value: stats.agents, icon: '⚙', path: '/agents', color: '#107c41' },
    { label: 'Messages', value: stats.messages, icon: '💬', path: '/chat', color: '#8764b8' },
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
    marginBottom: '1.5rem',
  },
  welcomeContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.2rem',
  },
  avatar: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    backgroundColor: '#0078d4',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.4rem',
    fontWeight: '700',
    flexShrink: 0,
  },
  greeting: {
    margin: '0 0 0.15rem',
    fontSize: '1.2rem',
    fontWeight: '700',
    color: '#1a1a2e',
  },
  email: {
    margin: 0,
    color: '#666',
    fontSize: '0.88rem',
  },
  wsInfo: {
    margin: '0.2rem 0 0',
    color: '#0078d4',
    fontSize: '0.82rem',
    fontWeight: '600',
  },
  roles: {
    display: 'flex',
    gap: '0.4rem',
    marginTop: '0.4rem',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  statCard: {
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'box-shadow 0.15s',
    padding: '1.5rem',
  },
  statIcon: {
    fontSize: '1.8rem',
    marginBottom: '0.4rem',
  },
  statValue: {
    fontSize: '2rem',
    fontWeight: '800',
  },
  statLabel: {
    fontSize: '0.85rem',
    color: '#666',
    fontWeight: '600',
    marginTop: '0.2rem',
  },
  quickActions: {},
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: '0.75rem',
  },
  actionGrid: {
    display: 'flex',
    gap: '0.75rem',
    flexWrap: 'wrap',
  },
};

export default Dashboard;
