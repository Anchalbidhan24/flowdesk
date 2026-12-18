"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Copy,
  Edit3,
  FilePlus2,
  Globe,
  Mail,
  Megaphone,
  Phone,
  Plus,
  Search,
  Send,
  ShieldCheck,
  StickyNote,
  Trash2,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import type {
  ApprovalStatus,
  Campaign,
  ClientNote,
  Post,
  PostStatus,
  Task,
} from "@/types/socialpilot";
import { formatReadableDate, formatRelativeTime } from "@/lib/formatters";
import { isTaskOverdue } from "@/lib/data-access";
import {
  ApprovalBadge,
  CampaignStatusBadge,
  ClientAvatar,
  ClientStatusBadge,
  DemoBadge,
  PlatformBadge,
  StatusBadge,
  TaskPriorityBadge,
  TaskStatusBadge,
} from "@/components/shared/platform-badge";
import { ClientFormDialog } from "@/components/clients/client-form-dialog";
import { BrandKitEditor } from "@/components/clients/brand-kit-editor";
import { ApprovalDialog } from "@/components/shared/approval-dialog";
import { DuplicatePostDialog } from "@/components/shared/duplicate-post-dialog";
import { TaskFormDialog } from "@/components/tasks/task-form-dialog";
import { CampaignFormDialog } from "@/components/campaigns/campaign-form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { CalendarView } from "@/components/calendar/calendar-view";
import { AccountsView } from "@/components/accounts/accounts-view";
import { MediaLibraryView } from "@/components/media/media-library-view";
import { AnalyticsView } from "@/components/analytics/analytics-view";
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

type WorkspaceTab =
  | "overview"
  | "content"
  | "calendar"
  | "accounts"
  | "media"
  | "tasks"
  | "campaigns"
  | "analytics"
  | "brand-kit"
  | "notes"
  | "approvals";

const TABS: { id: WorkspaceTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "content", label: "Content" },
  { id: "calendar", label: "Calendar" },
  { id: "accounts", label: "Social Accounts" },
  { id: "media", label: "Media" },
  { id: "tasks", label: "Tasks" },
  { id: "campaigns", label: "Campaigns" },
  { id: "analytics", label: "Analytics" },
  { id: "brand-kit", label: "Brand Kit" },
  { id: "notes", label: "Notes" },
  { id: "approvals", label: "Approvals" },
];

