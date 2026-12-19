import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const SuperAdminAuthContext = createContext(null);
const TOKEN_KEY = 'jobnest_super_admin_token';

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;
}

export function SuperAdminAuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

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
        throw err;
      }
      return data;
    },
    [token]
  );

  useEffect(() => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      setAdmin(null);
      setLoading(false);
      return;
    }
    let active = true;
    apiFetch('/api/super-admin/me')
      .then((d) => {
        if (active) setAdmin(d.admin);
      })
      .catch((err) => {
        if (active && (err?.status === 401 || err?.status === 403)) {
          saveToken(null);
          setAdmin(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const login = async (email, password, rememberMe = true) => {
    const data = await apiFetch('/api/super-admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    saveToken(data.token, rememberMe);
    setAdmin(data.admin);
    return data.admin;
  };

  const logout = () => {
    saveToken(null);
    setAdmin(null);
  };

  return (
    <SuperAdminAuthContext.Provider
      value={{
        token,
        admin,
        loading,
        isAuthenticated: Boolean(token && admin),
        login,
        logout,
        apiFetch,
      }}
    >
      {children}
    </SuperAdminAuthContext.Provider>
  );
}

export function useSuperAdminAuth() {
  const ctx = useContext(SuperAdminAuthContext);
  if (!ctx) throw new Error('useSuperAdminAuth must be used inside SuperAdminAuthProvider');
  return ctx;
}
