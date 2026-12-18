"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Info, Loader2, Mail } from "lucide-react";
import { FlowdeskLogo } from "@/components/shared/flowdesk-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "info" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/v1/health")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { smtp?: { configured?: boolean } } | null) => {
        setEmailConfigured(Boolean(data?.smtp?.configured));
      })
      .catch(() => setEmailConfigured(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setStatusMessage({ type: "error", text: "Enter your account email." });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/v1/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setStatusMessage({
          type: "info",
          text:
            data.error ||
            "Email delivery is not configured on this server.",
        });
      } else {
        setStatusMessage({
          type: "info",
          text: data.message || "Reset instructions processed.",
        });
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "Failed to contact authentication server.",
      });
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
            Reset password
          </h1>
          <p className="mt-1 text-xs text-[#686761]">
            Flowdesk · Your clients. Your content. One workspace.
          </p>
        </div>

        <div className="rounded-lg border border-[#E8E5DE] bg-white p-6 space-y-4">
          {emailConfigured === false && (
            <div className="flex items-start gap-2 rounded-md border border-[#E6DAC5] bg-[#F1E8D9] p-3 text-xs text-[#806746]">
              <Info className="mt-0.5 size-4 shrink-0" />
              <span>
                Automatic reset emails require server SMTP configuration. If you
                already have a one-time reset link from a Super Admin, open it or{" "}
                <Link href="/reset-password" className="font-semibold underline">
                  paste your reset token here
                </Link>
                .
              </span>
            </div>
          )}

          {statusMessage && (
            <div
              className={`rounded-md border p-3 text-xs ${
                statusMessage.type === "error"
                  ? "border-[#E8CDD3] bg-[#F4E2E6] text-[#A65F75]"
                  : "border-[#E8E5DE] bg-[#F8F7F4] text-[#272727]"
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="forgot-email" className="text-xs font-medium text-[#272727]">
                Account email
              </Label>
              <Input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@agency.com"
                className="h-9 rounded-md border-[#E8E5DE] bg-white text-sm"
              />
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-9 w-full gap-2 rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]"
            >
              {isSubmitting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Mail className="size-3.5" />
              )}
              Request password reset
            </Button>
          </form>

          <div className="flex items-center justify-between border-t border-[#E8E5DE] pt-3 text-xs">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 font-medium text-[#686761] hover:text-[#272727]"
            >
              <ArrowLeft className="size-3.5" />
              Back to sign in
            </Link>
            <Link
              href="/reset-password"
              className="font-medium text-[#786494] hover:underline"
            >
              Have a reset token?
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
