import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { useLogin, useLogout, useRefreshtoken } from '@/shared/api/generated/auth-controller/auth-controller';
import { clearStoredSession } from '@/shared/api/axios-instance';

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  bloodGroup: string;
  role: string;
  status: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  /**
   * Authenticates and resolves with the user that was just signed in. Callers must use the
   * returned value rather than reading `user` from context: the state update has not been
   * committed yet at the point `await login()` resolves, so `user` would still be null.
   */
  login: (email: string, password: string) => Promise<User | null>;
  logout: () => void;
  refreshToken: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));

  const loginMutation = useLogin();
  const logoutMutation = useLogout();
  const refreshMutation = useRefreshtoken();

  const login = useCallback(async (email: string, password: string): Promise<User | null> => {
    const response = await loginMutation.mutateAsync({ data: { email, password } });
    // customInstance already unwraps the Axios response, so `response` IS the ApiResponse body:
    // { success, message, data: { accessToken, refreshToken, user } }. Reading response.data.data
    // here went one level too deep and silently returned undefined, so no token was ever stored.
    const payload = (response as any)?.data;
    if (!payload?.accessToken) {
      return null;
    }

    const newToken = payload.accessToken;
    const newUser: User = {
      id: payload.user?.id,
      email: payload.user?.email,
      firstName: payload.user?.firstName,
      lastName: payload.user?.lastName,
      bloodGroup: payload.user?.bloodGroup,
      role: payload.user?.role,
      status: payload.user?.status,
    };
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('token', newToken);
    localStorage.setItem('refreshToken', payload.refreshToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    return newUser;
  }, [loginMutation]);

  const logout = useCallback(() => {
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        setToken(null);
        setUser(null);
        clearStoredSession();
        window.location.href = '/login';
      },
    });
  }, [logoutMutation]);

  /**
   * Exchange the stored refresh token for a new access token. Called by the API layer on 401 and
   * by the focus/interval handlers below, so an idle tab does not silently lose its session.
   */
  const refreshToken = useCallback(async () => {
    const stored = localStorage.getItem('refreshToken');
    if (!stored) {
      logout();
      return;
    }
    try {
      const response = await refreshMutation.mutateAsync({ data: { refreshToken: stored } });
      // Same unwrapping rule as login(): customInstance returns the ApiResponse body itself.
      const payload = (response as any)?.data;
      if (payload?.accessToken) {
        setToken(payload.accessToken);
        if (payload.user) {
          const refreshedUser: User = {
            id: payload.user.id,
            email: payload.user.email,
            firstName: payload.user.firstName,
            lastName: payload.user.lastName,
            bloodGroup: payload.user.bloodGroup,
            role: payload.user.role,
            status: payload.user.status,
          };
          setUser(refreshedUser);
          localStorage.setItem('user', JSON.stringify(refreshedUser));
        }
        localStorage.setItem('token', payload.accessToken);
        if (payload.refreshToken) {
          localStorage.setItem('refreshToken', payload.refreshToken);
        }
      } else {
        logout();
      }
    } catch {
      logout();
    }
  }, [refreshMutation, logout]);

  /**
   * Access tokens are short lived, so refresh proactively every 10 minutes and whenever the tab
   * regains focus. Without this an idle tab would only discover its expired token on the next
   * request, producing a visible 401 storm.
   */
  useEffect(() => {
    if (!token) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void refreshToken();
    }, 10 * 60 * 1000);

    const onFocus = () => {
      void refreshToken();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
    };
  }, [token, refreshToken]);

  return (
    <AuthContext.Provider
      value={{ user, token, isAuthenticated: !!token, login, logout, refreshToken }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}