import React from 'react';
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
  const { user, logout, workspaces, activeWorkspace, setActiveWorkspace } = useAuth();

  return (
    <div style={styles.sidebar}>
      <div style={styles.logo} onClick={() => navigate('/dashboard')}>
        <span style={styles.logoIcon}>⬡</span>
        <span style={styles.logoText}>HiveCore</span>
      </div>

      {workspaces.length > 0 && (
        <div style={styles.wsSection}>
          <label style={styles.wsLabel}>Workspace</label>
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
        </div>
      )}

      <nav style={styles.nav}>
        {NAV_ITEMS.map(item => {
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              style={{
                ...styles.navItem,
                ...(isActive ? styles.navItemActive : {}),
              }}
            >
              <span style={styles.navIcon}>{item.icon}</span>
              {item.label}
            </button>
          );
        })}
      </nav>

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
    height: '100vh',
    overflow: 'hidden',
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    padding: '1.2rem 1rem',
    cursor: 'pointer',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
  },
  logoIcon: {
    fontSize: '1.5rem',
    color: '#0078d4',
  },
  logoText: {
    fontSize: '1.15rem',
    fontWeight: '700',
    letterSpacing: '-0.02em',
  },
  wsSection: {
    padding: '0.8rem 1rem',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
  },
  wsLabel: {
    display: 'block',
    fontSize: '0.7rem',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: 'rgba(255,255,255,0.45)',
    marginBottom: '0.35rem',
    fontWeight: '600',
  },
  wsSelect: {
    width: '100%',
    padding: '0.4rem 0.5rem',
    backgroundColor: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: '5px',
    color: 'white',
    fontSize: '0.82rem',
  },
  nav: {
    flex: 1,
    padding: '0.6rem 0.6rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    padding: '0.55rem 0.7rem',
    border: 'none',
    borderRadius: '6px',
    background: 'transparent',
    color: 'rgba(255,255,255,0.7)',
    fontSize: '0.88rem',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'background 0.12s, color 0.12s',
    fontWeight: '500',
  },
  navItemActive: {
    backgroundColor: 'rgba(0,120,212,0.25)',
    color: '#5cb3ff',
  },
  navIcon: {
    fontSize: '1rem',
    width: '20px',
    textAlign: 'center',
  },
  userSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.8rem 1rem',
    borderTop: '1px solid rgba(255,255,255,0.08)',
  },
  avatar: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    backgroundColor: '#0078d4',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.85rem',
    fontWeight: '700',
    flexShrink: 0,
  },
  userInfo: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    fontSize: '0.82rem',
    fontWeight: '600',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  userEmail: {
    fontSize: '0.7rem',
    color: 'rgba(255,255,255,0.45)',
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
    padding: '0.2rem',
    flexShrink: 0,
  },
};

export default Sidebar;
