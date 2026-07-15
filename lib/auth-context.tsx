"use client";
import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { saveSession, getSession, clearSession, SESSION_TIMEOUT_MS, refreshActivity } from "@/lib/api";
import { useRouter } from "next/navigation";

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "buyer" | "seller" | "both" | "admin";
  trust_score?: number | null;
  bio?: string | null;
  avatar_url?: string | null;
  created_at?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  sessionExpiredToast: boolean;
  login: (token: string, user: AuthUser) => void;
  logout: (showToast?: boolean) => void;
  dismissToast: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  sessionExpiredToast: false,
  login: () => {},
  logout: () => {},
  dismissToast: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionExpiredToast, setSessionExpiredToast] = useState(false);
  const router = useRouter();
  const inactivityTimer = useRef<NodeJS.Timeout | null>(null);

  // Initialize auth state from localStorage on mount
  useEffect(() => {
    const session = getSession(); // already checks expiry
    if (session) {
      setUser(session.user as AuthUser);
    }
    setIsLoading(false);
  }, []);

  const logout = useCallback(
    (showToast = false) => {
      clearSession();
      setUser(null);
      if (showToast) setSessionExpiredToast(true);
      if (inactivityTimer.current) clearInterval(inactivityTimer.current);
      router.push("/");
    },
    [router]
  );

  const login = useCallback((token: string, userData: AuthUser) => {
    saveSession(token, userData);
    setUser(userData);
    setSessionExpiredToast(false);
  }, []);

  const dismissToast = useCallback(() => {
    setSessionExpiredToast(false);
  }, []);

  // Activity tracking — refresh lastActivity on user interactions
  useEffect(() => {
    if (!user) return;

    const handleActivity = () => refreshActivity();

    window.addEventListener("mousemove", handleActivity, { passive: true });
    window.addEventListener("keydown", handleActivity, { passive: true });
    window.addEventListener("click", handleActivity, { passive: true });
    window.addEventListener("scroll", handleActivity, { passive: true });
    window.addEventListener("touchstart", handleActivity, { passive: true });

    // Poll every 60 seconds to check for inactivity
    inactivityTimer.current = setInterval(() => {
      const raw = localStorage.getItem("lastActivity");
      if (!raw) return;
      const elapsed = Date.now() - Number(raw);
      if (elapsed > SESSION_TIMEOUT_MS) {
        logout(true); // show "you've been logged out" toast
      }
    }, 60_000);

    return () => {
      window.removeEventListener("mousemove", handleActivity);
      window.removeEventListener("keydown", handleActivity);
      window.removeEventListener("click", handleActivity);
      window.removeEventListener("scroll", handleActivity);
      window.removeEventListener("touchstart", handleActivity);
      if (inactivityTimer.current) clearInterval(inactivityTimer.current);
    };
  }, [user, logout]);

  return (
    <AuthContext.Provider value={{ user, isLoading, sessionExpiredToast, login, logout, dismissToast }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
