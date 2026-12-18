"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  CheckCircle2,
  Edit3,
  Eye,
  Info,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import {
  accountFormSchema,
  type AccountFormValues,
} from "@/lib/schemas";
import { PLATFORM_LIST, PLATFORM_MAP } from "@/lib/platforms";
import type {
  ConnectionStatus,
  PlatformId,
  SocialAccount,
} from "@/types/socialpilot";
import {
  ClientAvatar,
  ConnectionStatusBadge,
  DemoBadge,
  PlatformIcon,
} from "@/components/shared/platform-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCompactNumber, formatReadableDate } from "@/lib/formatters";

export function AccountsView({
  lockedClientId,
}: {
  lockedClientId?: string;
} = {}) {
  const {
    clients,
    accounts,
    selectedClientId,
    addAccount,
    updateAccount,
    deleteAccount,
  } = useStudio();

  const activeClients = useMemo(
    () => clients.filter((c) => !c.archived),
    [clients]
  );

  const [clientFilter, setClientFilter] = useState<string>(
    lockedClientId ?? selectedClientId
  );
  const [platformFilter, setPlatformFilter] = useState<PlatformId | "all">(
    "all"
  );
  const [statusFilter, setStatusFilter] = useState<ConnectionStatus | "all">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<SocialAccount | null>(
    null
  );
  const [detailAccount, setDetailAccount] = useState<SocialAccount | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<SocialAccount | null>(null);
  const [integrationInfoOpen, setIntegrationInfoOpen] = useState(false);

  useEffect(() => {
    setClientFilter(lockedClientId ?? selectedClientId);
  }, [lockedClientId, selectedClientId]);

  const fallbackClientId =
    lockedClientId ??
    (clientFilter !== "all" ? clientFilter : activeClients[0]?.id ?? "");

  const form = useForm<AccountFormValues>({
    resolver: zodResolver(accountFormSchema),
    defaultValues: {
      clientId: fallbackClientId,
      platform: "instagram",
      accountName: "",
      handle: "",
      connectionStatus: "Demo Connected",
      followersCount: 1200,
      category: "Brand Channel",
      bio: "",
    },
  });

  const openCreateModal = () => {
    setEditingAccount(null);
    form.reset({
      clientId: fallbackClientId,
      platform: "instagram",
      accountName: "",
      handle: "",
      connectionStatus: "Demo Connected",
      followersCount: 1500,
      category: "Brand Channel",
      bio: "",
    });
    setFormOpen(true);
  };

  const openEditModal = (account: SocialAccount) => {
    setEditingAccount(account);
    form.reset({
      clientId: account.clientId,
      platform: account.platform,
      accountName: account.accountName,
      handle: account.handle,
      connectionStatus: account.connectionStatus,
      followersCount: account.followersCount,
      category: account.category,
      bio: account.bio,
    });
    setFormOpen(true);
  };

  const onSubmit = (values: AccountFormValues) => {
    if (editingAccount) {
      updateAccount(editingAccount.id, values);
      toast.success(`Updated demo account "${values.accountName}".`);
    } else {
      addAccount(values);
      toast.success(`Added demo ${PLATFORM_MAP[values.platform].name} account.`);
    }
    setFormOpen(false);
  };

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (clientFilter !== "all" && acc.clientId !== clientFilter) {
        return false;
      }
      if (platformFilter !== "all" && acc.platform !== platformFilter) {
        return false;
      }
      if (statusFilter !== "all" && acc.connectionStatus !== statusFilter) {
        return false;
      }
      if (
        q &&
        !acc.accountName.toLowerCase().includes(q) &&
        !acc.handle.toLowerCase().includes(q) &&
        !acc.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [accounts, clientFilter, platformFilter, statusFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-[#E8E5DE] pb-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs text-[#686761]">
            Demo client profiles · zero client-side OAuth tokens stored
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#272727]">
            Social accounts
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setIntegrationInfoOpen(true)}
            className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
          >
            <Info className="size-3.5" />
            API architecture
          </Button>
          <Button
            type="button"
            onClick={openCreateModal}
            className="h-8 gap-1.5 rounded-md bg-[#272727] px-3 text-xs font-medium text-white hover:bg-[#3B3B38]"
          >
            <Plus className="size-3.5" />
            Add demo account
          </Button>
        </div>
      </header>

      {/* Filters */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#8B8982]" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search accounts or handles..."
              className="h-8 rounded-md border-[#E8E5DE] bg-white pl-8 text-xs"
            />
          </div>

          {!lockedClientId && (
            <Select
              value={clientFilter}
              onValueChange={(v) => setClientFilter(v ?? "all")}
            >
              <SelectTrigger className="h-8 w-44 rounded-md border-[#E8E5DE] bg-white text-xs">
                <SelectValue placeholder="All clients" />
              </SelectTrigger>
              <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                <SelectItem value="all">All clients</SelectItem>
                {activeClients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.brandName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select
            value={platformFilter}
            onValueChange={(v) =>
              setPlatformFilter((v ?? "all") as PlatformId | "all")
            }
          >
            <SelectTrigger className="h-8 w-36 rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue placeholder="All platforms" />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
              <SelectItem value="all">All platforms</SelectItem>
              {PLATFORM_LIST.map((pl) => (
                <SelectItem key={pl.id} value={pl.id}>
                  {pl.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(v) =>
              setStatusFilter((v ?? "all") as ConnectionStatus | "all")
            }
          >
            <SelectTrigger className="h-8 w-40 rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="Demo Connected">Demo Connected</SelectItem>
              <SelectItem value="Needs Attention">Needs Attention</SelectItem>
              <SelectItem value="Disconnected">Disconnected</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>

      {/* Account Cards */}
      {filteredAccounts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#E8E5DE] bg-white p-10 text-center">
          <p className="text-sm font-medium text-[#272727]">
            No social accounts in this view
          </p>
          <Button
            type="button"
            onClick={openCreateModal}
            className="mt-4 h-8 rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]"
          >
            Add demo account
          </Button>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredAccounts.map((acc) => {
            const meta = PLATFORM_MAP[acc.platform];
            const ownerClient = clients.find((c) => c.id === acc.clientId);
            return (
              <div
                key={acc.id}
                className="flex flex-col justify-between rounded-lg border border-[#E8E5DE] bg-white p-4 transition-colors hover:border-[#DDD9D0]"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <Link
                      href={`/clients/${acc.clientId}`}
                      className="inline-flex items-center gap-1.5 rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-[#272727]"
                    >
                      <ClientAvatar client={ownerClient} size="xs" />
                      <span>{ownerClient?.brandName ?? "Unknown client"}</span>
                    </Link>
                    <ConnectionStatusBadge status={acc.connectionStatus} />
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-[#E8E5DE] bg-[#F8F7F4] text-[#272727]">
                      <PlatformIcon platform={acc.platform} className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#272727]">
                        {acc.accountName}
                      </h3>
                      <p className="truncate text-xs text-[#686761]">
                        {acc.handle} · {meta.name}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#686761]">
                    {acc.bio || "No bio added for this demo profile yet."}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-2.5 text-xs">
                    <div>
                      <span className="text-[11px] text-[#8B8982]">
                        Demo audience
                      </span>
                      <p className="font-semibold text-[#272727] tabular-nums">
                        {formatCompactNumber(acc.followersCount)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#8B8982]">
                        Last activity
                      </span>
                      <p className="truncate font-medium text-[#272727]">
                        {acc.lastActivity}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E8E5DE] pt-3">
                  <DemoBadge label="Demo" />
                  <div className="flex items-center gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setDetailAccount(acc)}
                      className="rounded-md text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                    >
                      <Eye className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openEditModal(acc)}
                      className="rounded-md text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                    >
                      <Edit3 className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setDeleteTarget(acc)}
                      className="rounded-md text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Add / Edit Account Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-[#272727]">
              {editingAccount ? "Edit demo account" : "Add demo account"}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#686761]">
              Associate this simulated profile with a specific client workspace.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4 pt-2"
          >
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Client *</Label>
              <Select
                value={form.watch("clientId")}
                onValueChange={(v) =>
                  form.setValue("clientId", v ?? fallbackClientId)
                }
                disabled={Boolean(lockedClientId)}
              >
                <SelectTrigger className="h-8 w-full rounded-md border-[#E8E5DE]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  {activeClients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.brandName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Platform</Label>
                <Select
                  value={form.watch("platform")}
                  onValueChange={(v) =>
                    form.setValue("platform", (v ?? "instagram") as PlatformId)
                  }
                >
                  <SelectTrigger className="h-8 w-full rounded-md border-[#E8E5DE]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                    {PLATFORM_LIST.map((pl) => (
                      <SelectItem key={pl.id} value={pl.id}>
                        {pl.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Demo status</Label>
                <Select
                  value={form.watch("connectionStatus")}
                  onValueChange={(v) =>
                    form.setValue(
                      "connectionStatus",
                      (v ?? "Demo Connected") as ConnectionStatus
                    )
                  }
                >
                  <SelectTrigger className="h-8 w-full rounded-md border-[#E8E5DE]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                    <SelectItem value="Demo Connected">
                      Demo Connected
                    </SelectItem>
                    <SelectItem value="Needs Attention">
                      Needs Attention
                    </SelectItem>
                    <SelectItem value="Disconnected">Disconnected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="acc-name" className="text-xs font-medium">
                  Account name
                </Label>
                <Input
                  id="acc-name"
                  className="h-8 rounded-md border-[#E8E5DE]"
                  {...form.register("accountName")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="acc-handle" className="text-xs font-medium">
                  Handle
                </Label>
                <Input
                  id="acc-handle"
                  className="h-8 rounded-md border-[#E8E5DE]"
                  {...form.register("handle")}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="acc-followers" className="text-xs font-medium">
                  Simulated followers
                </Label>
                <Input
                  id="acc-followers"
                  type="number"
                  min={0}
                  className="h-8 rounded-md border-[#E8E5DE]"
                  {...form.register("followersCount")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="acc-category" className="text-xs font-medium">
                  Category
                </Label>
                <Input
                  id="acc-category"
                  className="h-8 rounded-md border-[#E8E5DE]"
                  {...form.register("category")}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="acc-bio" className="text-xs font-medium">
                Bio / notes
              </Label>
              <Textarea
                id="acc-bio"
                rows={2}
                className="rounded-md border-[#E8E5DE]"
                {...form.register("bio")}
              />
            </div>

            <DialogFooter className="rounded-b-lg border-t border-[#E8E5DE] bg-[#F8F7F4]">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
                className="rounded-md border-[#E8E5DE]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-md bg-[#272727] text-white hover:bg-[#3B3B38]"
              >
                {editingAccount ? "Save changes" : "Create account"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Account Details Modal */}
      <Dialog
        open={Boolean(detailAccount)}
        onOpenChange={(open) => !open && setDetailAccount(null)}
      >
        <DialogContent className="rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-md">
          {detailAccount && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base font-semibold text-[#272727]">
                  {detailAccount.accountName}
                </DialogTitle>
                <DialogDescription className="text-xs text-[#686761]">
                  {detailAccount.handle} ·{" "}
                  {PLATFORM_MAP[detailAccount.platform].name}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2.5 py-2 text-xs">
                <div className="flex items-center justify-between rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3">
                  <span className="text-[#686761]">Client workspace</span>
                  <span className="font-semibold text-[#272727]">
                    {clients.find((c) => c.id === detailAccount.clientId)
                      ?.brandName ?? "Unknown"}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3">
                  <span className="text-[#686761]">Created</span>
                  <span className="font-semibold text-[#272727]">
                    {formatReadableDate(detailAccount.createdAt)}
                  </span>
                </div>
                <div className="rounded-md border border-[#E8E5DE] bg-white p-3">
                  <p className="font-semibold text-[#272727]">
                    {PLATFORM_MAP[detailAccount.platform].officialApiName}
                  </p>
                  <p className="mt-1 text-[#686761]">
                    {PLATFORM_MAP[detailAccount.platform].oauthRequiredNote}
                  </p>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* API Integration Architecture */}
      <Dialog
        open={integrationInfoOpen}
        onOpenChange={setIntegrationInfoOpen}
      >
        <DialogContent className="rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-[#272727]">
              Official platform integration architecture
            </DialogTitle>
            <DialogDescription className="text-xs text-[#686761]">
              How Flowdesk separates local demo planning from server-side
              OAuth integrations.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs leading-relaxed text-[#686761]">
            <div className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3.5 text-[#272727]">
              <p className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="size-4" />
                Security guarantee
              </p>
              <p className="mt-1 text-[#686761]">
                OAuth client secrets and bearer access tokens belong strictly in
                encrypted server-side storage or HTTP-only sessions, never
                inside browser localStorage.
              </p>
            </div>
          </div>
          <DialogFooter className="rounded-b-lg border-t border-[#E8E5DE] bg-[#F8F7F4]">
            <Button
              type="button"
              onClick={() => setIntegrationInfoOpen(false)}
              className="rounded-md bg-[#272727] text-white hover:bg-[#3B3B38]"
            >
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Remove Demo Account?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.accountName}" (${deleteTarget.handle})?`
            : ""
        }
        confirmLabel="Remove Account"
        onConfirm={() => {
          if (deleteTarget) {
            deleteAccount(deleteTarget.id);
            toast.success(`Removed "${deleteTarget.accountName}".`);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
