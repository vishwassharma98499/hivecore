import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { isDemoMode, demoService, DEMO_USER, DEMO_WORKSPACE } from '../services/demoService';
import api from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('access_token'));
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);

  const config = {
    tenantId: process.env.REACT_APP_AZURE_TENANT_ID,
    clientId: process.env.REACT_APP_AZURE_CLIENT_ID,
    redirectUri: process.env.REACT_APP_REDIRECT_URI || `${window.location.origin}/auth/callback`,
    apiBaseUrl: process.env.REACT_APP_API_URL || 'http://localhost:8000',
    scopes: ['openid', 'profile', 'email'],
  };

  // ── PKCE ─────────────────────────────────────────────────────────────────

  const generateRandomString = (length) => {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
    const randomValues = crypto.getRandomValues(new Uint8Array(length));
    return Array.from(randomValues, v => charset[v % charset.length]).join('');
  };

  const generateCodeChallenge = async (verifier) => {
    const data = new TextEncoder().encode(verifier);
    const hash = await crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(hash);
    return btoa(String.fromCharCode(...bytes))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  };

  // ── Auth Actions ─────────────────────────────────────────────────────────

  const login = async () => {
    if (isDemoMode) {
      const result = await demoService.login();
      localStorage.setItem('access_token', result.access_token);
      setToken(result.access_token);
      setUser(result.user);
      setWorkspaces([DEMO_WORKSPACE]);
      setActiveWorkspace(DEMO_WORKSPACE);
      return;
    }

    const verifier = generateRandomString(128);
    const challenge = await generateCodeChallenge(verifier);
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
    window.location.href = authUrl.toString();
  };

  const handleCallback = useCallback(async (code) => {
    const codeVerifier = sessionStorage.getItem('code_verifier');
    if (!codeVerifier) throw new Error('Code verifier not found');

    const data = await api.exchangeToken(code, codeVerifier);
    localStorage.setItem('access_token', data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    sessionStorage.removeItem('code_verifier');
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    if (!isDemoMode && token) {
      try { await api.logout(); } catch {}
    }
    localStorage.removeItem('access_token');
    setToken(null);
    setUser(null);
    setWorkspaces([]);
    setActiveWorkspace(null);
  }, [token]);

  // ── Load Profile & Workspaces ────────────────────────────────────────────

  const loadWorkspaces = useCallback(async () => {
    try {
      const ws = isDemoMode
        ? await demoService.listWorkspaces()
        : await api.listWorkspaces();
      setWorkspaces(ws);
      if (ws.length > 0 && !activeWorkspace) {
        setActiveWorkspace(ws[0]);
      }
    } catch {}
  }, [activeWorkspace]);

  const createWorkspace = useCallback(async (data) => {
    try {
      const newWs = isDemoMode
        ? await demoService.createWorkspace(data)
        : await api.createWorkspace(data);
      await loadWorkspaces();
      // Auto-switch to the new workspace
      setActiveWorkspace(newWs);
      return newWs;
    } catch (err) {
      throw err;
    }
  }, [loadWorkspaces]);

  useEffect(() => {
    const init = async () => {
      if (isDemoMode) {
        setUser(DEMO_USER);
        setWorkspaces([DEMO_WORKSPACE]);
        setActiveWorkspace(DEMO_WORKSPACE);
        setLoading(false);
        return;
      }

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const profile = await api.getProfile();
        setUser(profile);
        await loadWorkspaces();
      } catch {
        localStorage.removeItem('access_token');
        setToken(null);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    handleCallback,
    isAuthenticated: !!user,
    isDemoMode,
    workspaces,
    activeWorkspace,
    setActiveWorkspace,
    loadWorkspaces,
    createWorkspace,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
