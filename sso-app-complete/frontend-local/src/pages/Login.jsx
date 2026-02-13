// src/pages/Login.jsx - Local Development Version
import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const { login, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showTestUsers, setShowTestUsers] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const quickLogin = async (testEmail, testPassword) => {
    setEmail(testEmail);
    setPassword(testPassword);
    setError('');
    setIsLoading(true);

    try {
      await login(testEmail, testPassword);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (loading) {
    return <div style={styles.container}>Loading...</div>;
  }

  if (isAuthenticated) {
    navigate('/dashboard');
    return null;
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.badge}>LOCAL DEV MODE</div>
        
        <h1 style={styles.title}>Welcome Back</h1>
        <p style={styles.subtitle}>Sign in to your account</p>

        {error && (
          <div style={styles.errorAlert}>
            <span style={styles.errorIcon}>⚠️</span>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              style={styles.input}
              required
              disabled={isLoading}
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={styles.input}
              required
              disabled={isLoading}
            />
          </div>

          <button 
            type="submit" 
            style={{
              ...styles.loginButton,
              ...(isLoading ? styles.buttonDisabled : {})
            }}
            disabled={isLoading}
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={styles.divider}>
          <span style={styles.dividerText}>Test Credentials</span>
        </div>

        <button
          onClick={() => setShowTestUsers(!showTestUsers)}
          style={styles.toggleButton}
        >
          {showTestUsers ? '🔼 Hide' : '🔽 Show'} Test Users
        </button>

        {showTestUsers && (
          <div style={styles.testUsers}>
            <div style={styles.testUser}>
              <div style={styles.testUserInfo}>
                <div style={styles.testUserTitle}>
                  👤 Demo User
                </div>
                <div style={styles.testUserCreds}>
                  demo@example.com / password123
                </div>
              </div>
              <button
                onClick={() => quickLogin('demo@example.com', 'password123')}
                style={styles.quickLoginButton}
                disabled={isLoading}
              >
                Quick Login
              </button>
            </div>

            <div style={styles.testUser}>
              <div style={styles.testUserInfo}>
                <div style={styles.testUserTitle}>
                  👑 Admin User
                </div>
                <div style={styles.testUserCreds}>
                  admin@example.com / admin123
                </div>
              </div>
              <button
                onClick={() => quickLogin('admin@example.com', 'admin123')}
                style={styles.quickLoginButton}
                disabled={isLoading}
              >
                Quick Login
              </button>
            </div>
          </div>
        )}

        <p style={styles.info}>
          This is a local development version with mock authentication.
          No Azure AD required.
        </p>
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
    backgroundColor: '#f5f5f5',
    padding: '1rem',
  },
  card: {
    backgroundColor: 'white',
    padding: '2.5rem',
    borderRadius: '12px',
    boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
    maxWidth: '420px',
    width: '100%',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: '1rem',
    right: '1rem',
    backgroundColor: '#ff9800',
    color: 'white',
    padding: '0.25rem 0.75rem',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: 'bold',
  },
  title: {
    fontSize: '2rem',
    fontWeight: 'bold',
    marginBottom: '0.5rem',
    color: '#333',
  },
  subtitle: {
    color: '#666',
    marginBottom: '2rem',
  },
  form: {
    marginBottom: '1.5rem',
  },
  formGroup: {
    marginBottom: '1.25rem',
  },
  label: {
    display: 'block',
    marginBottom: '0.5rem',
    color: '#555',
    fontWeight: '500',
    fontSize: '0.9rem',
  },
  input: {
    width: '100%',
    padding: '0.75rem',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '1rem',
    boxSizing: 'border-box',
    transition: 'border-color 0.2s',
  },
  loginButton: {
    width: '100%',
    padding: '0.875rem',
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  buttonDisabled: {
    backgroundColor: '#95a5a6',
    cursor: 'not-allowed',
  },
  errorAlert: {
    backgroundColor: '#fee',
    border: '1px solid #fcc',
    color: '#c33',
    padding: '0.75rem',
    borderRadius: '6px',
    marginBottom: '1.5rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  errorIcon: {
    fontSize: '1.25rem',
  },
  divider: {
    position: 'relative',
    textAlign: 'center',
    margin: '1.5rem 0',
  },
  dividerText: {
    backgroundColor: 'white',
    padding: '0 1rem',
    color: '#999',
    fontSize: '0.875rem',
    position: 'relative',
    zIndex: 1,
  },
  toggleButton: {
    width: '100%',
    padding: '0.625rem',
    backgroundColor: '#f8f9fa',
    border: '1px solid #ddd',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '0.9rem',
    marginBottom: '0.75rem',
  },
  testUsers: {
    marginBottom: '1.5rem',
  },
  testUser: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.875rem',
    backgroundColor: '#f8f9fa',
    borderRadius: '6px',
    marginBottom: '0.5rem',
  },
  testUserInfo: {
    flex: 1,
  },
  testUserTitle: {
    fontWeight: '600',
    color: '#333',
    marginBottom: '0.25rem',
  },
  testUserCreds: {
    fontSize: '0.8rem',
    color: '#666',
    fontFamily: 'monospace',
  },
  quickLoginButton: {
    padding: '0.5rem 1rem',
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '0.85rem',
    fontWeight: '600',
    whiteSpace: 'nowrap',
  },
  info: {
    fontSize: '0.8rem',
    color: '#999',
    textAlign: 'center',
    lineHeight: '1.5',
    margin: 0,
  },
};

export default Login;
