import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const AuthCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { handleCallback } = useAuth();
  const [error, setError] = useState(null);

  useEffect(() => {
    const processCallback = async () => {
      const code = searchParams.get('code');
      const errorParam = searchParams.get('error');
      const errorDescription = searchParams.get('error_description');

      if (errorParam) {
        setError(errorDescription || errorParam);
        return;
      }

      if (!code) {
        setError('No authorization code received');
        return;
      }

      try {
        await handleCallback(code);
        navigate('/dashboard');
      } catch (err) {
        setError(err.message || 'Authentication failed');
      }
    };

    processCallback();
  }, [searchParams, handleCallback, navigate]);

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <h2 style={styles.errorTitle}>Authentication Error</h2>
          <p style={styles.errorMessage}>{error}</p>
          <button onClick={() => navigate('/login')} className="btn btn-primary">
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div className="spinner" style={{ margin: '0 auto 1rem' }} />
        <p style={styles.loadingText}>Completing authentication...</p>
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
    padding: 'var(--sp-4)',
  },
  card: {
    backgroundColor: 'var(--c-surface)',
    padding: 'var(--sp-8)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: 'var(--shadow-md)',
    textAlign: 'center',
    maxWidth: '400px',
    width: '100%',
  },
  loadingText: {
    color: 'var(--c-text-secondary)',
  },
  errorTitle: {
    color: 'var(--c-danger)',
    marginBottom: 'var(--sp-3)',
    fontSize: 'var(--text-xl)',
  },
  errorMessage: {
    color: 'var(--c-text-secondary)',
    marginBottom: 'var(--sp-6)',
    lineHeight: '1.6',
  },
};

export default AuthCallback;
