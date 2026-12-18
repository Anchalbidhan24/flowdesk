"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Copy, KeyRound, Plus, UserCheck, UserX, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { useStudio } from "@/components/providers/studio-provider";
import type { AuthUser, UserRole } from "@/lib/auth/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function TeamAccessPanel() {
  const { user: currentUser } = useAuth();
  const { clients } = useStudio();

  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("Team Member");
  const [authProvider, setAuthProvider] = useState<"local" | "firebase">("local");
  const [password, setPassword] = useState("");
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [issuedResetUrl, setIssuedResetUrl] = useState<{
    email: string;
    url: string;
    expiresAt: string;
  } | null>(null);

  const activeClients = clients.filter((c) => !c.archived);

  const loadUsers = useCallback(async () => {
    if (currentUser?.role !== "Super Admin") {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch("/api/v1/users", {
        cache: "no-store",
        credentials: "include",
      });
      if (res.ok) {
        const data = (await res.json()) as { users: AuthUser[] };
        setUsers(data.users ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [currentUser?.role]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  if (currentUser?.role !== "Super Admin") {
    return null;
  }

  const toggleCreateClient = (cid: string) => {
    setSelectedClientIds((prev) => {
      if (role === "Client") return [cid];
      return prev.includes(cid) ? prev.filter((id) => id !== cid) : [...prev, cid];
    });
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error("Provide both name and email address.");
      return;
    }
    if (authProvider === "local" && password.length < 8) {
      toast.error("Provide an initial password (min 8 chars) for local password accounts.");
      return;
    }
    if (role === "Client" && selectedClientIds.length !== 1) {
      toast.error("Select exactly one client workspace for a Client user.");
      return;
    }

    const res = await fetch("/api/v1/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim(),
        role,
        authProvider,
        ...(authProvider === "local" ? { password } : {}),
        assignedClientIds: role === "Super Admin" ? [] : selectedClientIds,
      }),
    });
    const data = (await res.json()) as { error?: string; user?: AuthUser };
    if (!res.ok) {
      toast.error(data.error || "Could not create user.");
      return;
    }

    setName("");
    setEmail("");
    setPassword("");
    setSelectedClientIds([]);
    toast.success(`Created ${data.user?.role} account for ${data.user?.email}.`);
    await loadUsers();
  };

  const handleToggleUserClient = async (target: AuthUser, cid: string) => {
    const nextClients =
      target.role === "Client"
        ? [cid]
        : target.assignedClientIds.includes(cid)
        ? target.assignedClientIds.filter((id) => id !== cid)
        : [...target.assignedClientIds, cid];

    const res = await fetch(`/api/v1/users/${target.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ assignedClientIds: nextClients }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast.error(data.error || "Failed to update client assignment.");
      return;
    }
    toast.success(`Updated client access for ${target.name}.`);
    await loadUsers();
  };

  const handleToggleActive = async (target: AuthUser) => {
    const res = await fetch(`/api/v1/users/${target.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ active: !target.active }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast.error(data.error || "Failed to update user status.");
      return;
    }
    toast.success(
      target.active
        ? `Deactivated ${target.email} and revoked active sessions.`
        : `Reactivated ${target.email}.`
    );
    await loadUsers();
  };

  const handleIssueResetLink = async (target: AuthUser) => {
    const res = await fetch(`/api/v1/users/${target.id}/reset-token`, {
      method: "POST",
      credentials: "include",
    });
    const data = (await res.json()) as {
      error?: string;
      email?: string;
      resetUrl?: string;
      expiresAt?: string;
    };
    if (!res.ok || !data.resetUrl) {
      toast.error(data.error || "Failed to issue reset token.");
      return;
    }
    setIssuedResetUrl({
      email: data.email || target.email,
      url: data.resetUrl,
      expiresAt: data.expiresAt || "",
    });
    toast.success(`Generated 15-minute reset link for ${target.email}.`);
  };

  return (
    <section className="rounded-lg border border-[#E8E5DE] bg-white p-6 space-y-5">
      <div className="flex items-center gap-2 border-b border-[#E8E5DE] pb-4">
        <Users className="size-4 text-[#786494]" />
        <div>
          <h2 className="text-base font-semibold text-[#272727]">
            Team &amp; client portal access (Super Admin)
          </h2>
          <p className="text-xs text-[#686761]">
            Manage MongoDB-backed user roles, client workspace assignments,
            account activation, and one-time password reset links.
          </p>
        </div>
      </div>

      {issuedResetUrl && (
        <div className="rounded-md border border-[#E6DAC5] bg-[#F1E8D9] p-3.5 text-xs text-[#806746] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold">
              One-time reset link for {issuedResetUrl.email} (expires{" "}
              {new Date(issuedResetUrl.expiresAt).toLocaleTimeString()})
            </span>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={async () => {
                await navigator.clipboard.writeText(issuedResetUrl.url);
                toast.success("Copied reset link.");
              }}
              className="gap-1 rounded border-[#E6DAC5] bg-white text-[#272727]"
            >
              <Copy className="size-3" />
              Copy link
            </Button>
          </div>
          <p className="break-all font-mono text-[11px] text-[#272727]">
            {issuedResetUrl.url}
          </p>
        </div>
      )}

      {/* Existing Users */}
      {loading ? (
        <p className="text-xs text-[#686761]">Loading users...</p>
      ) : (
        <div className="divide-y divide-[#E8E5DE] rounded-md border border-[#E8E5DE]">
          {users.map((u) => (
            <div key={u.id} className="space-y-3 p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#272727]">
                      {u.name}
                    </span>
                    <span className="rounded bg-[#EAE5F4] px-2 py-0.5 text-[11px] font-medium text-[#786494]">
                      {u.role}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                        u.active
                          ? "bg-[#E4EBDD] text-[#53664D]"
                          : "bg-[#F4E2E6] text-[#A65F75]"
                      }`}
                    >
                      {u.active ? "Active" : "Deactivated"}
                    </span>
                    {(u.firebaseLinked || u.authProvider === "firebase") && (
                      <span className="rounded bg-[#F1E8D9] px-2 py-0.5 text-[11px] font-medium text-[#806746]">
                        {u.firebaseLinked ? "Firebase Linked" : "Firebase Invite"}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#686761]">{u.email}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => void handleIssueResetLink(u)}
                    disabled={!u.active}
                    className="h-7 gap-1 rounded border-[#E8E5DE] bg-white text-xs text-[#272727]"
                  >
                    <KeyRound className="size-3" />
                    Reset link
                  </Button>
                  {u.id !== currentUser.id && (
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => void handleToggleActive(u)}
                      className="h-7 gap-1 rounded border-[#E8E5DE] bg-white text-xs text-[#272727]"
                    >
                      {u.active ? (
                        <>
                          <UserX className="size-3" />
                          Deactivate
                        </>
                      ) : (
                        <>
                          <UserCheck className="size-3" />
                          Activate
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>

              {u.role !== "Super Admin" && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-[#686761]">
                    {u.role === "Client"
                      ? "Assigned client portal:"
                      : "Assigned client workspaces:"}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeClients.map((c) => {
                      const assigned = u.assignedClientIds.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => void handleToggleUserClient(u, c.id)}
                          className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                            assigned
                              ? "border-[#272727] bg-[#272727] text-white"
                              : "border-[#E8E5DE] bg-[#F8F7F4] text-[#686761] hover:bg-[#EFEEE9]"
                          }`}
                        >
                          {c.brandName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create New User Form */}
      <form
        onSubmit={handleCreateUser}
        className="space-y-4 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4"
      >
        <p className="text-xs font-semibold text-[#272727]">
          Invite / add workspace user
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1">
            <Label className="text-[11px] font-medium">Full name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Samira Kapoor"
              className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] font-medium">Email</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="samira@agency.com"
              className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] font-medium">Role</Label>
            <Select
              value={role}
              onValueChange={(v) => {
                const next = (v ?? "Team Member") as UserRole;
                setRole(next);
                if (next === "Client" && selectedClientIds.length > 1) {
                  setSelectedClientIds([selectedClientIds[0]]);
                }
              }}
            >
              <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                <SelectItem value="Super Admin">Super Admin</SelectItem>
                <SelectItem value="Team Member">Team Member</SelectItem>
                <SelectItem value="Client">Client</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] font-medium">Auth method</Label>
            <Select
              value={authProvider}
              onValueChange={(v) =>
                setAuthProvider((v ?? "local") as "local" | "firebase")
              }
            >
              <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                <SelectItem value="local">Workspace Password</SelectItem>
                <SelectItem value="firebase">Firebase / Google</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] font-medium">
              {authProvider === "firebase" ? "Password (optional)" : "Initial password"}
            </Label>
            <Input
              type="password"
              disabled={authProvider === "firebase"}
              value={authProvider === "firebase" ? "" : password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={authProvider === "firebase" ? "Uses Google / Firebase" : "Min 8 chars"}
              className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
            />
          </div>
        </div>

        {role !== "Super Admin" && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-[#686761]">
              {role === "Client"
                ? "Select the single client brand for this Client Portal login:"
                : "Assign accessible client workspaces:"}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {activeClients.map((c) => {
                const checked = selectedClientIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleCreateClient(c.id)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                      checked
                        ? "border-[#272727] bg-[#272727] text-white"
                        : "border-[#E8E5DE] bg-white text-[#686761] hover:bg-[#EFEEE9]"
                    }`}
                  >
                    {c.brandName}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <Button
            type="submit"
            className="h-8 gap-1.5 rounded-md bg-[#272727] px-3.5 text-xs font-medium text-white hover:bg-[#3B3B38]"
          >
            <Plus className="size-3.5" />
            Create user account
          </Button>
        </div>
      </form>
    </section>
  );
}
