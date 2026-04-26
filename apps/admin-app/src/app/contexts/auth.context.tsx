import { createContext, useContext, useState, useCallback } from 'react';

interface User {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

interface LoginPayload {
  access_token: string;
  expires_in: number;
}

export interface AuthContextValue {
  user: User | null;
  accessToken: string | null;
  login: (payload: LoginPayload) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  accessToken: null,
  login: () => undefined,
  logout: () => undefined,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    localStorage.getItem('access_token'),
  );
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('user');
    return raw ? (JSON.parse(raw) as User) : null;
  });

  const login = useCallback((payload: LoginPayload) => {
    localStorage.setItem('access_token', payload.access_token);
    setAccessToken(payload.access_token);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    setAccessToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, accessToken, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
