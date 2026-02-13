// src/contexts/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('access_token'));

  // Azure AD Configuration
  const config = {
    tenantId: process.env.REACT_APP_AZURE_TENANT_ID,
    clientId: process.env.REACT_APP_AZURE_CLIENT_ID,
    redirectUri: process.env.REACT_APP_REDIRECT_URI || 'http://localhost:3000/auth/callback',
    apiBaseUrl: process.env.REACT_APP_API_URL || 'http://localhost:8000',
    scopes: ['openid', 'profile', 'email'],
  };

  // Generate PKCE code verifier and challenge
  const generatePKCE = async () => {
    const verifier = generateRandomString(128);
    const challenge = await generateCodeChallenge(verifier);
    return { verifier, challenge };
  };

  const generateRandomString = (length) => {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
    let result = '';
    const randomValues = crypto.getRandomValues(new Uint8Array(length));
    randomValues.forEach((v) => {
      result += charset[v % charset.length];
    });
    return result;
  };

  const generateCodeChallenge = async (verifier) => {
    const encoder = new TextEncoder();
    const data = encoder.encode(verifier);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return base64URLEncode(hash);
  };

  const base64URLEncode = (buffer) => {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    bytes.forEach((b) => binary += String.fromCharCode(b));
    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  };

  // Login - redirect to Azure AD
  const login = async () => {
    const { verifier, challenge } = await generatePKCE();
    
    // Store verifier for later use
    sessionStorage.setItem('code_verifier', verifier);
    
    const authUrl = new URL(
      `https://login.microsoftonline.com/${config.tenantId}/oauth2/v2.0/authorize`
    );
    
    authUrl.searchParams.append('client_id', config.clientId);
    authUrl.searchParams.append('response_type', 'code');
    authUrl.searchParams.append('redirect_uri', config.redirectUri);
    authUrl.searchParams.append('scope', config.scopes.join(' '));
    authUrl.searchParams.append('code_challenge', challenge);
    authUrl.searchParams.append('code_challenge_method', 'S256');
    authUrl.searchParams.append('response_mode', 'query');
    
    // Redirect to Azure AD
    window.location.href = authUrl.toString();
  };

  // Handle callback from Azure AD
  const handleCallback = async (code) => {
    try {
      const codeVerifier = sessionStorage.getItem('code_verifier');
      if (!codeVerifier) {
        throw new Error('Code verifier not found');
      }

      // Exchange code for token via backend
      const response = await fetch(`${config.apiBaseUrl}/auth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code,
          code_verifier: codeVerifier,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Authentication failed');
      }

      const data = await response.json();
      
      // Store token and user
      localStorage.setItem('access_token', data.access_token);
      setToken(data.access_token);
      setUser(data.user);
      
      // Clean up
      sessionStorage.removeItem('code_verifier');
      
      return data.user;
    } catch (error) {
      console.error('Authentication error:', error);
      throw error;
    }
  };

  // Logout
  const logout = async () => {
    try {
      if (token) {
        await fetch(`${config.apiBaseUrl}/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('access_token');
      setToken(null);
      setUser(null);
    }
  };

  // Fetch user profile
  const fetchUserProfile = async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${config.apiBaseUrl}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      } else {
        // Token invalid, clear it
        localStorage.removeItem('access_token');
        setToken(null);
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      localStorage.removeItem('access_token');
      setToken(null);
    } finally {
      setLoading(false);
    }
  };

  // API request helper with auth
  const apiRequest = async (url, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${config.apiBaseUrl}${url}`, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      // Token expired, logout
      await logout();
      throw new Error('Session expired. Please login again.');
    }

    return response;
  };

  // Load user on mount
  useEffect(() => {
    fetchUserProfile();
  }, [token]);

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    handleCallback,
    apiRequest,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
