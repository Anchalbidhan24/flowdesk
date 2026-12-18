"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { signOutFirebaseWeb } from "@/lib/firebase/client";
import {
  PUBLIC_PAGE_PATHS,
  type AuthUser,
} from "@/lib/auth/constants";

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  expiresAt: string | null;
  refreshSession: () => Promise<AuthUser | null>;
  setAuthenticatedUser: (user: AuthUser | null, expiresAt?: string | null) => void;
  logout: () => Promise<void>;
  canAccessClient: (clientId?: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isPublicPage(pathname: string): boolean {
  return PUBLIC_PAGE_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const hadSessionRef = useRef(false);

  const refreshSession = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const res = await fetch("/api/v1/auth/me", {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        const wasLoggedIn = hadSessionRef.current;
        hadSessionRef.current = false;
        setUser(null);
        setExpiresAt(null);
        if (wasLoggedIn && !isPublicPage(window.location.pathname)) {
          toast.error("Your session expired. Please sign in again.");
          router.replace("/login?reason=expired");
        }
        return null;
      }

      const data = (await res.json()) as {
        user?: AuthUser;
        expiresAt?: string;
      };

      if (data.user) {
        hadSessionRef.current = true;
        setUser(data.user);
        setExpiresAt(data.expiresAt ?? null);
        return data.user;
      }

      setUser(null);
      setExpiresAt(null);
      return null;
    } catch {
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void refreshSession();
  }, [pathname, refreshSession]);

  const setAuthenticatedUser = useCallback(
    (nextUser: AuthUser | null, nextExp: string | null = null) => {
      hadSessionRef.current = Boolean(nextUser);
      setUser(nextUser);
      setExpiresAt(nextExp);
      setIsLoading(false);
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await Promise.all([
        fetch("/api/v1/auth/logout", {
          method: "POST",
          credentials: "include",
        }),
        signOutFirebaseWeb(),
      ]);
    } finally {
      hadSessionRef.current = false;
      setUser(null);
      setExpiresAt(null);
      toast.success("Signed out. Your local workspace records are preserved.");
      if (typeof window !== "undefined") {
        window.location.assign("/login");
      } else {
        router.replace("/login");
      }
    }
  }, [router]);

  const canAccessClient = useCallback(
    (clientId?: string) => {
      if (!user) return false;
      if (user.role === "Super Admin") return true;
      if (!clientId) return user.role === "Team Member";
      return user.assignedClientIds.includes(clientId);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        expiresAt,
        refreshSession,
        setAuthenticatedUser,
        logout,
        canAccessClient,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return ctx;
}
