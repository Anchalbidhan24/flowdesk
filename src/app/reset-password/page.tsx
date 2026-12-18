"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FlowdeskLogo } from "@/components/shared/flowdesk-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialToken = searchParams.get("token") ?? "";

  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!token.trim()) {
      setErrorMsg("Enter the single-use reset token provided by an Admin.");
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/v1/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          token: token.trim(),
          newPassword,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok) {
        setErrorMsg(data.error || "Reset failed.");
        return;
      }

      setDoneMsg(data.message || "Password updated.");
      toast.success("Password updated. Redirecting to sign in...");
      setTimeout(() => router.replace("/login"), 1200);
    } catch {
      setErrorMsg("Could not reach the authentication server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F8F7F4] px-4 py-10 text-[#272727]">
      <div className="mx-auto w-full max-w-[420px] space-y-6">
        <div className="flex flex-col items-center text-center">
          <FlowdeskLogo size={38} />
          <h1 className="mt-3 text-xl font-semibold tracking-tight text-[#272727]">
            Set a new password
          </h1>
          <p className="mt-1 text-xs text-[#686761]">
            Flowdesk · One-time token verification
          </p>
        </div>

        <div className="rounded-lg border border-[#E8E5DE] bg-white p-6 space-y-4">
          {errorMsg && (
            <div className="rounded-md border border-[#E8CDD3] bg-[#F4E2E6] p-3 text-xs font-medium text-[#A65F75]">
              {errorMsg}
            </div>
          )}
          {doneMsg && (
            <div className="flex items-center gap-2 rounded-md border border-[#D3DEC8] bg-[#E4EBDD] p-3 text-xs font-medium text-[#53664D]">
              <CheckCircle2 className="size-4 shrink-0" />
              <span>{doneMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="rst-token" className="text-xs font-medium text-[#272727]">
                Reset token
              </Label>
              <Input
                id="rst-token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste reset token"
                className="h-9 rounded-md border-[#E8E5DE] bg-white font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rst-pass" className="text-xs font-medium text-[#272727]">
                New password (min 8 chars)
              </Label>
              <div className="relative">
                <Input
                  id="rst-pass"
                  type={showPass ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="h-9 rounded-md border-[#E8E5DE] bg-white pr-9 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#8B8982] hover:text-[#272727]"
                >
                  {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rst-confirm" className="text-xs font-medium text-[#272727]">
                Confirm new password
              </Label>
              <Input
                id="rst-confirm"
                type={showPass ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                className="h-9 rounded-md border-[#E8E5DE] bg-white text-sm"
              />
            </div>

            <Button
              type="submit"
              disabled={isSubmitting || Boolean(doneMsg)}
              className="h-9 w-full gap-2 rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]"
            >
              {isSubmitting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <KeyRound className="size-3.5" />
              )}
              Update password
            </Button>
          </form>

          <div className="border-t border-[#E8E5DE] pt-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#686761] hover:text-[#272727]"
            >
              <ArrowLeft className="size-3.5" />
              Back to sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] text-xs text-[#686761]">
          Loading reset screen...
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
