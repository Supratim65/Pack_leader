import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { IUser, IUserLogin, IUserRegistration, TravelMode } from '@packleader/shared';
import { AUTH_TOKEN_KEY } from '../config/api';
import { fetchCurrentUser, loginUser, logoutUser, registerUser } from '../services/auth.api';

export type TravelPersona = 'solo' | 'friends_family' | 'group';
export type AppTheme = 'light' | 'dark';

const TRAVEL_PERSONA_KEY = 'packleader_travel_persona';
const GMAPS_KEY_STORAGE = 'packleader_google_maps_api_key';
const THEME_STORAGE_KEY = 'packleader_theme';

interface AuthContextType {
  user: IUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  theme: AppTheme;
  toggleTheme: () => void;
  travelPersona: TravelPersona;
  setTravelPersona: (mode: TravelPersona) => void;
  googleMapsApiKey: string;
  setGoogleMapsApiKey: (key: string) => void;
  signIn: (credentials: IUserLogin) => Promise<void>;
  signUp: (payload: IUserRegistration) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: IUser) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function personaToTravelMode(persona: TravelPersona): TravelMode {
  switch (persona) {
    case 'solo':
      return TravelMode.SOLO;
    case 'friends_family':
      return TravelMode.FAMILY;
    case 'group':
    default:
      return TravelMode.MOTORCYCLE;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<IUser | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(AUTH_TOKEN_KEY));
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [travelPersona, setTravelPersonaState] = useState<TravelPersona>(() => {
    const saved = localStorage.getItem(TRAVEL_PERSONA_KEY);
    if (saved === 'solo' || saved === 'friends_family' || saved === 'group') return saved;
    return 'group';
  });
  const [googleMapsApiKey, setGoogleMapsApiKeyState] = useState<string>(
    () => localStorage.getItem(GMAPS_KEY_STORAGE) || ''
  );
  const [theme, setThemeState] = useState<AppTheme>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setTravelPersona = useCallback((mode: TravelPersona) => {
    setTravelPersonaState(mode);
    localStorage.setItem(TRAVEL_PERSONA_KEY, mode);
  }, []);

  const setGoogleMapsApiKey = useCallback((key: string) => {
    setGoogleMapsApiKeyState(key);
    localStorage.setItem(GMAPS_KEY_STORAGE, key);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const currentUser = await fetchCurrentUser();
      setUser(currentUser);
      setIsAuthenticated(true);
    } catch (err: any) {
      console.warn('[AuthContext] Failed to verify session:', err);
      const status = err?.response?.status;
      if (status === 401 || !localStorage.getItem(AUTH_TOKEN_KEY)) {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        setToken(null);
        setUser(null);
        setIsAuthenticated(false);
      } else {
        // Transient network / cold-start failure: keep token so user can retry without losing auth
        setIsAuthenticated(false);
      }
    }
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem(AUTH_TOKEN_KEY);
      if (storedToken) {
        setToken(storedToken);
        await refreshUser();
      }
      setIsLoading(false);
    };

    initAuth();
  }, [refreshUser]);

  const signIn = useCallback(async (credentials: IUserLogin) => {
    const res = await loginUser(credentials);
    localStorage.setItem(AUTH_TOKEN_KEY, res.token);
    setToken(res.token);
    setUser(res.user);
    setIsAuthenticated(true);
  }, []);

  const signUp = useCallback(async (payload: IUserRegistration) => {
    const res = await registerUser(payload);
    localStorage.setItem(AUTH_TOKEN_KEY, res.token);
    setToken(res.token);
    setUser(res.user);
    setIsAuthenticated(true);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch {
      // Ignore
    }
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setToken(null);
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  const updateUser = useCallback((updated: IUser) => {
    setUser(updated);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isLoading,
        theme,
        toggleTheme,
        travelPersona,
        setTravelPersona,
        googleMapsApiKey,
        setGoogleMapsApiKey,
        signIn,
        signUp,
        logout,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
