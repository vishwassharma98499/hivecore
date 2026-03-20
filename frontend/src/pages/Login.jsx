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
    backgroundColor: '#f5f6f8',
  },
  card: {
    backgroundColor: 'white',
    padding: '2.5rem',
    borderRadius: '12px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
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
    color: '#0078d4',
  },
  logoText: {
    fontSize: '1.4rem',
    fontWeight: '800',
    color: '#1a1a2e',
    letterSpacing: '-0.02em',
  },
  title: {
    fontSize: '1.6rem',
    fontWeight: '700',
    marginBottom: '0.4rem',
    color: '#1a1a2e',
  },
  subtitle: {
    color: '#666',
    marginBottom: '2rem',
    fontSize: '0.92rem',
  },
  loginButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.75rem',
    width: '100%',
    padding: '0.85rem',
    backgroundColor: '#0078d4',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  msIcon: {
    width: '20px',
    height: '20px',
  },
  demoIcon: {
    fontSize: '0.9rem',
  },
  info: {
    marginTop: '1.2rem',
    fontSize: '0.82rem',
    color: '#999',
    lineHeight: '1.5',
  },
  demoNote: {
    marginTop: '1rem',
    fontSize: '0.8rem',
    color: '#b8860b',
    backgroundColor: '#fff8e1',
    padding: '0.5rem 0.8rem',
    borderRadius: '6px',
    lineHeight: '1.4',
  },
};

export default Login;
