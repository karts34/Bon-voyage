"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { apiRequest, getStoredToken, setStoredToken } from "@/lib/api";
import { SupportedLocale, translate } from "@/lib/i18n";

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  full_name: string;
  is_verified?: boolean;
  preferred_language?: string;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: "info" | "success" | "warning" | "error";
}

interface AppContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  locale: SupportedLocale;
  isOnline: boolean;
  toasts: ToastItem[];
  setLocale: (loc: SupportedLocale) => void;
  t: (key: string) => string;
  loginWithToken: (token: string, user: AuthUser) => void;
  refreshProfile: () => Promise<void>;
  logout: () => void;
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1 },
        },
      })
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [locale, setLocaleState] = useState<SupportedLocale>("en");
  const [isOnline, setIsOnline] = useState(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = Math.random().toString(36).slice(2, 9);
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setAuthLoading(false);
      return;
    }
    try {
      const profile = await apiRequest<AuthUser>("/profile");
      setUser(profile);
      if (
        profile.preferred_language === "en" ||
        profile.preferred_language === "ta" ||
        profile.preferred_language === "hi"
      ) {
        setLocaleState(profile.preferred_language);
      }
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedLoc = localStorage.getItem("bv_locale") as SupportedLocale | null;
    if (savedLoc && (savedLoc === "en" || savedLoc === "ta" || savedLoc === "hi")) {
      setLocaleState(savedLoc);
    }
    refreshProfile();

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    setIsOnline(navigator.onLine);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refreshProfile]);

  const setLocale = useCallback((loc: SupportedLocale) => {
    setLocaleState(loc);
    localStorage.setItem("bv_locale", loc);
  }, []);

  const loginWithToken = useCallback((token: string, nextUser: AuthUser) => {
    setStoredToken(token);
    setUser(nextUser);
    setAuthLoading(false);
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    pushToast({ title: "Signed out", variant: "info" });
  }, [pushToast]);

  const t = useCallback(
    (key: string) => translate(locale, key),
    [locale]
  );

  const value = useMemo(
    () => ({
      user,
      authLoading,
      locale,
      isOnline,
      toasts,
      setLocale,
      t,
      loginWithToken,
      refreshProfile,
      logout,
      pushToast,
      dismissToast,
    }),
    [
      user,
      authLoading,
      locale,
      isOnline,
      toasts,
      setLocale,
      t,
      loginWithToken,
      refreshProfile,
      logout,
      pushToast,
      dismissToast,
    ]
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AppContext.Provider value={value}>{children}</AppContext.Provider>
    </QueryClientProvider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
