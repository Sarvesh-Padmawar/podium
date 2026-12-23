import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

const AuthContext = createContext(null);
const tokenStorageKey = 'podium_auth_token';
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

async function authRequest(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${apiBaseUrl}/api/v1/auth/${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const payload = await response.json();

  if (!response.ok) {
    const validationDetails = payload.errors
      ?.map((issue) => (issue.field ? `${issue.field}: ${issue.message}` : issue.message))
      .join('; ');
    const error = new Error(validationDetails || payload.message);
    error.status = response.status;
    throw error;
  }

  return payload;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() =>
    window.localStorage.getItem(tokenStorageKey),
  );
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadCurrentUser() {
      try {
        const result = await authRequest('me', { token });
        if (
          active &&
          window.localStorage.getItem(tokenStorageKey) === token
        ) {
          setUser(result.user);
          setError('');
        }
      } catch (requestError) {
        const isCurrentSession =
          active && window.localStorage.getItem(tokenStorageKey) === token;
        if (isCurrentSession && requestError.status === 401) {
          window.localStorage.removeItem(tokenStorageKey);
          setToken(null);
          setUser(null);
          setError('');
        } else if (isCurrentSession) {
          setError(requestError.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadCurrentUser();
    return () => {
      active = false;
    };
  }, []);

  const saveSession = useCallback((result) => {
    window.localStorage.setItem(tokenStorageKey, result.token);
    setToken(result.token);
    setUser(result.user);
    setError('');
  }, []);

  const register = useCallback(
    async (credentials) => {
      const result = await authRequest('register', {
        method: 'POST',
        body: credentials,
      });
      saveSession(result);
      return result;
    },
    [saveSession],
  );

  const login = useCallback(
    async (credentials) => {
      const result = await authRequest('login', {
        method: 'POST',
        body: credentials,
      });
      saveSession(result);
      return result;
    },
    [saveSession],
  );

  const signInWithGoogle = useCallback(
    async (credential) => {
      const result = await authRequest('google', {
        method: 'POST',
        body: { credential },
      });
      saveSession(result);
      return result;
    },
    [saveSession],
  );

  const linkGoogle = useCallback(
    async (credential, password) => {
      const result = await authRequest('google/link', {
        method: 'POST',
        body: { credential, password },
        token,
      });
      setUser(result.user);
      setError('');
      return result;
    },
    [token],
  );

  const setHandle = useCallback(
    async (handle) => {
      const result = await authRequest('handle', {
        method: 'POST',
        body: { handle },
        token,
      });
      setUser(result.user);
      setError('');
      return result;
    },
    [token],
  );

  const logout = useCallback(async () => {
    try {
      if (token) {
        await authRequest('logout', {
          method: 'POST',
          body: {},
          token,
        });
      }
    } finally {
      try {
        window.google?.accounts?.id?.disableAutoSelect?.();
      } finally {
        window.localStorage.removeItem(tokenStorageKey);
        setToken(null);
        setUser(null);
      }
    }
  }, [token]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      error,
      login,
      register,
      signInWithGoogle,
      linkGoogle,
      setHandle,
      logout,
    }),
    [
      user,
      token,
      loading,
      error,
      login,
      register,
      signInWithGoogle,
      linkGoogle,
      setHandle,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}
