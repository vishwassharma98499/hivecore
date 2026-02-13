// src/pages/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Navigate } from 'react-router-dom';

const Dashboard = () => {
  const { user, logout, apiRequest, isAuthenticated, loading } = useAuth();
  const [protectedData, setProtectedData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
      fetchProtectedData();
    }
  }, [isAuthenticated]);

  const fetchProtectedData = async () => {
    try {
      const response = await apiRequest('/api/protected');
      if (response.ok) {
        const data = await response.json();
        setProtectedData(data);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return <div style={styles.container}>Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>Dashboard</h1>
        <button onClick={logout} style={styles.logoutButton}>
          Logout
        </button>
      </div>

      <div style={styles.grid}>
        {/* User Info Card */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>User Profile</h2>
          <div style={styles.userInfo}>
            <div style={styles.avatar}>
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <p style={styles.userName}>{user?.name}</p>
              <p style={styles.userEmail}>{user?.email}</p>
              <p style={styles.userId}>ID: {user?.id?.substring(0, 8)}...</p>
              {user?.roles?.length > 0 && (
                <div style={styles.roles}>
                  {user.roles.map((role) => (
                    <span key={role} style={styles.roleBadge}>
                      {role}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Protected Data Card */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Protected Resource</h2>
          {error ? (
            <p style={styles.error}>{error}</p>
          ) : protectedData ? (
            <div>
              <p style={styles.dataLabel}>Message:</p>
              <p style={styles.dataValue}>{protectedData.message}</p>
              <p style={styles.dataLabel}>Data:</p>
              <p style={styles.dataValue}>{protectedData.data}</p>
            </div>
          ) : (
            <p style={styles.loading}>Loading...</p>
          )}
        </div>

        {/* Actions Card */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Quick Actions</h2>
          <div style={styles.actions}>
            <button style={styles.actionButton} onClick={fetchProtectedData}>
              Refresh Data
            </button>
            <button 
              style={{...styles.actionButton, ...styles.secondaryButton}}
              onClick={() => alert('Feature coming soon!')}
            >
              View Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#f5f5f5',
    padding: '2rem',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '2rem',
    backgroundColor: 'white',
    padding: '1.5rem',
    borderRadius: '8px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  title: {
    margin: 0,
    fontSize: '2rem',
    color: '#333',
  },
  logoutButton: {
    padding: '0.75rem 1.5rem',
    backgroundColor: '#e74c3c',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: '600',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '1.5rem',
  },
  card: {
    backgroundColor: 'white',
    padding: '1.5rem',
    borderRadius: '8px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  cardTitle: {
    fontSize: '1.25rem',
    fontWeight: '600',
    marginBottom: '1rem',
    color: '#333',
  },
  userInfo: {
    display: 'flex',
    gap: '1rem',
    alignItems: 'flex-start',
  },
  avatar: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    backgroundColor: '#3498db',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.5rem',
    fontWeight: 'bold',
  },
  userName: {
    margin: '0 0 0.25rem 0',
    fontSize: '1.1rem',
    fontWeight: '600',
    color: '#333',
  },
  userEmail: {
    margin: '0 0 0.25rem 0',
    color: '#666',
  },
  userId: {
    margin: '0 0 0.5rem 0',
    fontSize: '0.875rem',
    color: '#999',
  },
  roles: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap',
    marginTop: '0.5rem',
  },
  roleBadge: {
    padding: '0.25rem 0.75rem',
    backgroundColor: '#e8f4f8',
    color: '#0078d4',
    borderRadius: '12px',
    fontSize: '0.875rem',
    fontWeight: '500',
  },
  dataLabel: {
    fontWeight: '600',
    color: '#555',
    marginBottom: '0.25rem',
  },
  dataValue: {
    color: '#333',
    marginBottom: '1rem',
  },
  error: {
    color: '#e74c3c',
  },
  loading: {
    color: '#666',
  },
  actions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  actionButton: {
    padding: '0.75rem',
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: '#95a5a6',
  },
};

export default Dashboard;
