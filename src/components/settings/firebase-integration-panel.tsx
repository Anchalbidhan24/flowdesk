"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Flame, Loader2, RefreshCw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import {
  getFirebaseWebProjectId,
  isFirebaseWebConfigured,
} from "@/lib/firebase/client";
import { Button } from "@/components/ui/button";

interface FirebaseBackendStatus {
  configured: boolean;
  projectId: string | null;
  clientEmailMasked: string | null;
  initError: string | null;
}

interface FirebaseVerifyResult {
  ok: boolean;
  projectId: string | null;
  userCountSampled?: number;
  checkedAt: string;
  error?: string;
}

export function FirebaseIntegrationPanel() {
  const { user } = useAuth();
  const [status, setStatus] = useState<FirebaseBackendStatus | null>(null);
  const [verifyResult, setVerifyResult] = useState<FirebaseVerifyResult | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isTesting, setIsTesting] = useState(false);

  const webConfigured = isFirebaseWebConfigured();
  const webProjectId = getFirebaseWebProjectId();

  const loadStatus = useCallback(async () => {
    if (user?.role !== "Super Admin") {
      setIsLoading(false);
      return;
    }
    try {
      const res = await fetch("/api/v1/integrations/firebase", {
        cache: "no-store",
        credentials: "include",
      });
      if (res.ok) {
        setStatus((await res.json()) as FirebaseBackendStatus);
      }
    } finally {
      setIsLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  if (user?.role !== "Super Admin") {
    return null;
  }

  const handleTestConnection = async () => {
    setIsTesting(true);
    try {
      const res = await fetch("/api/v1/integrations/firebase/test", {
        method: "POST",
        credentials: "include",
      });
      const data = (await res.json()) as FirebaseVerifyResult;
      setVerifyResult(data);
      if (data.ok) {
        toast.success(
          `Verified live Firebase Admin connection for "${data.projectId}".`
        );
      } else {
        toast.error(data.error || "Firebase verification failed.");
      }
    } catch {
      toast.error("Could not contact Express backend for Firebase verification.");
    } finally {
      setIsTesting(false);
    }
  };

  const statusBadge = verifyResult?.ok
    ? {
        label: "Verified Connected",
        cls: "border-[#D3DEC8] bg-[#E4EBDD] text-[#53664D]",
      }
    : status?.configured
    ? {
        label: "Configured (Click Test)",
        cls: "border-[#E6DAC5] bg-[#F1E8D9] text-[#806746]",
      }
    : {
        label: "Not Configured",
        cls: "border-[#E8CDD3] bg-[#F4E2E6] text-[#A65F75]",
      };

  return (
    <section className="space-y-4 rounded-lg border border-[#E8E5DE] bg-white p-6">
      <div className="flex flex-col justify-between gap-3 border-b border-[#E8E5DE] pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Flame className="size-4 text-[#806746]" />
            <h2 className="text-base font-semibold text-[#272727]">
              Firebase Auth &amp; JWT Bridge
            </h2>
            <span
              className={`rounded border px-2 py-0.5 text-[11px] font-medium ${statusBadge.cls}`}
            >
              {statusBadge.label}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#686761]">
            Verifies Firebase ID tokens (Google OAuth &amp; Email) server-side
            via Firebase Admin SDK and issues Flowdesk HS256 JWT sessions scoped
            by MongoDB roles.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={isTesting || isLoading}
          onClick={() => void handleTestConnection()}
          className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white px-3 text-xs font-medium text-[#272727] hover:bg-[#EFEEE9]"
        >
          {isTesting ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <RefreshCw className="size-3.5" />
          )}
          Test Connection
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3">
          <p className="text-[11px] font-medium text-[#8B8982]">
            Backend Admin SDK
          </p>
          <p className="mt-1 text-xs font-semibold text-[#272727]">
            {isLoading
              ? "Checking..."
              : status?.configured
              ? `Project: ${status.projectId}`
              : "Missing server credentials"}
          </p>
          {status?.clientEmailMasked && (
            <p className="mt-0.5 truncate text-[11px] text-[#686761]">
              {status.clientEmailMasked}
            </p>
          )}
        </div>

        <div className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3">
          <p className="text-[11px] font-medium text-[#8B8982]">
            Frontend Web SDK
          </p>
          <p className="mt-1 text-xs font-semibold text-[#272727]">
            {webConfigured
              ? `Project: ${webProjectId}`
              : "Missing NEXT_PUBLIC_FIREBASE_*"}
          </p>
          <p className="mt-0.5 text-[11px] text-[#686761]">
            {webConfigured
              ? "Google OAuth & Firebase Email enabled on /login"
              : "Add public Firebase keys to .env.local"}
          </p>
        </div>

        <div className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3">
          <p className="text-[11px] font-medium text-[#8B8982]">
            Session Security
          </p>
          <p className="mt-1 text-xs font-semibold text-[#272727]">
            HS256 JWT + MongoDB Session
          </p>
          <p className="mt-0.5 text-[11px] text-[#686761]">
            Service account private keys remain strictly in server/.env
          </p>
        </div>
      </div>

      {verifyResult && (
        <div
          className={`flex items-start gap-2 rounded-md border p-3 text-xs ${
            verifyResult.ok
              ? "border-[#D3DEC8] bg-[#E4EBDD] text-[#53664D]"
              : "border-[#E8CDD3] bg-[#F4E2E6] text-[#A65F75]"
          }`}
        >
          {verifyResult.ok ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          ) : (
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
          )}
          <div className="space-y-0.5">
            <p className="font-medium">
              {verifyResult.ok
                ? `Live Google Identity Toolkit verification succeeded (${verifyResult.projectId}).`
                : verifyResult.error}
            </p>
            <p className="text-[11px] opacity-80">
              Checked at {new Date(verifyResult.checkedAt).toLocaleString()}
            </p>
          </div>
        </div>
      )}

      {(!status?.configured || !webConfigured) && (
        <div className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3 text-xs text-[#686761] space-y-1.5">
          <p className="font-semibold text-[#272727]">
            Environment variables needed to enable live Firebase sign-in:
          </p>
          <ul className="list-disc space-y-0.5 pl-4 text-[11px]">
            <li>
              In <code>server/.env</code>: <code>FIREBASE_PROJECT_ID</code>,{" "}
              <code>FIREBASE_CLIENT_EMAIL</code>,{" "}
              <code>FIREBASE_PRIVATE_KEY</code>
            </li>
            <li>
              In <code>.env.local</code>: <code>NEXT_PUBLIC_FIREBASE_API_KEY</code>,{" "}
              <code>NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN</code>,{" "}
              <code>NEXT_PUBLIC_FIREBASE_PROJECT_ID</code>,{" "}
              <code>NEXT_PUBLIC_FIREBASE_APP_ID</code>
            </li>
          </ul>
        </div>
      )}
    </section>
  );
}
