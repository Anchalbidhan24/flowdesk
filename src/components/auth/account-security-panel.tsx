"use client";

import React, { useState } from "react";
import { Eye, EyeOff, KeyRound, Loader2, LogOut, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AccountSecurityPanel() {
  const { user, expiresAt, logout } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  if (!user) return null;

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!currentPassword || !newPassword) {
      setFeedback({ type: "error", text: "Fill in both current and new passwords." });
      return;
    }
    if (newPassword.length < 8) {
      setFeedback({ type: "error", text: "New password must be at least 8 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: "error", text: "New passwords do not match." });
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/v1/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Failed to update password." });
        toast.error(data.error || "Failed to update password.");
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setFeedback({
        type: "success",
        text: data.message || "Password updated.",
      });
      toast.success("Password updated.");
    } catch {
      setFeedback({ type: "error", text: "Could not contact auth server." });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="rounded-lg border border-[#E8E5DE] bg-white p-6 space-y-5">
      <div className="flex flex-col justify-between gap-3 border-b border-[#E8E5DE] pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-[#53664D]" />
            <h2 className="text-base font-semibold text-[#272727]">
              Account &amp; session security
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#686761]">
            Signed in as <strong className="text-[#272727]">{user.name}</strong> ({user.email}) · Role:{" "}
            <span className="rounded bg-[#EAE5F4] px-1.5 py-0.5 text-[11px] font-medium text-[#786494]">
              {user.role}
            </span>
          </p>
          {expiresAt && (
            <p className="mt-1 text-[11px] text-[#8B8982]">
              Session expires: {new Date(expiresAt).toLocaleString()}
            </p>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setLogoutOpen(true)}
          className="h-9 gap-1.5 rounded-md border-[#E8CDD3] bg-[#F4E2E6]/50 px-3.5 text-xs font-medium text-[#A65F75] hover:bg-[#F4E2E6]"
        >
          <LogOut className="size-3.5" />
          Sign out
        </Button>
      </div>

      <form onSubmit={handleChangePassword} className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#272727]">
            Change password
          </h3>
          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1 text-xs text-[#686761] hover:text-[#272727]"
          >
            {showPasswords ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            {showPasswords ? "Hide" : "Show"}
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-md border p-3 text-xs ${
              feedback.type === "success"
                ? "border-[#D3DEC8] bg-[#E4EBDD] text-[#53664D]"
                : "border-[#E8CDD3] bg-[#F4E2E6] text-[#A65F75]"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="cp-current" className="text-xs font-medium">
              Current password
            </Label>
            <Input
              id="cp-current"
              type={showPasswords ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-9 rounded-md border-[#E8E5DE] bg-white"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cp-new" className="text-xs font-medium">
              New password (min 8 chars)
            </Label>
            <Input
              id="cp-new"
              type={showPasswords ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-9 rounded-md border-[#E8E5DE] bg-white"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cp-confirm" className="text-xs font-medium">
              Confirm new password
            </Label>
            <Input
              id="cp-confirm"
              type={showPasswords ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="h-9 rounded-md border-[#E8E5DE] bg-white"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={isSaving}
            className="h-9 gap-1.5 rounded-md bg-[#272727] px-4 text-xs font-medium text-white hover:bg-[#3B3B38]"
          >
            {isSaving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <KeyRound className="size-3.5" />
            )}
            Update password
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="Sign out of Flowdesk?"
        description="Your server session will be ended and you will return to the sign-in screen. Local posts, clients, and media assets remain safely preserved."
        confirmLabel="Sign out"
        destructive={false}
        onConfirm={() => void logout()}
      />
    </section>
  );
}
