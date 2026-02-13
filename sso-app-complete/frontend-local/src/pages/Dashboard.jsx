// src/pages/Dashboard.jsx - Enhanced Version
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Navigate } from 'react-router-dom';

const Dashboard = () => {
  const { user, logout, apiRequest, isAuthenticated, loading } = useAuth();
  const [protectedData, setProtectedData] = useState(null);
  const [adminData, setAdminData] = useState(null);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('profile');

  useEffect(() => {
    if (isAuthenticated) {
      fetchProtectedData();
      if (user?.roles?.includes('admin')) {
        fetchAdminData();
        fetchUsers();
      }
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

  const fetchAdminData = async () => {
    try {
      const response = await apiRequest('/api/admin');
      if (response.ok) {
        const data = await response.json();
        setAdminData(data);
      }
    } catch (err) {
      console.log('Admin access not available');
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await apiRequest('/api/users');
      if (response.ok) {
        const data = await response.json();
        setUsers(data.users);
      }
    } catch (err) {
      console.log('Cannot fetch users');
    }
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p>Loading...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const isAdmin = user?.roles?.includes('admin');

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerContent}>
          <div>
            <h1 style={styles.title}>Dashboard</h1>
            <p style={styles.subtitle}>Welcome back, {user?.name}!</p>
          </div>
          <button onClick={logout} style={styles.logoutButton}>
            🚪 Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={styles.tabs}>
        <button
          onClick={() => setActiveTab('profile')}
          style={{
            ...styles.tab,
            ...(activeTab === 'profile' ? styles.activeTab : {})
          }}
        >
          👤 Profile
        </button>
        <button
          onClick={() => setActiveTab('data')}
          style={{
            ...styles.tab,
            ...(activeTab === 'data' ? styles.activeTab : {})
          }}
        >
          📊 Data
        </button>
        {isAdmin && (
          <button
            onClick={() => setActiveTab('admin')}
            style={{
              ...styles.tab,
              ...(activeTab === 'admin' ? styles.activeTab : {})
            }}
          >
            👑 Admin
          </button>
        )}
      </div>

      {/* Content */}
      <div style={styles.content}>
        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div style={styles.grid}>
            <div style={styles.card}>
              <h2 style={styles.cardTitle}>User Profile</h2>
              <div style={styles.userInfo}>
                <div style={styles.avatar}>
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <div style={styles.userDetails}>
                  <div style={styles.infoRow}>
                    <span style={styles.label}>Name:</span>
                    <span style={styles.value}>{user?.name}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.label}>Email:</span>
                    <span style={styles.value}>{user?.email}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.label}>User ID:</span>
                    <span style={styles.value}>{user?.id}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.label}>Roles:</span>
                    <div style={styles.roles}>
                      {user?.roles?.map((role) => (
                        <span key={role} style={styles.roleBadge}>
                          {role}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div style={styles.card}>
              <h2 style={styles.cardTitle}>Account Statistics</h2>
              <div style={styles.stats}>
                <div style={styles.statItem}>
                  <div style={styles.statValue}>1</div>
                  <div style={styles.statLabel}>Active Sessions</div>
                </div>
                <div style={styles.statItem}>
                  <div style={styles.statValue}>{user?.roles?.length || 0}</div>
                  <div style={styles.statLabel}>Roles Assigned</div>
                </div>
                <div style={styles.statItem}>
                  <div style={styles.statValue}>100%</div>
                  <div style={styles.statLabel}>Profile Complete</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Data Tab */}
        {activeTab === 'data' && (
          <div style={styles.grid}>
            <div style={styles.card}>
              <h2 style={styles.cardTitle}>Protected Resource</h2>
              {error ? (
                <p style={styles.error}>{error}</p>
              ) : protectedData ? (
                <div>
                  <div style={styles.dataItem}>
                    <span style={styles.dataLabel}>Message:</span>
                    <span style={styles.dataValue}>{protectedData.message}</span>
                  </div>
                  <div style={styles.dataItem}>
                    <span style={styles.dataLabel}>Data:</span>
                    <span style={styles.dataValue}>{protectedData.data}</span>
                  </div>
                  <div style={styles.dataItem}>
                    <span style={styles.dataLabel}>Timestamp:</span>
                    <span style={styles.dataValue}>
                      {new Date(protectedData.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div style={styles.dataItem}>
                    <span style={styles.dataLabel}>User:</span>
                    <pre style={styles.codeBlock}>
                      {JSON.stringify(protectedData.user, null, 2)}
                    </pre>
                  </div>
                </div>
              ) : (
                <p style={styles.loading}>Loading...</p>
              )}
              <button 
                style={styles.actionButton} 
                onClick={fetchProtectedData}
              >
                🔄 Refresh Data
              </button>
            </div>

            <div style={styles.card}>
              <h2 style={styles.cardTitle}>API Examples</h2>
              <div style={styles.apiExamples}>
                <div style={styles.apiExample}>
                  <div style={styles.apiMethod}>GET</div>
                  <div style={styles.apiPath}>/api/protected</div>
                  <div style={styles.apiStatus}>✅ Accessible</div>
                </div>
                {isAdmin && (
                  <>
                    <div style={styles.apiExample}>
                      <div style={styles.apiMethod}>GET</div>
                      <div style={styles.apiPath}>/api/admin</div>
                      <div style={styles.apiStatus}>✅ Accessible</div>
                    </div>
                    <div style={styles.apiExample}>
                      <div style={styles.apiMethod}>GET</div>
                      <div style={styles.apiPath}>/api/users</div>
                      <div style={styles.apiStatus}>✅ Accessible</div>
                    </div>
                  </>
                )}
                {!isAdmin && (
                  <div style={styles.apiExample}>
                    <div style={styles.apiMethod}>GET</div>
                    <div style={styles.apiPath}>/api/admin</div>
                    <div style={styles.apiStatusDenied}>⛔ Forbidden</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Admin Tab */}
        {activeTab === 'admin' && isAdmin && (
          <div style={styles.grid}>
            <div style={styles.card}>
              <h2 style={styles.cardTitle}>Admin Panel</h2>
              {adminData ? (
                <div>
                  <div style={styles.dataItem}>
                    <span style={styles.dataLabel}>Message:</span>
                    <span style={styles.dataValue}>{adminData.message}</span>
                  </div>
                  <div style={styles.dataItem}>
                    <span style={styles.dataLabel}>Admin Data:</span>
                    <span style={styles.dataValue}>{adminData.admin_data}</span>
                  </div>
                  <div style={styles.stats}>
                    <div style={styles.statItem}>
                      <div style={styles.statValue}>{adminData.users_count}</div>
                      <div style={styles.statLabel}>Total Users</div>
                    </div>
                    <div style={styles.statItem}>
                      <div style={styles.statValue}>{adminData.sessions_count}</div>
                      <div style={styles.statLabel}>Active Sessions</div>
                    </div>
                  </div>
                </div>
              ) : (
                <p style={styles.loading}>Loading admin data...</p>
              )}
            </div>

            <div style={styles.card}>
              <h2 style={styles.cardTitle}>User Management</h2>
              {users.length > 0 ? (
                <div style={styles.userList}>
                  {users.map((u) => (
                    <div key={u.id} style={styles.userListItem}>
                      <div style={styles.userListAvatar}>
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <div style={styles.userListInfo}>
                        <div style={styles.userListName}>{u.name}</div>
                        <div style={styles.userListEmail}>{u.email}</div>
                        <div style={styles.roles}>
                          {u.roles.map((role) => (
                            <span key={role} style={styles.roleBadgeSmall}>
                              {role}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={styles.loading}>Loading users...</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    backgroundColor: '#f5f5f5',
  },
  spinner: {
    border: '4px solid #f3f3f3',
    borderTop: '4px solid #3498db',
    borderRadius: '50%',
    width: '40px',
    height: '40px',
    animation: 'spin 1s linear infinite',
    marginBottom: '1rem',
  },
  header: {
    backgroundColor: 'white',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    marginBottom: '0',
  },
  headerContent: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '1.5rem 2rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    margin: 0,
    fontSize: '1.75rem',
    color: '#333',
    fontWeight: '600',
  },
  subtitle: {
    margin: '0.25rem 0 0 0',
    fontSize: '0.95rem',
    color: '#666',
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
  tabs: {
    backgroundColor: 'white',
    borderBottom: '1px solid #e0e0e0',
    display: 'flex',
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 2rem',
  },
  tab: {
    padding: '1rem 1.5rem',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '3px solid transparent',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: '500',
    color: '#666',
    transition: 'all 0.2s',
  },
  activeTab: {
    color: '#3498db',
    borderBottomColor: '#3498db',
  },
  content: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '2rem',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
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
    marginBottom: '1.5rem',
    color: '#333',
  },
  userInfo: {
    display: 'flex',
    gap: '1.5rem',
    alignItems: 'flex-start',
  },
  avatar: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    backgroundColor: '#3498db',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '2rem',
    fontWeight: 'bold',
    flexShrink: 0,
  },
  userDetails: {
    flex: 1,
  },
  infoRow: {
    display: 'flex',
    marginBottom: '0.75rem',
    alignItems: 'flex-start',
  },
  label: {
    fontWeight: '600',
    color: '#555',
    minWidth: '80px',
  },
  value: {
    color: '#333',
    wordBreak: 'break-all',
  },
  roles: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap',
  },
  roleBadge: {
    padding: '0.4rem 0.9rem',
    backgroundColor: '#e8f4f8',
    color: '#0078d4',
    borderRadius: '12px',
    fontSize: '0.875rem',
    fontWeight: '500',
  },
  roleBadgeSmall: {
    padding: '0.25rem 0.6rem',
    backgroundColor: '#e8f4f8',
    color: '#0078d4',
    borderRadius: '10px',
    fontSize: '0.75rem',
    fontWeight: '500',
  },
  stats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    gap: '1rem',
    marginTop: '1rem',
  },
  statItem: {
    textAlign: 'center',
    padding: '1rem',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
  },
  statValue: {
    fontSize: '2rem',
    fontWeight: 'bold',
    color: '#3498db',
    marginBottom: '0.5rem',
  },
  statLabel: {
    fontSize: '0.85rem',
    color: '#666',
  },
  dataItem: {
    marginBottom: '1rem',
  },
  dataLabel: {
    display: 'block',
    fontWeight: '600',
    color: '#555',
    marginBottom: '0.25rem',
  },
  dataValue: {
    color: '#333',
  },
  codeBlock: {
    backgroundColor: '#f8f9fa',
    padding: '1rem',
    borderRadius: '6px',
    overflow: 'auto',
    fontSize: '0.85rem',
    margin: '0.5rem 0',
  },
  error: {
    color: '#e74c3c',
    padding: '1rem',
    backgroundColor: '#fee',
    borderRadius: '6px',
  },
  loading: {
    color: '#666',
    textAlign: 'center',
    padding: '2rem',
  },
  actionButton: {
    marginTop: '1rem',
    padding: '0.75rem 1.5rem',
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: '600',
    width: '100%',
  },
  apiExamples: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  apiExample: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem',
    backgroundColor: '#f8f9fa',
    borderRadius: '6px',
  },
  apiMethod: {
    padding: '0.25rem 0.75rem',
    backgroundColor: '#3498db',
    color: 'white',
    borderRadius: '4px',
    fontSize: '0.75rem',
    fontWeight: 'bold',
  },
  apiPath: {
    flex: 1,
    fontFamily: 'monospace',
    fontSize: '0.9rem',
    color: '#333',
  },
  apiStatus: {
    color: '#27ae60',
    fontSize: '0.85rem',
    fontWeight: '600',
  },
  apiStatusDenied: {
    color: '#e74c3c',
    fontSize: '0.85rem',
    fontWeight: '600',
  },
  userList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  userListItem: {
    display: 'flex',
    gap: '1rem',
    padding: '1rem',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
    alignItems: 'center',
  },
  userListAvatar: {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    backgroundColor: '#3498db',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.25rem',
    fontWeight: 'bold',
    flexShrink: 0,
  },
  userListInfo: {
    flex: 1,
  },
  userListName: {
    fontWeight: '600',
    color: '#333',
    marginBottom: '0.25rem',
  },
  userListEmail: {
    fontSize: '0.85rem',
    color: '#666',
    marginBottom: '0.5rem',
  },
};

export default Dashboard;
