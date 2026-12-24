import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const CandidateAuthContext = createContext(null);

const TOKEN_KEY = 'jobnest_candidate_token';

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;
}

export function CandidateAuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  const saveToken = (newToken, rememberMe = true) => {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    if (newToken) {
      if (rememberMe) {
        localStorage.setItem(TOKEN_KEY, newToken);
      } else {
        sessionStorage.setItem(TOKEN_KEY, newToken);
      }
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
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 25000);
      let res;
      try {
        res = await fetch(url, { ...options, headers, signal: controller.signal });
      } catch (e) {
        if (e.name === 'AbortError') {
          throw new Error('Server is waking up. Please try again in a few seconds.');
        }
        throw e;
      } finally {
        clearTimeout(timeoutId);
      }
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

  const refreshCandidate = useCallback(async () => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      setCandidate(null);
      setLoading(false);
      return null;
    }
    try {
      const data = await apiFetch('/api/candidate/me');
      setCandidate(data.candidate);
      return data.candidate;
    } catch {
      saveToken(null);
      setCandidate(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    refreshCandidate();
  }, [refreshCandidate]);

  const login = async (email, password, rememberMe = true) => {
    const data = await apiFetch('/api/candidate/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    saveToken(data.token, rememberMe);
    setCandidate(data.candidate);
    return data.candidate;
  };

  const googleLogin = async (credential) => {
    const data = await apiFetch('/api/candidate/google-auth', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    });
    saveToken(data.token, true);
    setCandidate(data.candidate);
    return data.candidate;
  };

  const completeVerificationLogin = useCallback((newToken, cand) => {
    saveToken(newToken, true);
    setCandidate(cand);
  }, []);

  const logout = () => {
    saveToken(null);
    setCandidate(null);
  };

  return (
    <CandidateAuthContext.Provider
      value={{
        token,
        candidate,
        setCandidate,
        loading,
        isAuthenticated: Boolean(token && candidate),
        login,
        googleLogin,
        logout,
        refreshCandidate,
        completeVerificationLogin,
        apiFetch,
      }}
    >
      {children}
    </CandidateAuthContext.Provider>
  );
}

export function useCandidateAuth() {
  const ctx = useContext(CandidateAuthContext);
  if (!ctx) throw new Error('useCandidateAuth must be used inside CandidateAuthProvider');
  return ctx;
}
