"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  Building2,
  Edit3,
  Grid2x2,
  List,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import { useAuth } from "@/components/providers/auth-provider";
import type { Client, ClientStatus } from "@/types/socialpilot";
import { getClientDeletionImpact } from "@/lib/data-access";
import { formatReadableDate } from "@/lib/formatters";
import {
  ClientAvatar,
  ClientStatusBadge,
  DemoBadge,
} from "@/components/shared/platform-badge";
import { ClientFormDialog } from "@/components/clients/client-form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function ClientsView() {
  const router = useRouter();
  const { user: authUser } = useAuth();
  const isAdmin = authUser?.role === "Super Admin";
  const {
    clients,
    accounts,
    posts,
    campaigns,
    tasks,
    mediaAssets,
    clientNotes,
    archiveClient,
    restoreClient,
    deleteClient,
    setSelectedClientId,
  } = useStudio();

  const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [archiveTab, setArchiveTab] = useState<"active" | "archived">("active");
  const [statusFilter, setStatusFilter] = useState<ClientStatus | "all">("all");
  const [industryFilter, setIndustryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);

  const industries = useMemo(
    () =>
      Array.from(new Set(clients.map((c) => c.industry).filter(Boolean))).sort(),
    [clients]
  );

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clients.filter((c) => {
      if (archiveTab === "active" && c.archived) return false;
      if (archiveTab === "archived" && !c.archived) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (industryFilter !== "all" && c.industry !== industryFilter) return false;
      if (
        q &&
        !c.brandName.toLowerCase().includes(q) &&
        !c.industry.toLowerCase().includes(q) &&
        !c.contactName.toLowerCase().includes(q) &&
        !c.servicesProvided.some((s) => s.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [clients, archiveTab, statusFilter, industryFilter, searchQuery]);

  const deletionImpact = useMemo(() => {
    if (!deleteTarget) return null;
    return getClientDeletionImpact(deleteTarget.id, {
      accounts,
      posts,
      campaigns,
      tasks,
      mediaAssets,
      clientNotes,
    });
  }, [deleteTarget, accounts, posts, campaigns, tasks, mediaAssets, clientNotes]);

  const activeCount = clients.filter((c) => !c.archived).length;
  const archivedCount = clients.filter((c) => c.archived).length;

  return (
    <div className="space-y-6">
      {/* Compact Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#E8E5DE] pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-xs text-[#686761]">
            {activeCount} active workspace{activeCount === 1 ? "" : "s"} ·{" "}
            {archivedCount} archived
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#272727]">
            Clients
          </h2>
        </div>

        {isAdmin && (
          <Button
            type="button"
            onClick={() => {
              setEditingClient(null);
              setFormOpen(true);
            }}
            className="h-8 gap-1.5 rounded-md bg-[#272727] px-3 text-xs font-medium text-white hover:bg-[#3B3B38]"
          >
            <Plus className="size-3.5" />
            Add client
          </Button>
        )}
      </header>

      {/* Filters & View Switcher */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-0.5">
            <button
              type="button"
              onClick={() => setArchiveTab("active")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                archiveTab === "active"
                  ? "bg-white text-[#272727] shadow-2xs"
                  : "text-[#686761] hover:text-[#272727]"
              }`}
            >
              Active ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setArchiveTab("archived")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                archiveTab === "archived"
                  ? "bg-white text-[#272727] shadow-2xs"
                  : "text-[#686761] hover:text-[#272727]"
              }`}
            >
              Archived ({archivedCount})
            </button>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#8B8982]" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search brand, contact, niche..."
              className="h-8 rounded-md border-[#E8E5DE] bg-white pl-8 text-xs"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(v) =>
              setStatusFilter((v ?? "all") as ClientStatus | "all")
            }
          >
            <SelectTrigger className="h-8 w-36 rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
              <SelectItem value="all">All statuses</SelectItem>
              {(
                ["Lead", "Onboarding", "Active", "Paused", "Completed"] as ClientStatus[]
              ).map((st) => (
                <SelectItem key={st} value={st}>
                  {st}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={industryFilter}
            onValueChange={(v) => setIndustryFilter(v ?? "all")}
          >
            <SelectTrigger className="h-8 w-44 rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue placeholder="All industries" />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
              <SelectItem value="all">All industries</SelectItem>
              {industries.map((ind) => (
                <SelectItem key={ind} value={ind}>
                  {ind}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-0.5 self-start rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-0.5 lg:self-auto">
          <button
            type="button"
            aria-label="Card view"
            onClick={() => setViewMode("card")}
            className={`rounded p-1.5 ${
              viewMode === "card"
                ? "bg-white text-[#272727] shadow-2xs"
                : "text-[#686761]"
            }`}
          >
            <Grid2x2 className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Table view"
            onClick={() => setViewMode("table")}
            className={`rounded p-1.5 ${
              viewMode === "table"
                ? "bg-white text-[#272727] shadow-2xs"
                : "text-[#686761]"
            }`}
          >
            <List className="size-3.5" />
          </button>
        </div>
      </section>

      {/* Clients List */}
      {filteredClients.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#E8E5DE] bg-white px-6 py-10 text-center">
          <Building2 className="mx-auto size-6 text-[#8B8982]" />
          <p className="mt-2.5 text-sm font-medium text-[#272727]">
            {archiveTab === "archived"
              ? "No archived clients"
              : "Add your first client to get started."}
          </p>
          <p className="mt-1 text-xs text-[#686761]">
            {archiveTab === "archived"
              ? "Archived client records remain preserved here."
              : "Each client workspace keeps calendars, templates, media, and analytics isolated."}
          </p>
        </div>
      ) : viewMode === "card" ? (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredClients.map((client) => {
            const clientPosts = posts.filter((p) => p.clientId === client.id);
            const clientAccounts = accounts.filter(
              (a) => a.clientId === client.id
            );
            const openTasks = tasks.filter(
              (t) => t.clientId === client.id && t.status !== "Completed"
            ).length;
            const pendingReviews = clientPosts.filter(
              (p) => p.approval.status === "Pending Review"
            ).length;

            return (
              <div
                key={client.id}
                className="flex flex-col justify-between rounded-lg border border-[#E8E5DE] bg-white p-4 transition-colors hover:border-[#DDD9D0]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <ClientAvatar client={client} size="lg" />
                      <div className="min-w-0">
                        <Link
                          href={`/clients/${client.id}`}
                          onClick={() => setSelectedClientId(client.id)}
                          className="block truncate text-sm font-semibold text-[#272727] hover:underline"
                        >
                          {client.brandName}
                        </Link>
                        <p className="truncate text-xs text-[#686761]">
                          {client.industry} · {client.contactName}
                        </p>
                      </div>
                    </div>
                    <ClientStatusBadge status={client.status} />
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#686761]">
                    {client.brandDescription || "No brand description added yet."}
                  </p>

                  {client.servicesProvided.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {client.servicesProvided.slice(0, 3).map((srv) => (
                        <span
                          key={srv}
                          className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] text-[#686761]"
                        >
                          {srv}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-4 divide-x divide-[#E8E5DE] rounded-md border border-[#E8E5DE] bg-[#F8F7F4] py-2 text-center text-xs">
                    <div>
                      <p className="text-[10px] text-[#8B8982]">Accounts</p>
                      <p className="font-semibold text-[#272727] tabular-nums">
                        {clientAccounts.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#8B8982]">Posts</p>
                      <p className="font-semibold text-[#272727] tabular-nums">
                        {clientPosts.length}/{client.monthlyContentTarget}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#8B8982]">Approvals</p>
                      <p className="font-semibold text-[#272727] tabular-nums">
                        {pendingReviews}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#8B8982]">Tasks</p>
                      <p className="font-semibold text-[#272727] tabular-nums">
                        {openTasks}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E8E5DE] pt-3">
                  <Link
                    href={`/clients/${client.id}`}
                    onClick={() => setSelectedClientId(client.id)}
                  >
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 gap-1 rounded-md border-[#E8E5DE] bg-white px-2.5 text-xs font-medium text-[#272727] hover:bg-[#EFEEE9]"
                    >
                      Open workspace
                      <ArrowUpRight className="size-3.5" />
                    </Button>
                  </Link>

                  <div className="flex items-center gap-0.5">
                    {client.isDemo && <DemoBadge label="Demo" />}
                    {isAdmin && (
                      <>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${client.brandName}`}
                          onClick={() => {
                            setEditingClient(client);
                            setFormOpen(true);
                          }}
                          className="rounded-md text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                        >
                          <Edit3 className="size-3.5" />
                        </Button>
                        {client.archived ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Restore ${client.brandName}`}
                            onClick={() => {
                              restoreClient(client.id);
                              toast.success(`Restored "${client.brandName}".`);
                            }}
                            className="rounded-md text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                          >
                            <ArchiveRestore className="size-3.5" />
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Archive ${client.brandName}`}
                            onClick={() => {
                              archiveClient(client.id);
                              toast.success(
                                `Archived "${client.brandName}". All content and media remain preserved.`
                              );
                            }}
                            className="rounded-md text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                          >
                            <Archive className="size-3.5" />
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${client.brandName}`}
                          onClick={() => setDeleteTarget(client)}
                          className="rounded-md text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      ) : (
        <section className="overflow-hidden rounded-lg border border-[#E8E5DE] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8E5DE] bg-[#F8F7F4] text-[#686761]">
                  <th className="px-4 py-2.5 font-medium">Client</th>
                  <th className="px-4 py-2.5 font-medium">Industry</th>
                  <th className="px-4 py-2.5 font-medium">Contact</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Monthly target</th>
                  <th className="px-4 py-2.5 font-medium">Start date</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E5DE]">
                {filteredClients.map((client) => {
                  const postCount = posts.filter(
                    (p) => p.clientId === client.id
                  ).length;
                  return (
                    <tr key={client.id} className="hover:bg-[#F8F7F4]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <ClientAvatar client={client} size="sm" />
                          <div>
                            <Link
                              href={`/clients/${client.id}`}
                              onClick={() => setSelectedClientId(client.id)}
                              className="font-medium text-[#272727] hover:underline"
                            >
                              {client.brandName}
                            </Link>
                            {client.website && (
                              <p className="text-[11px] text-[#8B8982]">
                                {client.website}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#686761]">
                        {client.industry}
                      </td>
                      <td className="px-4 py-3 text-[#686761]">
                        <p className="text-[#272727]">{client.contactName}</p>
                        <p className="text-[11px] text-[#8B8982]">
                          {client.email || "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <ClientStatusBadge status={client.status} />
                      </td>
                      <td className="px-4 py-3 font-medium text-[#272727] tabular-nums">
                        {postCount} / {client.monthlyContentTarget}
                      </td>
                      <td className="px-4 py-3 text-[#686761]">
                        {formatReadableDate(client.startDate)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            onClick={() => {
                              setSelectedClientId(client.id);
                              router.push(`/clients/${client.id}`);
                            }}
                            className="rounded border-[#E8E5DE] bg-white text-[#272727]"
                          >
                            Open
                          </Button>
                          {isAdmin && (
                            <>
                              <Button
                                type="button"
                                size="icon-xs"
                                variant="ghost"
                                onClick={() => {
                                  setEditingClient(client);
                                  setFormOpen(true);
                                }}
                                className="text-[#686761] hover:text-[#272727]"
                              >
                                <Edit3 className="size-3.5" />
                              </Button>
                              <Button
                                type="button"
                                size="icon-xs"
                                variant="ghost"
                                onClick={() => setDeleteTarget(client)}
                                className="text-[#686761] hover:text-[#272727]"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ClientFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingClient={editingClient}
        onCreated={(created) => router.push(`/clients/${created.id}`)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={
          deleteTarget
            ? `Permanently Delete "${deleteTarget.brandName}"?`
            : "Delete Client?"
        }
        description={
          deleteTarget && deletionImpact
            ? `This will permanently delete "${deleteTarget.brandName}" along with ${deletionImpact.posts} post(s), ${deletionImpact.accounts} social account(s), ${deletionImpact.campaigns} campaign(s), ${deletionImpact.tasks} task(s), ${deletionImpact.mediaAssets} client-owned media file(s), and ${deletionImpact.notes} note(s). Workspace-shared media remains safe. Consider archiving instead if you want to keep records.`
            : ""
        }
        confirmLabel="Delete Client & Related Data"
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteClient(deleteTarget.id);
            toast.success(`Deleted "${deleteTarget.brandName}" and its records.`);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
