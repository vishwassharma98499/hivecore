import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: '⬡' },
  { path: '/chat', label: 'Chat', icon: '💬' },
  { path: '/documents', label: 'Documents', icon: '📄' },
  { path: '/agents', label: 'Agents', icon: '⚙' },
];

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, workspaces, activeWorkspace, setActiveWorkspace, createWorkspace } = useAuth();

  const [showWsForm, setShowWsForm] = useState(false);
  const [wsName, setWsName] = useState('');
  const [wsCreating, setWsCreating] = useState(false);

  const handleCreateWorkspace = async () => {
    if (!wsName.trim() || wsCreating) return;
    setWsCreating(true);
    try {
      await createWorkspace({ name: wsName.trim() });
      setWsName('');
      setShowWsForm(false);
    } catch (err) {
      console.error('Failed to create workspace:', err);
    } finally {
      setWsCreating(false);
    }
  };

  const handleWsKeyDown = (e) => {
    if (e.key === 'Enter') handleCreateWorkspace();
    if (e.key === 'Escape') { setShowWsForm(false); setWsName(''); }
  };

  return (
    <div style={styles.sidebar}>
      <div style={styles.logo} onClick={() => navigate('/dashboard')}>
        <span style={styles.logoIcon}>⬡</span>
        <span style={styles.logoText}>HiveCore</span>
      </div>

      {/* Workspace selector + create */}
      <div style={styles.wsSection}>
        <div style={styles.wsHeader}>
          <label style={styles.wsLabel}>Workspace</label>
          <button
            style={styles.wsAddBtn}
            onClick={() => setShowWsForm(!showWsForm)}
            title="New workspace"
          >
            {showWsForm ? '✕' : '+'}
          </button>
        </div>

        {showWsForm && (
          <div style={styles.wsForm}>
            <input
              type="text"
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              onKeyDown={handleWsKeyDown}
              placeholder="Workspace name..."
              style={styles.wsInput}
              autoFocus
              disabled={wsCreating}
            />
            <button
              style={{
                ...styles.wsCreateBtn,
                opacity: (!wsName.trim() || wsCreating) ? 0.5 : 1,
              }}
              onClick={handleCreateWorkspace}
              disabled={!wsName.trim() || wsCreating}
            >
              {wsCreating ? '...' : 'Add'}
            </button>
          </div>
        )}

        {workspaces.length > 0 && (
          <select
            style={styles.wsSelect}
            value={activeWorkspace?.id || ''}
            onChange={(e) => {
              const ws = workspaces.find(w => w.id === e.target.value);
              if (ws) setActiveWorkspace(ws);
            }}
          >
            {workspaces.map(ws => (
              <option key={ws.id} value={ws.id}>{ws.name}</option>
            ))}
          </select>
        )}
      </div>

      {/* Navigation */}
      <nav style={styles.nav}>
        {NAV_ITEMS.map(item => {
          const isActive = location.pathname === item.path ||
            location.pathname.startsWith(item.path + '/');
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              style={isActive ? styles.navItemActive : styles.navItem}
            >
              <span style={isActive ? styles.navIconActive : styles.navIcon}>
                {item.icon}
              </span>
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* User section */}
      <div style={styles.userSection}>
        <div style={styles.avatar}>
          {user?.name?.charAt(0).toUpperCase() || '?'}
        </div>
        <div style={styles.userInfo}>
          <div style={styles.userName}>{user?.name}</div>
          <div style={styles.userEmail}>{user?.email}</div>
        </div>
        <button onClick={logout} style={styles.logoutBtn} title="Logout">
          ↪
        </button>
      </div>
    </div>
  );
};

const styles = {
  sidebar: {
    width: '240px',
    minWidth: '240px',
    backgroundColor: '#1a1a2e',
    color: 'white',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden',
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '1rem',
    cursor: 'pointer',
    borderBottom: '1px solid rgba(255,255,255,0.07)',
  },
  logoIcon: {
    fontSize: '1.5rem',
    color: '#0078d4',
  },
  logoText: {
    fontSize: '1.125rem',
    fontWeight: '700',
    letterSpacing: '-0.02em',
  },

  /* ── Workspace section ───────────────────────────── */
  wsSection: {
    padding: '0.75rem 0.75rem',
    borderBottom: '1px solid rgba(255,255,255,0.07)',
  },
  wsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.375rem',
  },
  wsLabel: {
    display: 'block',
    fontSize: '0.6875rem',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '600',
    margin: 0,
  },
  wsAddBtn: {
    background: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.12)',
    color: 'rgba(255,255,255,0.7)',
    borderRadius: '4px',
    width: '22px',
    height: '22px',
    fontSize: '0.8rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    transition: 'background 0.12s',
  },
  wsForm: {
    display: 'flex',
    gap: '0.375rem',
    marginBottom: '0.5rem',
  },
  wsInput: {
    flex: 1,
    padding: '0.3rem 0.5rem',
    backgroundColor: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.15)',
    borderRadius: '5px',
    color: 'white',
    fontSize: '0.8rem',
    outline: 'none',
    width: 'auto',
  },
  wsCreateBtn: {
    padding: '0.3rem 0.6rem',
    backgroundColor: '#0078d4',
    border: 'none',
    borderRadius: '5px',
    color: 'white',
    fontSize: '0.75rem',
    fontWeight: '600',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  wsSelect: {
    width: '100%',
    padding: '0.375rem 0.5rem',
    backgroundColor: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: '5px',
    color: 'white',
    fontSize: '0.8125rem',
  },

  /* ── Nav — CLEAR active/inactive distinction ──── */
  nav: {
    flex: 1,
    padding: '0.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 0.75rem',
    border: 'none',
    borderRadius: '6px',
    background: 'transparent',
    color: 'rgba(255,255,255,0.45)',
    fontSize: '0.875rem',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'background 0.15s, color 0.15s',
    fontWeight: '500',
    width: '100%',
  },
  navItemActive: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 0.75rem',
    border: 'none',
    borderRadius: '6px',
    backgroundColor: 'rgba(0,120,212,0.25)',
    color: '#ffffff',
    fontSize: '0.875rem',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'background 0.15s, color 0.15s',
    fontWeight: '600',
    width: '100%',
  },
  navIcon: {
    fontSize: '1rem',
    width: '20px',
    textAlign: 'center',
    flexShrink: 0,
    opacity: 0.5,
  },
  navIconActive: {
    fontSize: '1rem',
    width: '20px',
    textAlign: 'center',
    flexShrink: 0,
    opacity: 1,
  },

  /* ── User section ────────────────────────────────── */
  userSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
    borderTop: '1px solid rgba(255,255,255,0.07)',
  },
  avatar: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    backgroundColor: '#0078d4',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.8125rem',
    fontWeight: '700',
    flexShrink: 0,
  },
  userInfo: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    fontSize: '0.8125rem',
    fontWeight: '600',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  userEmail: {
    fontSize: '0.6875rem',
    color: 'rgba(255,255,255,0.5)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  logoutBtn: {
    background: 'none',
    border: 'none',
    color: 'rgba(255,255,255,0.5)',
    fontSize: '1.1rem',
    cursor: 'pointer',
    padding: '0.25rem',
    flexShrink: 0,
  },
};

export default Sidebar;
