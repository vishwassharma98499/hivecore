// src/pages/Login.jsx
import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Navigate } from 'react-router-dom';

const Login = () => {
  const { login, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div style={styles.container}>Loading...</div>;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>Welcome</h1>
        <p style={styles.subtitle}>Sign in to access your account</p>
        
        <button 
          onClick={login}
          style={styles.loginButton}
        >
          <svg 
            style={styles.icon}
            viewBox="0 0 24 24" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
          >
            <path 
              d="M12 2L2 7V13C2 18.55 6.84 23.74 12 25C17.16 23.74 22 18.55 22 13V7L12 2Z" 
              fill="currentColor"
            />
          </svg>
          Sign in with Microsoft
        </button>
        
        <p style={styles.info}>
          You will be redirected to Microsoft Azure AD to authenticate securely.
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
  },
  card: {
    backgroundColor: 'white',
    padding: '3rem',
    borderRadius: '12px',
    boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
    maxWidth: '400px',
    width: '100%',
    textAlign: 'center',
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
  loginButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.75rem',
    width: '100%',
    padding: '1rem',
    backgroundColor: '#0078d4',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  icon: {
    width: '24px',
    height: '24px',
  },
  info: {
    marginTop: '1.5rem',
    fontSize: '0.875rem',
    color: '#666',
    lineHeight: '1.5',
  },
};

export default Login;
