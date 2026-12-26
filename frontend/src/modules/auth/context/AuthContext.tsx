import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { authApi } from "../api/authApi";
import { tokenStorage } from "../api/tokenStorage";
import { setUnauthorizedHandler } from "../api/httpClient";
import {
  unwrapApiResult,
  type AuthResponse,
  type LoginCredentials,
  type PublicUserDetails,
  type RegisterCredentials,
} from "../types/authTypes";

interface AuthContextValue {
  user: PublicUserDetails | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<PublicUserDetails>;
  register: (credentials: RegisterCredentials) => Promise<PublicUserDetails>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUserDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const refreshPromiseRef = useRef<Promise<string | null> | null>(null);

  const startSession = useCallback((data: AuthResponse): PublicUserDetails => {
    tokenStorage.set(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const clearSession = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  const refreshSession = useCallback((): Promise<string | null> => {
    // Share the in-flight refresh instead of starting another one.
    if (!refreshPromiseRef.current) {
      refreshPromiseRef.current = authApi
        .refresh()
        .then((result) => {
          const data = unwrapApiResult(result);
          startSession(data);
          return data.accessToken;
        })
        .catch(() => {
          clearSession();
          return null;
        })
        .finally(() => {
          refreshPromiseRef.current = null;
        });
    }
    return refreshPromiseRef.current;
  }, [startSession, clearSession]);

  useEffect(() => {
    setUnauthorizedHandler(refreshSession);
  }, [refreshSession]);

  useEffect(() => {
    let cancelled = false;
    async function loadUser() {
      try {
        const token = await refreshSession();
        if (cancelled || !token) return;

        const result = await authApi.me();
        if (!cancelled) setUser(unwrapApiResult(result).user);
      } catch (err) {
        console.error("Error during loading user details", err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadUser();
    return () => {
      cancelled = true;
    };
  }, [refreshSession]);

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<PublicUserDetails> => {
      const result = await authApi.login(credentials);
      const data = unwrapApiResult(result);
      return startSession(data);
    },
    [startSession],
  );

  const register = useCallback(
    async (credentials: RegisterCredentials): Promise<PublicUserDetails> => {
      const result = await authApi.register(credentials);
      const data = unwrapApiResult(result);
      return startSession(data);
    },
    [startSession],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
