"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { FlowdeskLogo } from "@/components/shared/flowdesk-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeReadJson } from "@/lib/api/client";
import {
  isFirebaseWebConfigured,
  signInWithFirebaseEmail,
  signInWithFirebaseGoogle,
} from "@/lib/firebase/client";
import type { AuthUser } from "@/lib/auth/constants";

const SEEDED_TEST_ACCOUNTS = [
  {
    role: "Super Admin",
    email: "maya@flowdesk.app",
    pass: "FlowdeskAdmin!2026",
    scope: "All clients, team access, workspace settings",
  },
  {
    role: "Team Member",
    email: "alex@flowdesk.app",
    pass: "FlowdeskTeam!2026",
    scope: "Lumière Botanics & Saffron & Cedar only",
  },
  {
    role: "Client",
    email: "claire@lumierebotanics.example",
    pass: "FlowdeskClient!2026",
    scope: "Client Portal (Lumière Botanics only)",
  },
];

function formatFirebaseAuthError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : fallback;
  if (raw.includes("auth/configuration-not-found")) {
    return "Firebase Authentication is not initialized yet for this project. Open Firebase Console -> Build -> Authentication -> click Get started, then enable Google and Email/Password.";
  }
  if (raw.includes("auth/unauthorized-domain")) {
    return "This domain is not authorized in Firebase Auth. Add it under Firebase Console -> Authentication -> Settings -> Authorized domains.";
  }
  if (raw.includes("auth/operation-not-allowed")) {
    return "This Firebase sign-in method is disabled. Enable Google and Email/Password under Firebase Console -> Authentication -> Sign-in method.";
  }
  return raw;
}

