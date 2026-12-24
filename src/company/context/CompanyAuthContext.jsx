import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';

const CompanyAuthContext = createContext(null);
const TOKEN_KEY = 'jobnest_company_token';

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;
}

export function CompanyAuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));
  const [socket, setSocket] = useState(null);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  const saveToken = (newToken, rememberMe = true) => {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    if (newToken) {
      if (rememberMe) localStorage.setItem(TOKEN_KEY, newToken);
      else sessionStorage.setItem(TOKEN_KEY, newToken);
    }
    setToken(newToken);
  };

  const apiFetch = useCallback(
    async (url, options = {}) => {
      const currentToken = token || getStoredToken();
      const headers = {
        'Content-Type': 'application/json',
        ...(currentToken ? { Authorization: `Bearer ${currentToken}` } : {}),
        ...(options.headers || {}),
      };
      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(data.error || 'Request failed');
        err.status = res.status;
        err.data = data;
        throw err;
      }
      return data;
    },
    [token]
  );

  const refreshCompany = useCallback(async () => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      setUser(null);
      setCompany(null);
      setLoading(false);
      return null;
    }
    try {
      const data = await apiFetch('/api/company/me');
      setUser(data.user);
      setCompany(data.company);
      return data;
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        saveToken(null);
        setUser(null);
        setCompany(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    refreshCompany();
  }, [refreshCompany]);

  useEffect(() => {
    const activeToken = token || getStoredToken();
    if (!activeToken || !company?.id) {
      setSocket(null);
      setRealtimeConnected(false);
      return undefined;
    }

    const s = io(window.location.origin, {
      auth: { token: activeToken },
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    s.on('connect', () => setRealtimeConnected(true));
    s.on('disconnect', () => setRealtimeConnected(false));
    setSocket(s);

    return () => {
      s.disconnect();
      setSocket(null);
      setRealtimeConnected(false);
    };
  }, [token, company?.id]);

  const login = async (email, password, rememberMe = true) => {
    const data = await apiFetch('/api/company/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    saveToken(data.token, rememberMe);
    setUser(data.user);
    setCompany(data.company);
    return data;
  };

  const googleLogin = async (credential) => {
    const data = await apiFetch('/api/company/google-auth', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    });
    saveToken(data.token, true);
    setUser(data.user);
    setCompany(data.company);
    return data;
  };

  const completeVerificationLogin = useCallback((newToken, usr, comp) => {
    saveToken(newToken, true);
    setUser(usr);
    setCompany(comp);
  }, []);

  const logout = () => {
    saveToken(null);
    setUser(null);
    setCompany(null);
  };

  return (
    <CompanyAuthContext.Provider
      value={{
        token,
        user,
        company,
        setCompany,
        loading,
        isAuthenticated: Boolean(token && user && company),
        login,
        googleLogin,
        logout,
        refreshCompany,
        completeVerificationLogin,
        apiFetch,
        socket,
        realtimeConnected,
      }}
    >
      {children}
    </CompanyAuthContext.Provider>
  );
}

export function useCompanyAuth() {
  const ctx = useContext(CompanyAuthContext);
  if (!ctx) throw new Error('useCompanyAuth must be used inside CompanyAuthProvider');
  return ctx;
}
