import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Navigate } from 'react-router-dom';

const Login = () => {
  const { login, isAuthenticated, loading, isDemoMode } = useAuth();

  if (loading) {
    return (
      <div style={styles.container}>
        <div className="spinner" style={{ margin: '0 auto' }} />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.logoRow}>
          <span style={styles.logoIcon}>⬡</span>
          <span style={styles.logoText}>HiveCore</span>
        </div>
        <h1 style={styles.title}>Welcome</h1>
        <p style={styles.subtitle}>
          Multi-tenant AI agent platform with RAG
        </p>

        <button onClick={login} style={styles.loginButton}>
          {isDemoMode ? (
            <>
              <span style={styles.demoIcon}>▶</span>
              Enter Demo Mode
            </>
          ) : (
            <>
              <svg style={styles.msIcon} viewBox="0 0 21 21" xmlns="http://www.w3.org/2000/svg">
                <rect x="1" y="1" width="9" height="9" fill="#f25022" />
                <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
                <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
                <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
              </svg>
              Sign in with Microsoft
            </>
          )}
        </button>

        {isDemoMode && (
          <p style={styles.demoNote}>
            Demo mode — running without backend. Deploy with Docker for full features.
          </p>
        )}

        {!isDemoMode && (
          <p style={styles.info}>
            You will be redirected to Microsoft Azure AD to authenticate securely.
          </p>
        )}
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    backgroundColor: 'var(--c-bg)',
    padding: '1rem',
  },
  card: {
    backgroundColor: 'var(--c-surface)',
    padding: '2.5rem',
    borderRadius: 'var(--radius-xl)',
    boxShadow: 'var(--shadow-lg)',
    maxWidth: '400px',
    width: '100%',
    textAlign: 'center',
  },
  logoRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    marginBottom: '1.5rem',
  },
  logoIcon: {
    fontSize: '2rem',
    color: 'var(--c-primary)',
  },
  logoText: {
    fontSize: '1.375rem',
    fontWeight: '800',
    color: 'var(--c-text)',
    letterSpacing: '-0.02em',
  },
  title: {
    fontSize: 'var(--text-2xl)',
    fontWeight: '700',
    marginBottom: '0.25rem',
    color: 'var(--c-text)',
  },
  subtitle: {
    color: 'var(--c-text-secondary)',
    marginBottom: '2rem',
    fontSize: 'var(--text-md)',
  },
  loginButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.75rem',
    width: '100%',
    padding: '0.75rem',
    backgroundColor: 'var(--c-primary)',
    color: 'white',
    border: 'none',
    borderRadius: 'var(--radius-md)',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.15s',
  },
  msIcon: {
    width: '20px',
    height: '20px',
  },
  demoIcon: {
    fontSize: '0.875rem',
  },
  info: {
    marginTop: '1.25rem',
    fontSize: 'var(--text-sm)',
    color: 'var(--c-text-muted)',
    lineHeight: '1.5',
  },
  demoNote: {
    marginTop: '1rem',
    fontSize: 'var(--text-xs)',
    color: 'var(--c-warning-text)',
    backgroundColor: 'var(--c-warning-bg)',
    padding: '0.5rem 0.75rem',
    borderRadius: 'var(--radius-sm)',
    lineHeight: '1.4',
  },
};

export default Login;
