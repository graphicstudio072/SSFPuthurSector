import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

export const DEFAULT_THEME = {
  presetName: 'Default',
  primaryColor: '#0f766e',
  secondaryColor: '#10b981',
  sidebarColor: '#064e3b',
  sidebarTextColor: '#ffffff',
  headerColor: '#ffffff',
  cardColor: '#ffffff',
  buttonColor: '#0f766e',
  buttonTextColor: '#ffffff',
  textAccent: '#0f766e',
  borderColor: '#e2e8f0',
  borderRadius: '10px',
};

const AuthContext = createContext(null);
const PortalContext = createContext({
  logoUrl: '',
  posters: [],
  theme: DEFAULT_THEME,
  setLogoUrl: () => {},
  setPosters: () => {},
  setTheme: () => {},
  refreshPortalSettings: () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('ssf_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('ssf_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('ssf_token')));
  const [logoUrl, setLogoUrl] = useState('');
  const [posters, setPosters] = useState([]);
  const [theme, setTheme] = useState(DEFAULT_THEME);

  // Load public portal settings (logo + posters + theme) on mount
  useEffect(() => {
    api.get('/settings/public').then(({ data }) => {
      setLogoUrl(data.logoUrl || '');
      setPosters(data.posters || []);
      if (data.theme) setTheme(data.theme);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function verifySession() {
      if (!token) {
        if (active) setLoading(false);
        return;
      }
      try {
        const { data } = await api.get('/auth/me');
        if (active && data.user) {
          setUser(data.user);
          localStorage.setItem('ssf_user', JSON.stringify(data.user));
        }
      } catch {
        if (active) {
          setUser(null);
          setToken(null);
          localStorage.removeItem('ssf_token');
          localStorage.removeItem('ssf_user');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    verifySession();
    return () => { active = false; };
  }, [token]);

  async function login(username, password) {
    const { data } = await api.post('/auth/login', { username, password });
    localStorage.setItem('ssf_token', data.token);
    localStorage.setItem('ssf_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    localStorage.removeItem('ssf_token');
    localStorage.removeItem('ssf_user');
    setToken(null);
    setUser(null);
  }

  function updateSession(newToken, newUser) {
    localStorage.setItem('ssf_token', newToken);
    localStorage.setItem('ssf_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  }

  const refreshPortalSettings = useCallback(async () => {
    try {
      const { data } = await api.get('/settings/public');
      setLogoUrl(data.logoUrl || '');
      setPosters(data.posters || []);
      if (data.theme) setTheme(data.theme);
    } catch {}
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, updateSession }}>
      <PortalContext.Provider
        value={{
          logoUrl,
          posters,
          theme,
          setLogoUrl,
          setPosters,
          setTheme,
          refreshPortalSettings,
        }}
      >
        {children}
      </PortalContext.Provider>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

export function usePortal() {
  return useContext(PortalContext);
}