export function LoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuthenticatedUser } = useAuth();

  const nextParam = searchParams.get("next");
  const reason = searchParams.get("reason");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    reason === "expired"
      ? "Your session expired. Sign in again to continue."
      : null
  );
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);
  const [authMode, setAuthMode] = useState<"local" | "firebase-email">("local");
  const firebaseWebReady = isFirebaseWebConfigured();

  const completeJwtRedirect = (data: {
    user?: AuthUser;
    expiresAt?: string;
    redirectTo?: string;
  }) => {
    if (!data.user) return;
    setAuthenticatedUser(data.user, data.expiresAt ?? null);
    toast.success(`Signed in as ${data.user.name} (${data.user.role}).`);

    const safeNext =
      nextParam &&
      nextParam.startsWith("/") &&
      !nextParam.startsWith("//") &&
      !(data.user.role === "Client" && !nextParam.startsWith("/portal"))
        ? nextParam
        : data.redirectTo || (data.user.role === "Client" ? "/portal" : "/");

    router.replace(safeNext);
    router.refresh();
  };

  const exchangeFirebaseToken = async (idToken: string) => {
    const res = await fetch("/api/v1/auth/firebase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ idToken, rememberMe }),
    });
    const data = await safeReadJson<{
      error?: string;
      user?: AuthUser;
      expiresAt?: string;
      redirectTo?: string;
    }>(res);
    if (!data) {
      setErrorMsg(
        `Backend API is unreachable (HTTP ${res.status}). Confirm the Express backend is deployed and BACKEND_INTERNAL_URL is configured.`
      );
      return;
    }
    if (!res.ok || !data.user) {
      setErrorMsg(data.error || "Firebase sign-in rejected by server.");
      return;
    }
    completeJwtRedirect(data);
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    if (!firebaseWebReady) {
      setErrorMsg(
        "Firebase Web SDK environment variables (NEXT_PUBLIC_FIREBASE_*) are not configured in .env.local."
      );
      return;
    }
    setIsSubmitting(true);
    try {
      const { idToken } = await signInWithFirebaseGoogle();
      await exchangeFirebaseToken(idToken);
    } catch (err) {
      setErrorMsg(
        formatFirebaseAuthError(err, "Google Firebase sign-in failed.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg("Enter both your email address and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (authMode === "firebase-email") {
        const { idToken } = await signInWithFirebaseEmail(email.trim(), password);
        await exchangeFirebaseToken(idToken);
        return;
      }

      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: email.trim(),
          password,
          rememberMe,
        }),
      });

      const data = await safeReadJson<{
        ok?: boolean;
        error?: string;
        user?: AuthUser;
        expiresAt?: string;
        redirectTo?: string;
      }>(res);

      if (!data) {
        setErrorMsg(
          `Backend API is unreachable (HTTP ${res.status}). Confirm the Express backend is deployed and BACKEND_INTERNAL_URL is set in Vercel.`
        );
        return;
      }

      if (!res.ok || !data.user) {
        setErrorMsg(data.error || "Sign-in failed. Check your credentials.");
        return;
      }

      completeJwtRedirect(data);
    } catch (err) {
      setErrorMsg(
        formatFirebaseAuthError(
          err,
          "Could not reach the authentication server. Try again."
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F8F7F4] px-4 py-10 text-[#272727]">
      <div className="mx-auto w-full max-w-[420px] space-y-6">
        <div className="flex flex-col items-center text-center">
          <FlowdeskLogo size={40} />
          <h1 className="mt-3 text-xl font-semibold tracking-tight text-[#272727]">
            Flowdesk
          </h1>
          <p className="mt-1 text-xs text-[#686761]">
            Your clients. Your content. One workspace.
          </p>
        </div>

        <div className="rounded-lg border border-[#E8E5DE] bg-white p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-[#272727]">
              Sign in to your workspace
            </h2>
            <p className="mt-1 text-xs text-[#686761]">
              Access your agency workspace or client approval portal.
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-md border border-[#E8CDD3] bg-[#F4E2E6] px-3 py-2.5 text-xs font-medium text-[#A65F75]"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="text-xs font-medium text-[#272727]">
                Work email
              </Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@agency.com"
                disabled={isSubmitting}
                className="h-9 rounded-md border-[#E8E5DE] bg-white text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="login-password"
                  className="text-xs font-medium text-[#272727]"
                >
                  Password
                </Label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-[#686761] hover:text-[#272727] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  disabled={isSubmitting}
                  className="h-9 rounded-md border-[#E8E5DE] bg-white pr-9 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#8B8982] hover:text-[#272727]"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#686761]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={isSubmitting}
                className="size-3.5 rounded border-[#E8E5DE] accent-[#272727]"
              />
              <span>Keep me signed in for 30 days</span>
            </label>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-9 w-full gap-2 rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <Lock className="size-3.5" />
                  {authMode === "firebase-email"
                    ? "Sign in with Firebase & JWT"
                    : "Sign in"}
                </>
              )}
            </Button>
          </form>

          <div className="my-4 flex items-center gap-2 text-[11px] text-[#8B8982]">
            <div className="h-px flex-1 bg-[#E8E5DE]" />
            <span>or use Firebase Auth + JWT</span>
            <div className="h-px flex-1 bg-[#E8E5DE]" />
          </div>

          <div className="space-y-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting || !firebaseWebReady}
              onClick={() => void handleGoogleSignIn()}
              className="h-9 w-full gap-2 rounded-md border-[#E8E5DE] bg-white text-xs font-medium text-[#272727] hover:bg-[#EFEEE9]"
            >
              Continue with Google (Firebase)
            </Button>

            {firebaseWebReady ? (
              <button
                type="button"
                onClick={() =>
                  setAuthMode((m) =>
                    m === "local" ? "firebase-email" : "local"
                  )
                }
                className="w-full text-center text-[11px] font-medium text-[#686761] hover:text-[#272727] hover:underline"
              >
                {authMode === "local"
                  ? "Use Firebase Email/Password authentication instead"
                  : "Switch back to standard workspace password sign-in"}
              </button>
            ) : (
              <p className="text-center text-[11px] text-[#8B8982]">
                Google &amp; Firebase sign-in activates once{" "}
                <code>NEXT_PUBLIC_FIREBASE_*</code> and backend Firebase Admin
                keys are configured.
              </p>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-[#E8E5DE] bg-white px-4 py-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-medium text-[#272727]">
              <ShieldCheck className="size-3.5 text-[#53664D]" />
              Local dev role accounts
            </span>
            <button
              type="button"
              onClick={() => setShowDemoAccounts((v) => !v)}
              className="font-medium text-[#786494] hover:underline"
            >
              {showDemoAccounts ? "Hide" : "View roles"}
            </button>
          </div>
          {showDemoAccounts && (
            <div className="mt-3 space-y-2 border-t border-[#E8E5DE] pt-3">
              {SEEDED_TEST_ACCOUNTS.map((acc) => (
                <div
                  key={acc.email}
                  className="flex items-center justify-between gap-2 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-2.5"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#272727]">
                      {acc.role} · {acc.email}
                    </p>
                    <p className="truncate text-[11px] text-[#686761]">
                      {acc.scope}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.pass);
                      setErrorMsg(null);
                    }}
                    className="shrink-0 rounded border-[#E8E5DE] bg-white text-[11px] text-[#272727] hover:bg-[#EFEEE9]"
                  >
                    Fill
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