export function ClientWorkspaceView({ clientId }: { clientId: string }) {
  const router = useRouter();
  const {
    clients,
    posts,
    accounts,
    tasks,
    campaigns,
    clientNotes,
    activities,
    setSelectedClientId,
    updatePost,
    deletePost,
    submitPostForApproval,
    updateTask,
    deleteTask,
    addClientNote,
    updateClientNote,
    deleteClientNote,
  } = useStudio();

  const client = clients.find((c) => c.id === clientId);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");
  const [editClientOpen, setEditClientOpen] = useState(false);

  // Content filters
  const [contentSearch, setContentSearch] = useState("");
  const [contentStatus, setContentStatus] = useState<PostStatus | "all">("all");
  const [contentApproval, setContentApproval] = useState<
    ApprovalStatus | "all"
  >("all");

  // Modals
  const [approvalPost, setApprovalPost] = useState<Post | null>(null);
  const [duplicateTarget, setDuplicateTarget] = useState<Post | null>(null);
  const [deletePostTarget, setDeletePostTarget] = useState<Post | null>(null);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteTaskTarget, setDeleteTaskTarget] = useState<Task | null>(null);
  const [campaignDialogOpen, setCampaignDialogOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);

  // Notes state
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<ClientNote | null>(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteCategory, setNoteCategory] =
    useState<ClientNote["category"]>("Internal");
  const [noteContent, setNoteContent] = useState("");

  useEffect(() => {
    if (client) {
      setSelectedClientId(client.id);
    }
  }, [client, setSelectedClientId]);

  const clientPosts = useMemo(
    () => posts.filter((p) => p.clientId === clientId),
    [posts, clientId]
  );
  const clientAccounts = useMemo(
    () => accounts.filter((a) => a.clientId === clientId),
    [accounts, clientId]
  );
  const clientTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.clientId === clientId)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [tasks, clientId]
  );
  const clientCampaigns = useMemo(
    () => campaigns.filter((c) => c.clientId === clientId),
    [campaigns, clientId]
  );
  const notesForClient = useMemo(
    () => clientNotes.filter((n) => n.clientId === clientId),
    [clientNotes, clientId]
  );
  const clientActivities = useMemo(
    () => activities.filter((a) => a.clientId === clientId),
    [activities, clientId]
  );

  const filteredContent = useMemo(() => {
    const q = contentSearch.trim().toLowerCase();
    return clientPosts.filter((p) => {
      if (contentStatus !== "all" && p.status !== contentStatus) return false;
      if (contentApproval !== "all" && p.approval.status !== contentApproval) {
        return false;
      }
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.caption.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [clientPosts, contentSearch, contentStatus, contentApproval]);

  if (!client) {
    return (
      <div className="rounded-lg border border-[#E8E5DE] bg-white p-8 text-center">
        <p className="text-sm font-semibold text-[#272727]">
          Client workspace unavailable
        </p>
        <p className="mt-1 text-xs text-[#686761]">
          This client may have been deleted, the URL is outdated, or your account is not assigned to this workspace.
        </p>
        <Link href="/clients" className="mt-4 inline-block">
          <Button className="h-8 rounded-md bg-[#272727] text-xs text-white hover:bg-[#3B3B38]">
            Back to clients
          </Button>
        </Link>
      </div>
    );
  }

  const upcomingPosts = clientPosts
    .filter((p) => p.status === "Scheduled")
    .sort((a, b) =>
      `${a.scheduledDate}T${a.scheduledTime}`.localeCompare(
        `${b.scheduledDate}T${b.scheduledTime}`
      )
    );
  const pendingApprovals = clientPosts.filter(
    (p) => p.approval.status === "Pending Review"
  );
  const changesRequested = clientPosts.filter(
    (p) =>
      p.approval.status === "Changes Requested" ||
      p.approval.status === "Rejected"
  );
  const approvedPosts = clientPosts.filter(
    (p) => p.approval.status === "Approved"
  );
  const notSubmittedPosts = clientPosts.filter(
    (p) => p.approval.status === "Not Submitted"
  );
  const openTasks = clientTasks.filter((t) => t.status !== "Completed");

  const plannedOrPublishedCount = clientPosts.filter(
    (p) => p.status === "Scheduled" || p.status === "Published"
  ).length;
  const targetPct = Math.min(
    100,
    Math.round(
      (plannedOrPublishedCount / Math.max(1, client.monthlyContentTarget)) * 100
    )
  );

  const openNoteModal = (existing?: ClientNote) => {
    if (existing) {
      setEditingNote(existing);
      setNoteTitle(existing.title);
      setNoteCategory(existing.category);
      setNoteContent(existing.content);
    } else {
      setEditingNote(null);
      setNoteTitle("");
      setNoteCategory("Internal");
      setNoteContent("");
    }
    setNoteDialogOpen(true);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) {
      toast.error("Provide both a note title and content.");
      return;
    }
    if (editingNote) {
      updateClientNote(editingNote.id, {
        title: noteTitle.trim(),
        category: noteCategory,
        content: noteContent.trim(),
      });
      toast.success("Updated internal note.");
    } else {
      addClientNote({
        clientId: client.id,
        title: noteTitle.trim(),
        category: noteCategory,
        content: noteContent.trim(),
      });
      toast.success("Added internal note.");
    }
    setNoteDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2 text-xs">
        <Link
          href="/clients"
          className="inline-flex items-center gap-1.5 font-medium text-[#686761] hover:text-[#272727]"
        >
          <ArrowLeft className="size-3.5" />
          All clients
        </Link>
        {client.archived && (
          <span className="rounded border border-[#272727] bg-[#EFEEE9] px-2.5 py-0.5 font-medium text-[#272727]">
            Archived client
          </span>
        )}
      </div>

      {/* Dedicated Client Header */}
      <section className="rounded-lg border border-[#E8E5DE] bg-white p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3.5">
            <ClientAvatar client={client} size="lg" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold tracking-tight text-[#272727]">
                  {client.brandName}
                </h2>
                <ClientStatusBadge status={client.status} />
                <span className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-[#686761]">
                  {client.industry}
                </span>
                {client.isDemo && <DemoBadge label="Demo" />}
              </div>
              <p className="max-w-2xl text-xs text-[#686761]">
                {client.brandDescription}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-[#8B8982]">
                <span>Contact: {client.contactName}</span>
                {client.email && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="size-3" />
                    {client.email}
                  </span>
                )}
                {client.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="size-3" />
                    {client.phone}
                  </span>
                )}
                {client.website && (
                  <span className="inline-flex items-center gap-1">
                    <Globe className="size-3" />
                    {client.website}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/create?clientId=${client.id}`}>
              <Button className="h-8 gap-1.5 rounded-md bg-[#272727] px-3 text-xs font-medium text-white hover:bg-[#3B3B38]">
                <Plus className="size-3.5" />
                Create post
              </Button>
            </Link>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEditingTask(null);
                setTaskDialogOpen(true);
              }}
              className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
            >
              <Plus className="size-3.5" />
              Add task
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEditingCampaign(null);
                setCampaignDialogOpen(true);
              }}
              className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
            >
              <Megaphone className="size-3.5" />
              New campaign
            </Button>
            <Link href="/pipeline">
              <Button
                type="button"
                variant="outline"
                className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
              >
                Pipeline
              </Button>
            </Link>
            <Link href="/templates">
              <Button
                type="button"
                variant="outline"
                className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
              >
                Templates
              </Button>
            </Link>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditClientOpen(true)}
              className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
            >
              <Edit3 className="size-3.5" />
              Edit client
            </Button>
          </div>
        </div>

        {/* 11-Tab Navigation Strip */}
        <div className="mt-5 flex gap-1 overflow-x-auto border-t border-[#E8E5DE] pt-3">
          {TABS.map((t) => {
            const badge =
              t.id === "approvals" && pendingApprovals.length > 0
                ? pendingApprovals.length
                : t.id === "tasks" && openTasks.length > 0
                ? openTasks.length
                : null;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === t.id
                    ? "bg-[#EAE5F4] text-[#786494]"
                    : "border border-[#E8E5DE] bg-white text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                }`}
              >
                <span>{t.label}</span>
                {badge !== null && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${
                      activeTab === t.id
                        ? "bg-white/80 text-[#786494]"
                        : "bg-[#EFEEE9] text-[#272727]"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* TAB: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <section className="grid grid-cols-2 divide-y divide-[#E8E5DE] rounded-lg border border-[#E8E5DE] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-4">
              <p className="text-xs text-[#686761]">Monthly content target</p>
              <p className="mt-1 text-xl font-semibold text-[#272727] tabular-nums">
                {plannedOrPublishedCount} / {client.monthlyContentTarget}
              </p>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#EFEEE9]">
                <div
                  className="h-full bg-[#272727]"
                  style={{ width: `${targetPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-[#8B8982]">
                {targetPct}% scheduled or published
              </p>
            </div>

            <div className="p-4">
              <p className="text-xs text-[#686761]">Pending approvals</p>
              <p className="mt-1 text-xl font-semibold text-[#272727] tabular-nums">
                {pendingApprovals.length}
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("approvals")}
                className="mt-2.5 text-xs font-medium text-[#272727] hover:underline"
              >
                Review approval queue →
              </button>
            </div>

            <div className="p-4">
              <p className="text-xs text-[#686761]">Open tasks</p>
              <p className="mt-1 text-xl font-semibold text-[#272727] tabular-nums">
                {openTasks.length}
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("tasks")}
                className="mt-2.5 text-xs font-medium text-[#272727] hover:underline"
              >
                Manage client tasks →
              </button>
            </div>

            <div className="p-4">
              <p className="text-xs text-[#686761]">Social accounts</p>
              <p className="mt-1 text-xl font-semibold text-[#272727] tabular-nums">
                {clientAccounts.length}
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("accounts")}
                className="mt-2.5 text-xs font-medium text-[#272727] hover:underline"
              >
                View connected channels →
              </button>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-lg border border-[#E8E5DE] bg-white lg:col-span-5">
              <div className="flex items-center justify-between border-b border-[#E8E5DE] px-4 py-3">
                <h3 className="text-sm font-semibold text-[#272727]">
                  Upcoming posts
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab("content")}
                  className="text-xs font-medium text-[#686761] hover:text-[#272727]"
                >
                  All content
                </button>
              </div>
              {upcomingPosts.length === 0 ? (
                <p className="px-4 py-6 text-xs text-[#686761]">
                  No scheduled posts yet for {client.brandName}.
                </p>
              ) : (
                <div className="divide-y divide-[#E8E5DE]">
                  {upcomingPosts.slice(0, 4).map((post) => (
                    <Link
                      key={post.id}
                      href={`/create?edit=${post.id}`}
                      className="block px-4 py-3 hover:bg-[#F8F7F4]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-medium text-[#272727]">
                          {post.title}
                        </p>
                        <ApprovalBadge status={post.approval.status} />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#686761]">
                        <span>
                          {formatReadableDate(post.scheduledDate)} ·{" "}
                          {post.scheduledTime}
                        </span>
                        <div className="flex gap-1">
                          {post.platforms.slice(0, 2).map((pl) => (
                            <PlatformBadge key={pl} platform={pl} compact />
                          ))}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-[#E8E5DE] bg-white lg:col-span-4">
              <div className="flex items-center justify-between border-b border-[#E8E5DE] px-4 py-3">
                <h3 className="text-sm font-semibold text-[#272727]">
                  Open tasks
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab("tasks")}
                  className="text-xs font-medium text-[#686761] hover:text-[#272727]"
                >
                  View all
                </button>
              </div>
              {openTasks.length === 0 ? (
                <p className="px-4 py-6 text-xs text-[#686761]">
                  All tasks completed for {client.brandName}.
                </p>
              ) : (
                <div className="divide-y divide-[#E8E5DE]">
                  {openTasks.slice(0, 4).map((t) => (
                    <div
                      key={t.id}
                      className="flex items-start justify-between gap-2 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-[#272727]">
                          {t.title}
                        </p>
                        <p
                          className={`mt-0.5 text-[11px] ${
                            isTaskOverdue(t)
                              ? "font-semibold text-[#272727]"
                              : "text-[#686761]"
                          }`}
                        >
                          Due {formatReadableDate(t.dueDate)}
                          {isTaskOverdue(t) ? " (Overdue)" : ""}
                        </p>
                      </div>
                      <TaskPriorityBadge priority={t.priority} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-[#E8E5DE] bg-white p-4 lg:col-span-3">
              <h3 className="mb-3 text-sm font-semibold text-[#272727]">
                Recent activity
              </h3>
              {clientActivities.length === 0 ? (
                <p className="text-xs text-[#686761]">
                  No recent activity logged yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E8E5DE]">
                  {clientActivities.slice(0, 5).map((act) => (
                    <div key={act.id} className="py-2 first:pt-0 last:pb-0">
                      <p className="text-xs font-medium text-[#272727]">
                        {act.title}
                      </p>
                      <p className="text-[11px] text-[#686761]">
                        {act.description} · {formatRelativeTime(act.timestamp)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB: CONTENT */}
      {activeTab === "content" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E8E5DE] bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-56">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#8B8982]" />
                <Input
                  value={contentSearch}
                  onChange={(e) => setContentSearch(e.target.value)}
                  placeholder="Search client posts..."
                  className="h-8 rounded-md border-[#E8E5DE] pl-8 text-xs"
                />
              </div>

              <Select
                value={contentStatus}
                onValueChange={(v) =>
                  setContentStatus((v ?? "all") as PostStatus | "all")
                }
              >
                <SelectTrigger className="h-8 w-36 rounded-md border-[#E8E5DE] text-xs">
                  <SelectValue placeholder="Post status" />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="Draft">Draft</SelectItem>
                  <SelectItem value="Scheduled">Scheduled</SelectItem>
                  <SelectItem value="Published">Published</SelectItem>
                  <SelectItem value="Failed">Failed</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={contentApproval}
                onValueChange={(v) =>
                  setContentApproval((v ?? "all") as ApprovalStatus | "all")
                }
              >
                <SelectTrigger className="h-8 w-44 rounded-md border-[#E8E5DE] text-xs">
                  <SelectValue placeholder="Approval status" />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  <SelectItem value="all">All approvals</SelectItem>
                  <SelectItem value="Not Submitted">Not Submitted</SelectItem>
                  <SelectItem value="Pending Review">Pending Review</SelectItem>
                  <SelectItem value="Approved">Approved</SelectItem>
                  <SelectItem value="Changes Requested">
                    Changes Requested
                  </SelectItem>
                  <SelectItem value="Rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Link href={`/create?clientId=${client.id}`}>
              <Button className="h-8 gap-1.5 rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]">
                <Plus className="size-3.5" />
                Create post
              </Button>
            </Link>
          </div>

          {filteredContent.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E8E5DE] bg-white p-8 text-center">
              <p className="text-sm font-medium text-[#272727]">
                No posts match your filters
              </p>
              <Link
                href={`/create?clientId=${client.id}`}
                className="mt-3 inline-block"
              >
                <Button
                  size="sm"
                  className="h-8 rounded-md bg-[#272727] text-xs text-white"
                >
                  Compose new post
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#E8E5DE] rounded-lg border border-[#E8E5DE] bg-white">
              {filteredContent.map((post) => (
                <div
                  key={post.id}
                  className="flex flex-col justify-between gap-4 p-4 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={post.status} />
                      <ApprovalBadge status={post.approval.status} />
                      <span className="text-xs text-[#686761]">
                        {formatReadableDate(post.scheduledDate)} ·{" "}
                        {post.scheduledTime}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-[#272727]">
                      {post.title}
                    </h4>
                    <p className="line-clamp-2 text-xs text-[#686761]">
                      {post.caption}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {post.platforms.map((pl) => (
                        <PlatformBadge key={pl} platform={pl} compact />
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setApprovalPost(post)}
                      className="h-8 gap-1 rounded-md border-[#E8E5DE] text-xs"
                    >
                      <ShieldCheck className="size-3.5" />
                      Approval
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => router.push(`/create?edit=${post.id}`)}
                      className="h-8 gap-1 rounded-md border-[#E8E5DE] text-xs"
                    >
                      <Edit3 className="size-3.5" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setDuplicateTarget(post)}
                      className="h-8 gap-1 rounded-md border-[#E8E5DE] text-xs"
                    >
                      <Copy className="size-3.5" />
                      Duplicate
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => setDeletePostTarget(post)}
                      className="rounded-md text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: CALENDAR */}
      {activeTab === "calendar" && <CalendarView lockedClientId={client.id} />}

      {/* TAB: SOCIAL ACCOUNTS */}
      {activeTab === "accounts" && <AccountsView lockedClientId={client.id} />}

      {/* TAB: MEDIA */}
      {activeTab === "media" && <MediaLibraryView lockedClientId={client.id} />}

      {/* TAB: TASKS */}
      {activeTab === "tasks" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#272727]">
                {client.brandName} tasks &amp; deadlines
              </h3>
              <p className="text-xs text-[#686761]">
                Deliverables, asset requests, and approval reminders
              </p>
            </div>
            <Button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setTaskDialogOpen(true);
              }}
              className="h-8 gap-1.5 rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]"
            >
              <Plus className="size-3.5" />
              Add task
            </Button>
          </div>

          {clientTasks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E8E5DE] bg-white p-8 text-center">
              <p className="text-xs font-medium text-[#686761]">
                No tasks yet for {client.brandName}.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E8E5DE] rounded-lg border border-[#E8E5DE] bg-white">
              {clientTasks.map((task) => {
                const overdue = isTaskOverdue(task);
                return (
                  <div
                    key={task.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <TaskStatusBadge status={task.status} />
                        <TaskPriorityBadge priority={task.priority} />
                        <span className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] text-[#686761]">
                          {task.category}
                        </span>
                        <span
                          className={`text-xs ${
                            overdue
                              ? "font-semibold text-[#272727]"
                              : "text-[#686761]"
                          }`}
                        >
                          Due {formatReadableDate(task.dueDate)}
                          {overdue ? " · Overdue" : ""}
                        </span>
                      </div>
                      <p
                        className={`text-sm font-medium ${
                          task.status === "Completed"
                            ? "text-[#8B8982] line-through"
                            : "text-[#272727]"
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="text-xs text-[#686761]">
                          {task.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateTask(task.id, {
                            status:
                              task.status === "Completed"
                                ? "To Do"
                                : "Completed",
                          })
                        }
                        className="h-8 gap-1 rounded-md border-[#E8E5DE] text-xs"
                      >
                        <CheckCircle2 className="size-3.5" />
                        {task.status === "Completed" ? "Reopen" : "Complete"}
                      </Button>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => {
                          setEditingTask(task);
                          setTaskDialogOpen(true);
                        }}
                      >
                        <Edit3 className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => setDeleteTaskTarget(task)}
                        className="text-[#686761] hover:text-[#272727]"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB: CAMPAIGNS */}
      {activeTab === "campaigns" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#272727]">
                {client.brandName} campaigns
              </h3>
              <p className="text-xs text-[#686761]">
                Structured launches, series, and seasonal pushes
              </p>
            </div>
            <Button
              type="button"
              onClick={() => {
                setEditingCampaign(null);
                setCampaignDialogOpen(true);
              }}
              className="h-8 gap-1.5 rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]"
            >
              <Plus className="size-3.5" />
              New campaign
            </Button>
          </div>

          {clientCampaigns.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E8E5DE] bg-white p-8 text-center">
              <p className="text-xs font-medium text-[#686761]">
                No campaigns created for {client.brandName} yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {clientCampaigns.map((camp) => {
                const count = clientPosts.filter(
                  (p) => p.campaignId === camp.id
                ).length;
                return (
                  <div
                    key={camp.id}
                    className="space-y-3 rounded-lg border border-[#E8E5DE] bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CampaignStatusBadge status={camp.status} />
                        <h4 className="mt-2 text-sm font-semibold text-[#272727]">
                          {camp.name}
                        </h4>
                        <p className="mt-1 text-xs text-[#686761]">
                          {camp.objective}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {camp.platforms.map((pl) => (
                        <PlatformBadge key={pl} platform={pl} compact />
                      ))}
                    </div>
                    <div className="flex items-center justify-between border-t border-[#E8E5DE] pt-3 text-xs">
                      <span className="text-[#686761]">
                        {formatReadableDate(camp.startDate)} –{" "}
                        {formatReadableDate(camp.endDate)} · {count}/
                        {camp.contentTarget} posts
                      </span>
                      <Link
                        href={`/campaigns/${camp.id}`}
                        className="inline-flex items-center gap-1 font-medium text-[#272727] hover:underline"
                      >
                        Details
                        <ArrowUpRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB: ANALYTICS */}
      {activeTab === "analytics" && <AnalyticsView lockedClientId={client.id} />}

      {/* TAB: BRAND KIT */}
      {activeTab === "brand-kit" && <BrandKitEditor clientId={client.id} />}

      {/* TAB: NOTES */}
      {activeTab === "notes" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#272727]">
                Internal notes &amp; meeting summaries
              </h3>
              <p className="text-xs text-[#686761]">
                Private agency notes excluded from client approval payloads.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => openNoteModal()}
              className="h-8 gap-1.5 rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]"
            >
              <Plus className="size-3.5" />
              Add note
            </Button>
          </div>

          {notesForClient.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E8E5DE] bg-white p-8 text-center">
              <StickyNote className="mx-auto size-6 text-[#8B8982]" />
              <p className="mt-2 text-xs font-medium text-[#686761]">
                No notes yet
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {notesForClient.map((note) => (
                <div
                  key={note.id}
                  className="space-y-2.5 rounded-lg border border-[#E8E5DE] bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[10px] font-medium text-[#686761]">
                        {note.category}
                      </span>
                      <h4 className="mt-2 text-sm font-semibold text-[#272727]">
                        {note.title}
                      </h4>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        onClick={() => openNoteModal(note)}
                      >
                        <Edit3 className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        onClick={() => {
                          deleteClientNote(note.id);
                          toast.success("Deleted note.");
                        }}
                        className="text-[#686761] hover:text-[#272727]"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#686761]">
                    {note.content}
                  </p>
                  <p className="text-[10px] text-[#8B8982]">
                    Updated {formatRelativeTime(note.updatedAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: APPROVALS */}
      {activeTab === "approvals" && (
        <section className="space-y-5">
          <div className="rounded-lg border border-[#E8E5DE] bg-[#F8F7F4] p-4 text-xs text-[#686761]">
            <p className="flex items-center gap-1.5 font-semibold text-[#272727]">
              <ShieldCheck className="size-4" />
              Client approval workflow
            </p>
            <p className="mt-1">
              Submit drafts for review, record client feedback, edit and resubmit
              when changes are requested, and schedule approved content.
            </p>
          </div>

          {[
            {
              title: "Pending client review",
              items: pendingApprovals,
              empty: "All caught up. There are no pending approvals.",
            },
            {
              title: "Changes requested / rejected",
              items: changesRequested,
              empty: "No posts requiring revisions.",
            },
            {
              title: "Approved & ready to schedule",
              items: approvedPosts,
              empty: "No approved posts yet.",
            },
            {
              title: "Not submitted drafts",
              items: notSubmittedPosts,
              empty: "All drafts have been submitted.",
            },
          ].map((group) => (
            <div
              key={group.title}
              className="space-y-3 rounded-lg border border-[#E8E5DE] bg-white p-4"
            >
              <h3 className="text-sm font-semibold text-[#272727]">
                {group.title} ({group.items.length})
              </h3>
              {group.items.length === 0 ? (
                <p className="text-xs text-[#686761]">{group.empty}</p>
              ) : (
                <div className="divide-y divide-[#E8E5DE] rounded-md border border-[#E8E5DE]">
                  {group.items.map((post) => (
                    <div
                      key={post.id}
                      className="flex flex-col justify-between gap-3 bg-white p-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <ApprovalBadge status={post.approval.status} />
                          <StatusBadge status={post.status} />
                          <span className="text-xs text-[#686761]">
                            {formatReadableDate(post.scheduledDate)} ·{" "}
                            {post.scheduledTime}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-[#272727]">
                          {post.title}
                        </p>
                        {post.approval.feedback && (
                          <p className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2.5 py-1 text-xs text-[#272727]">
                            Feedback: &ldquo;{post.approval.feedback}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {post.approval.status === "Not Submitted" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              submitPostForApproval(post.id, client.contactName);
                              toast.success(
                                `Submitted "${post.title}" for review.`
                              );
                            }}
                            className="h-8 gap-1 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
                          >
                            <Send className="size-3.5" />
                            Submit for approval
                          </Button>
                        )}
                        {post.approval.status === "Approved" &&
                          post.status === "Draft" && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                updatePost(post.id, { status: "Scheduled" });
                                toast.success(
                                  `Scheduled approved post "${post.title}".`
                                );
                              }}
                              className="h-8 gap-1 rounded-md bg-[#272727] text-xs text-white hover:bg-[#3B3B38]"
                            >
                              <CalendarClock className="size-3.5" />
                              Schedule post
                            </Button>
                          )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setApprovalPost(post)}
                          className="h-8 gap-1 rounded-md border-[#E8E5DE] text-xs"
                        >
                          <FilePlus2 className="size-3.5" />
                          Record decision
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            router.push(`/create?edit=${post.id}`)
                          }
                          className="h-8 rounded-md border-[#E8E5DE] text-xs"
                        >
                          Edit
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Dialogs */}
      <ClientFormDialog
        open={editClientOpen}
        onOpenChange={setEditClientOpen}
        editingClient={client}
      />

      <ApprovalDialog
        post={approvalPost}
        open={Boolean(approvalPost)}
        onOpenChange={(open) => !open && setApprovalPost(null)}
      />

      <DuplicatePostDialog
        post={duplicateTarget}
        open={Boolean(duplicateTarget)}
        onOpenChange={(open) => !open && setDuplicateTarget(null)}
      />

      <TaskFormDialog
        open={taskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        editingTask={editingTask}
        defaultClientId={client.id}
      />

      <CampaignFormDialog
        open={campaignDialogOpen}
        onOpenChange={setCampaignDialogOpen}
        editingCampaign={editingCampaign}
        defaultClientId={client.id}
      />

      {/* Note Dialog */}
      <Dialog open={noteDialogOpen} onOpenChange={setNoteDialogOpen}>
        <DialogContent className="rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-[#272727]">
              {editingNote ? "Edit internal note" : "Add client note"}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#686761]">
              Private to your agency workspace for {client.brandName}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveNote} className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Category</Label>
              <Select
                value={noteCategory}
                onValueChange={(v) =>
                  setNoteCategory((v ?? "Internal") as ClientNote["category"])
                }
              >
                <SelectTrigger className="h-8 w-full rounded-md border-[#E8E5DE]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  <SelectItem value="Internal">Internal</SelectItem>
                  <SelectItem value="Meeting Summary">Meeting Summary</SelectItem>
                  <SelectItem value="Strategy">Strategy</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Title</Label>
              <Input
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="e.g. Monthly kickoff recap"
                className="h-8 rounded-md border-[#E8E5DE]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Note content</Label>
              <Textarea
                rows={4}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                className="rounded-md border-[#E8E5DE]"
              />
            </div>
            <DialogFooter className="rounded-b-lg border-t border-[#E8E5DE] bg-[#F8F7F4]">
              <Button
                type="button"
                variant="outline"
                onClick={() => setNoteDialogOpen(false)}
                className="rounded-md border-[#E8E5DE]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-md bg-[#272727] text-white hover:bg-[#3B3B38]"
              >
                Save note
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletePostTarget)}
        onOpenChange={(open) => !open && setDeletePostTarget(null)}
        title="Delete Post?"
        description={
          deletePostTarget
            ? `Delete "${deletePostTarget.title}" from ${client.brandName}?`
            : ""
        }
        confirmLabel="Delete Post"
        onConfirm={() => {
          if (deletePostTarget) {
            deletePost(deletePostTarget.id);
            toast.success("Post deleted.");
            setDeletePostTarget(null);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTaskTarget)}
        onOpenChange={(open) => !open && setDeleteTaskTarget(null)}
        title="Delete Task?"
        description={
          deleteTaskTarget ? `Delete task "${deleteTaskTarget.title}"?` : ""
        }
        confirmLabel="Delete Task"
        onConfirm={() => {
          if (deleteTaskTarget) {
            deleteTask(deleteTaskTarget.id);
            toast.success("Task deleted.");
            setDeleteTaskTarget(null);
          }
        }}
      />
    </div>
  );
}
