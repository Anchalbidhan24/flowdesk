"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertTriangle,
  Bookmark,
  Calendar,
  CalendarClock,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  FilterX,
  FolderKanban,
  Layers,
  MoreHorizontal,
  Plus,
  Save,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  User,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import { PLATFORM_LIST, PLATFORM_MAP } from "@/lib/platforms";
import {
  ALL_WORKFLOW_STAGES,
  CONTENT_FORMATS,
  PIPELINE_COLUMNS,
  REVISION_STAGES,
  deriveContentFormat,
  deriveWorkflowStage,
  getStageStyle,
  isPostOverdue,
} from "@/lib/pipeline-workflow";
import {
  addDays,
  formatReadableDate,
  formatRelativeTime,
  parseHashtagsInput,
  toIsoDateString,
} from "@/lib/formatters";
import type {
  ContentFormat,
  PlatformId,
  Post,
  TaskPriority,
  WorkflowStage,
} from "@/types/socialpilot";
import {
  ApprovalBadge,
  ClientAvatar,
  PlatformIcon,
  StatusBadge,
} from "@/components/shared/platform-badge";
import { MediaPreview } from "@/components/shared/media-preview";
import { ApprovalDialog } from "@/components/shared/approval-dialog";
import { DuplicatePostDialog } from "@/components/shared/duplicate-post-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type DueFilter = "all" | "overdue" | "today" | "next7" | "nodue";
type SortBy = "dueDate" | "priority" | "scheduledDate" | "updatedAt";
type PublishedRange = "30d" | "7d" | "month" | "all";

const PRIORITY_ORDER: Record<TaskPriority, number> = {
  Urgent: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  Urgent: "bg-[#272727] text-white border-[#272727]",
  High: "bg-[#EFEEE9] text-[#272727] border-[#DDD9D0]",
  Medium: "bg-[#F8F7F4] text-[#686761] border-[#E8E5DE]",
  Low: "bg-white text-[#8B8982] border-[#E8E5DE]",
};

export function PipelineView() {
  const {
    clients,
    posts,
    campaigns,
    mediaAssets,
    activities,
    pipelinePresets,
    selectedClientId,
    preferences,
    updatePost,
    deletePost,
    movePostWorkflowStage,
    addPipelinePreset,
    deletePipelinePreset,
  } = useStudio();

  const activeClients = useMemo(
    () => clients.filter((c) => !c.archived),
    [clients]
  );
  const clientMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c])),
    [clients]
  );
  const campaignMap = useMemo(
    () => new Map(campaigns.map((c) => [c.id, c])),
    [campaigns]
  );
  const mediaMap = useMemo(
    () => new Map(mediaAssets.map((m) => [m.id, m])),
    [mediaAssets]
  );

  // Filters & presets
  const [scopeClientId, setScopeClientId] = useState<string>(selectedClientId);
  const [searchQuery, setSearchQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [formatFilter, setFormatFilter] = useState<string>("all");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [campaignFilter, setCampaignFilter] = useState<string>("all");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [dueFilter, setDueFilter] = useState<DueFilter>("all");
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>("dueDate");
  const [publishedRange, setPublishedRange] = useState<PublishedRange>("30d");

  useEffect(() => {
    setScopeClientId(selectedClientId);
    setCampaignFilter("all");
  }, [selectedClientId]);

  const [presetDialogOpen, setPresetDialogOpen] = useState(false);
  const [presetName, setPresetName] = useState("");

  const [draggingPostId, setDraggingPostId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<WorkflowStage | null>(null);
  const transitionLockRef = useRef(false);

  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [approvalPost, setApprovalPost] = useState<Post | null>(null);
  const [duplicateTarget, setDuplicateTarget] = useState<Post | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);

  const selectedPost = useMemo(
    () => posts.find((p) => p.id === selectedPostId) ?? null,
    [posts, selectedPostId]
  );
  const [editTitle, setEditTitle] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editHashtags, setEditHashtags] = useState("");
  const [editFormat, setEditFormat] = useState<ContentFormat>("Image");
  const [editPriority, setEditPriority] = useState<TaskPriority>("Medium");
  const [editDueDate, setEditDueDate] = useState("");
  const [editScheduledDate, setEditScheduledDate] = useState("");
  const [editScheduledTime, setEditScheduledTime] = useState("");
  const [editAssignee, setEditAssignee] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [unsavedConfirmOpen, setUnsavedConfirmOpen] = useState(false);

  useEffect(() => {
    if (!selectedPost) return;
    setEditTitle(selectedPost.title);
    setEditCaption(selectedPost.caption);
    setEditHashtags(selectedPost.hashtags.join(" "));
    setEditFormat(deriveContentFormat(selectedPost));
    setEditPriority(selectedPost.priority ?? "Medium");
    setEditDueDate(selectedPost.dueDate ?? selectedPost.scheduledDate);
    setEditScheduledDate(selectedPost.scheduledDate);
    setEditScheduledTime(selectedPost.scheduledTime);
    setEditAssignee(
      selectedPost.assignee ?? preferences.profile.displayName ?? "Maya Lin"
    );
    setEditNotes(selectedPost.notes ?? "");
  }, [selectedPost, preferences.profile.displayName]);

  const hasUnsavedDetails = useMemo(() => {
    if (!selectedPost) return false;
    return (
      editTitle !== selectedPost.title ||
      editCaption !== selectedPost.caption ||
      editHashtags !== selectedPost.hashtags.join(" ") ||
      editFormat !== deriveContentFormat(selectedPost) ||
      editPriority !== (selectedPost.priority ?? "Medium") ||
      editDueDate !== (selectedPost.dueDate ?? selectedPost.scheduledDate) ||
      editScheduledDate !== selectedPost.scheduledDate ||
      editScheduledTime !== selectedPost.scheduledTime ||
      editAssignee !==
        (selectedPost.assignee ??
          preferences.profile.displayName ??
          "Maya Lin") ||
      editNotes !== (selectedPost.notes ?? "")
    );
  }, [
    selectedPost,
    editTitle,
    editCaption,
    editHashtags,
    editFormat,
    editPriority,
    editDueDate,
    editScheduledDate,
    editScheduledTime,
    editAssignee,
    editNotes,
    preferences.profile.displayName,
  ]);

  const todayStr = useMemo(() => toIsoDateString(new Date()), []);
  const next7Str = useMemo(() => addDays(todayStr, 7), [todayStr]);

  const availableCampaigns = useMemo(() => {
    if (scopeClientId === "all") {
      return campaigns.filter((c) => !clientMap.get(c.clientId)?.archived);
    }
    return campaigns.filter((c) => c.clientId === scopeClientId);
  }, [campaigns, scopeClientId, clientMap]);

  const availableAssignees = useMemo(() => {
    const set = new Set<string>();
    if (preferences.profile.displayName) {
      set.add(preferences.profile.displayName);
    }
    for (const post of posts) {
      if (post.assignee?.trim()) set.add(post.assignee.trim());
    }
    return Array.from(set).sort();
  }, [posts, preferences.profile.displayName]);

  const nonArchivedPosts = useMemo(
    () =>
      posts.filter((post) => {
        const client = clientMap.get(post.clientId);
        return client && !client.archived;
      }),
    [posts, clientMap]
  );

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = nonArchivedPosts.filter((post) => {
      if (scopeClientId !== "all" && post.clientId !== scopeClientId) {
        return false;
      }
      if (
        platformFilter !== "all" &&
        !post.platforms.includes(platformFilter as PlatformId)
      ) {
        return false;
      }
      const fmt = deriveContentFormat(post);
      if (formatFilter !== "all" && fmt !== formatFilter) return false;

      const stage = deriveWorkflowStage(post);
      if (stageFilter !== "all" && stage !== stageFilter) return false;

      if (campaignFilter !== "all" && post.campaignId !== campaignFilter) {
        return false;
      }

      const assignee = (post.assignee || "").trim();
      if (assigneeFilter !== "all" && assignee !== assigneeFilter) {
        return false;
      }

      const overdue = isPostOverdue(post, todayStr);
      if (onlyOverdue && !overdue) return false;

      const due = post.dueDate || post.scheduledDate || "";
      if (dueFilter === "overdue" && !overdue) return false;
      if (dueFilter === "today" && due !== todayStr) return false;
      if (dueFilter === "next7" && (!due || due < todayStr || due > next7Str)) {
        return false;
      }
      if (dueFilter === "nodue" && Boolean(post.dueDate)) return false;

      if (q) {
        const clientName =
          clientMap.get(post.clientId)?.brandName.toLowerCase() ?? "";
        const campName = post.campaignId
          ? campaignMap.get(post.campaignId)?.name.toLowerCase() ?? ""
          : "";
        const hit =
          post.title.toLowerCase().includes(q) ||
          post.caption.toLowerCase().includes(q) ||
          clientName.includes(q) ||
          campName.includes(q) ||
          assignee.toLowerCase().includes(q) ||
          post.hashtags.some((tag) => tag.toLowerCase().includes(q));
        if (!hit) return false;
      }

      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === "priority") {
        const pa = PRIORITY_ORDER[a.priority ?? "Medium"];
        const pb = PRIORITY_ORDER[b.priority ?? "Medium"];
        if (pa !== pb) return pa - pb;
      }
      if (sortBy === "scheduledDate") {
        return `${a.scheduledDate} ${a.scheduledTime}`.localeCompare(
          `${b.scheduledDate} ${b.scheduledTime}`
        );
      }
      if (sortBy === "updatedAt") {
        return b.updatedAt.localeCompare(a.updatedAt);
      }
      const da = a.dueDate || a.scheduledDate || "9999-12-31";
      const db = b.dueDate || b.scheduledDate || "9999-12-31";
      return da.localeCompare(db);
    });

    return sorted;
  }, [
    nonArchivedPosts,
    scopeClientId,
    platformFilter,
    formatFilter,
    stageFilter,
    campaignFilter,
    assigneeFilter,
    dueFilter,
    onlyOverdue,
    searchQuery,
    sortBy,
    todayStr,
    next7Str,
    clientMap,
    campaignMap,
  ]);

  const overviewMetrics = useMemo(() => {
    const startOfMonth = `${todayStr.slice(0, 7)}-01`;
    const past30Str = addDays(todayStr, -30);
    const past7Str = addDays(todayStr, -7);

    let activeCount = 0;
    let internalReviewCount = 0;
    let clientApprovalCount = 0;
    let approvedReadyCount = 0;
    let overdueCount = 0;
    let publishedInRange = 0;

    for (const post of filteredPosts) {
      const stage = deriveWorkflowStage(post);
      if (stage !== "Published" && stage !== "Rejected") {
        activeCount++;
      }
      if (stage === "Internal Review") internalReviewCount++;
      if (stage === "Client Approval") clientApprovalCount++;
      if (stage === "Approved") approvedReadyCount++;
      if (isPostOverdue(post, todayStr)) overdueCount++;
      if (stage === "Published") {
        if (publishedRange === "all") {
          publishedInRange++;
        } else if (
          publishedRange === "month" &&
          post.scheduledDate >= startOfMonth
        ) {
          publishedInRange++;
        } else if (publishedRange === "30d" && post.scheduledDate >= past30Str) {
          publishedInRange++;
        } else if (publishedRange === "7d" && post.scheduledDate >= past7Str) {
          publishedInRange++;
        }
      }
    }

    return {
      activeCount,
      internalReviewCount,
      clientApprovalCount,
      approvedReadyCount,
      overdueCount,
      publishedInRange,
    };
  }, [filteredPosts, todayStr, publishedRange]);

  const postsByStage = useMemo(() => {
    const map = new Map<WorkflowStage, Post[]>();
    for (const stage of ALL_WORKFLOW_STAGES) {
      map.set(stage, []);
    }
    for (const post of filteredPosts) {
      const stage = deriveWorkflowStage(post);
      const arr = map.get(stage) ?? [];
      arr.push(post);
      map.set(stage, arr);
    }
    return map;
  }, [filteredPosts]);

  const revisionPostsCount = useMemo(
    () =>
      REVISION_STAGES.reduce(
        (sum, s) => sum + (postsByStage.get(s.id)?.length ?? 0),
        0
      ),
    [postsByStage]
  );

  const hasActiveFilters =
    scopeClientId !== "all" ||
    searchQuery.trim() !== "" ||
    platformFilter !== "all" ||
    formatFilter !== "all" ||
    stageFilter !== "all" ||
    campaignFilter !== "all" ||
    assigneeFilter !== "all" ||
    dueFilter !== "all" ||
    onlyOverdue;

  const handleClearFilters = () => {
    setScopeClientId("all");
    setSearchQuery("");
    setPlatformFilter("all");
    setFormatFilter("all");
    setStageFilter("all");
    setCampaignFilter("all");
    setAssigneeFilter("all");
    setDueFilter("all");
    setOnlyOverdue(false);
  };

  const handleMoveStage = (postId: string, targetStage: WorkflowStage) => {
    if (transitionLockRef.current) return;
    transitionLockRef.current = true;
    try {
      const result = movePostWorkflowStage(postId, targetStage);
      if (!result.ok) {
        toast.error(result.reason || "Cannot move item to that stage.");
      } else {
        toast.success(result.reason || `Moved to ${targetStage}.`);
      }
    } finally {
      window.setTimeout(() => {
        transitionLockRef.current = false;
      }, 150);
    }
  };

  const handleSavePreset = () => {
    const trimmed = presetName.trim();
    if (!trimmed) {
      toast.error("Give this filter preset a name.");
      return;
    }
    addPipelinePreset({
      name: trimmed,
      clientId: scopeClientId,
      platform: platformFilter as PlatformId | "all",
      format: formatFilter as ContentFormat | "all",
      stage: stageFilter as WorkflowStage | "all",
      onlyOverdue,
    });
    toast.success(`Saved filter preset "${trimmed}".`);
    setPresetName("");
    setPresetDialogOpen(false);
  };

  const applyPreset = (preset: (typeof pipelinePresets)[number]) => {
    setScopeClientId(preset.clientId ?? "all");
    setPlatformFilter(preset.platform ?? "all");
    setFormatFilter(preset.format ?? "all");
    setStageFilter(preset.stage ?? "all");
    setOnlyOverdue(Boolean(preset.onlyOverdue));
    toast.success(`Applied preset "${preset.name}".`);
  };

  const handleSaveDetails = () => {
    if (!selectedPost) return;
    if (!editTitle.trim() || editTitle.trim().length < 2) {
      toast.error("Post title must be at least 2 characters.");
      return;
    }
    if (!editCaption.trim()) {
      toast.error("Caption cannot be empty.");
      return;
    }
    updatePost(selectedPost.id, {
      title: editTitle.trim(),
      caption: editCaption,
      hashtags: parseHashtagsInput(editHashtags),
      contentFormat: editFormat,
      priority: editPriority,
      dueDate: editDueDate || undefined,
      scheduledDate: editScheduledDate,
      scheduledTime: editScheduledTime,
      assignee: editAssignee.trim() || undefined,
      notes: editNotes,
    });
    toast.success(`Saved updates to "${editTitle.trim()}".`);
  };

  const handleRequestCloseSheet = (nextOpen: boolean) => {
    if (nextOpen) return;
    if (hasUnsavedDetails) {
      setUnsavedConfirmOpen(true);
      return;
    }
    setSelectedPostId(null);
  };

  const selectedClient = selectedPost
    ? clientMap.get(selectedPost.clientId)
    : undefined;
  const selectedCampaign =
    selectedPost?.campaignId
      ? campaignMap.get(selectedPost.campaignId)
      : undefined;
  const selectedActivities = useMemo(() => {
    if (!selectedPost) return [];
    return activities
      .filter((a) => a.clientId === selectedPost.clientId)
      .slice(0, 6);
  }, [activities, selectedPost]);

  const activeScopeClient =
    scopeClientId !== "all" ? clientMap.get(scopeClientId) : undefined;

  return (
    <div className="space-y-5">
      {/* Compact Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#E8E5DE] pb-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#686761]">
            {activeScopeClient ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#272727]">
                <ClientAvatar client={activeScopeClient} size="xs" />
                {activeScopeClient.brandName}
              </span>
            ) : (
              <span>All clients ({activeClients.length})</span>
            )}
          </div>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#272727]">
            Content pipeline
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={publishedRange}
            onValueChange={(v) => {
              if (typeof v === "string") setPublishedRange(v as PublishedRange);
            }}
          >
            <SelectTrigger className="h-8 w-40 rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
              <SelectItem value="7d">Published: Last 7d</SelectItem>
              <SelectItem value="30d">Published: Last 30d</SelectItem>
              <SelectItem value="month">Published: This month</SelectItem>
              <SelectItem value="all">Published: All time</SelectItem>
            </SelectContent>
          </Select>

          <Link
            href={
              scopeClientId !== "all"
                ? `/create?clientId=${scopeClientId}`
                : "/create"
            }
          >
            <Button
              type="button"
              className="h-8 gap-1.5 rounded-md bg-[#272727] px-3 text-xs font-medium text-white hover:bg-[#3B3B38]"
            >
              <Plus className="size-3.5" />
              New item
            </Button>
          </Link>
        </div>
      </header>

      {/* Compact Horizontal Workflow Summary Bar */}
      <section className="grid grid-cols-2 divide-y divide-[#E8E5DE] rounded-lg border border-[#E8E5DE] bg-white sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
        {[
          { label: "Active pipeline", value: overviewMetrics.activeCount },
          {
            label: "Internal review",
            value: overviewMetrics.internalReviewCount,
          },
          {
            label: "Client approval",
            value: overviewMetrics.clientApprovalCount,
          },
          { label: "Approved", value: overviewMetrics.approvedReadyCount },
          { label: "Overdue", value: overviewMetrics.overdueCount },
          { label: "Published (range)", value: overviewMetrics.publishedInRange },
        ].map((m) => (
          <div key={m.label} className="px-4 py-3">
            <p className="text-xs text-[#686761]">{m.label}</p>
            <p className="mt-1 text-lg font-semibold text-[#272727] tabular-nums">
              {m.value}
            </p>
          </div>
        ))}
      </section>

      {/* Filter & Presets Toolbar */}
      <section className="space-y-3 rounded-lg border border-[#E8E5DE] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E5DE] pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#686761]">
              <Bookmark className="size-3.5 text-[#8B8982]" />
              Presets:
            </span>
            {pipelinePresets.map((preset) => (
              <div
                key={preset.id}
                className="inline-flex items-center rounded border border-[#E8E5DE] bg-[#F8F7F4] text-xs text-[#272727]"
              >
                <button
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-2 py-0.5 hover:bg-[#EFEEE9]"
                >
                  {preset.name}
                </button>
                {!preset.id.startsWith("preset_demo_") && (
                  <button
                    type="button"
                    aria-label={`Delete preset ${preset.name}`}
                    onClick={() => {
                      deletePipelinePreset(preset.id);
                      toast.success(`Removed preset "${preset.name}".`);
                    }}
                    className="px-1.5 text-[#8B8982] hover:text-[#272727]"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPresetDialogOpen(true)}
              className="h-7 gap-1 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
            >
              <Save className="size-3" />
              Save preset
            </Button>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClearFilters}
                className="h-7 gap-1 rounded-md border-[#E8E5DE] bg-[#EFEEE9] text-xs text-[#272727]"
              >
                <FilterX className="size-3" />
                Clear
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#8B8982]" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, caption, client, tag..."
              className="h-8 rounded-md border-[#E8E5DE] bg-white pl-8 text-xs"
            />
          </div>

          <Select
            value={scopeClientId}
            onValueChange={(v) => {
              if (typeof v === "string") {
                setScopeClientId(v);
                setCampaignFilter("all");
              }
            }}
          >
            <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue placeholder="All clients" />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
              <SelectItem value="all">All clients</SelectItem>
              {activeClients.map((client) => (
                <SelectItem key={client.id} value={client.id}>
                  {client.brandName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={platformFilter}
            onValueChange={(v) => {
              if (typeof v === "string") setPlatformFilter(v);
            }}
          >
            <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue placeholder="Platform" />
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
            value={formatFilter}
            onValueChange={(v) => {
              if (typeof v === "string") setFormatFilter(v);
            }}
          >
            <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue placeholder="Format" />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
              <SelectItem value="all">All formats</SelectItem>
              {CONTENT_FORMATS.map((fmt) => (
                <SelectItem key={fmt} value={fmt}>
                  {fmt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={stageFilter}
            onValueChange={(v) => {
              if (typeof v === "string") setStageFilter(v);
            }}
          >
            <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue placeholder="Stage" />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
              <SelectItem value="all">All stages</SelectItem>
              {ALL_WORKFLOW_STAGES.map((stage) => (
                <SelectItem key={stage} value={stage}>
                  {stage}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={campaignFilter}
            onValueChange={(v) => {
              if (typeof v === "string") setCampaignFilter(v);
            }}
          >
            <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue placeholder="Campaign" />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
              <SelectItem value="all">All campaigns</SelectItem>
              {availableCampaigns.map((camp) => (
                <SelectItem key={camp.id} value={camp.id}>
                  {camp.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={sortBy}
            onValueChange={(v) => {
              if (typeof v === "string") setSortBy(v as SortBy);
            }}
          >
            <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
              <SelectItem value="dueDate">Sort: Due date</SelectItem>
              <SelectItem value="priority">Sort: Priority</SelectItem>
              <SelectItem value="scheduledDate">Sort: Schedule date</SelectItem>
              <SelectItem value="updatedAt">Sort: Last updated</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-40">
            <Select
              value={assigneeFilter}
              onValueChange={(v) => {
                if (typeof v === "string") setAssigneeFilter(v);
              }}
            >
              <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                <SelectValue placeholder="Assignee" />
              </SelectTrigger>
              <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                <SelectItem value="all">All assignees</SelectItem>
                {availableAssignees.map((person) => (
                  <SelectItem key={person} value={person}>
                    {person}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-40">
            <Select
              value={dueFilter}
              onValueChange={(v) => {
                if (typeof v === "string") setDueFilter(v as DueFilter);
              }}
            >
              <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                <SelectValue placeholder="Due window" />
              </SelectTrigger>
              <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                <SelectItem value="all">Any due date</SelectItem>
                <SelectItem value="overdue">Overdue only</SelectItem>
                <SelectItem value="today">Due today</SelectItem>
                <SelectItem value="next7">Due next 7 days</SelectItem>
                <SelectItem value="nodue">No due date</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <button
            type="button"
            onClick={() => setOnlyOverdue((prev) => !prev)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
              onlyOverdue
                ? "border-[#272727] bg-[#272727] text-white"
                : "border-[#E8E5DE] bg-white text-[#272727] hover:bg-[#EFEEE9]"
            }`}
          >
            <AlertTriangle className="size-3.5" />
            Overdue ({overviewMetrics.overdueCount})
          </button>

          <span className="ml-auto text-xs text-[#8B8982]">
            {filteredPosts.length} item(s)
          </span>
        </div>
      </section>

      {/* Revisions & Exceptions Lanes */}
      <section className="rounded-lg border border-[#E8E5DE] bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#272727]">
              Revisions &amp; exceptions
            </span>
            <span className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-1.5 py-0.5 text-[11px] font-medium text-[#272727] tabular-nums">
              {revisionPostsCount}
            </span>
          </div>
          <p className="text-[11px] text-[#8B8982]">
            Drop cards here for revision or move back into active stages when
            updated.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {REVISION_STAGES.map((stage) => {
            const stageCards = postsByStage.get(stage.id) ?? [];
            const isOver = dragOverStage === stage.id;
            return (
              <div
                key={stage.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(stage.id);
                }}
                onDragLeave={() => {
                  if (dragOverStage === stage.id) setDragOverStage(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverStage(null);
                  const postId =
                    draggingPostId || e.dataTransfer.getData("text/plain");
                  if (postId) handleMoveStage(postId, stage.id);
                  setDraggingPostId(null);
                }}
                className={`rounded-md border p-3 transition-colors ${
                  isOver
                    ? "border-[#272727] bg-[#EFEEE9]"
                    : "border-[#E8E5DE] bg-[#F8F7F4]"
                }`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span
                    className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium"
                    style={{
                      backgroundColor: stage.bg,
                      color: stage.text,
                      borderColor: stage.border,
                    }}
                  >
                    <span
                      className="size-1.5 rounded-full"
                      style={{ backgroundColor: stage.dot }}
                    />
                    {stage.label}
                  </span>
                  <span className="text-[11px] font-medium text-[#686761] tabular-nums">
                    {stageCards.length}
                  </span>
                </div>
                {stageCards.length === 0 ? (
                  <p className="py-3 text-center text-[11px] text-[#8B8982]">
                    None
                  </p>
                ) : (
                  <div className="space-y-2">
                    {stageCards.map((post) => (
                      <PipelineCard
                        key={post.id}
                        post={post}
                        client={clientMap.get(post.clientId)}
                        campaign={
                          post.campaignId
                            ? campaignMap.get(post.campaignId)
                            : undefined
                        }
                        mediaAsset={
                          post.mediaIds[0]
                            ? mediaMap.get(post.mediaIds[0])
                            : undefined
                        }
                        todayStr={todayStr}
                        onDragStart={(id) => setDraggingPostId(id)}
                        onDragEnd={() => {
                          setDraggingPostId(null);
                          setDragOverStage(null);
                        }}
                        onOpenDetails={() => setSelectedPostId(post.id)}
                        onMoveStage={(target) =>
                          handleMoveStage(post.id, target)
                        }
                        onUpdatePriority={(priority) => {
                          updatePost(post.id, { priority });
                          toast.success(`Priority set to ${priority}.`);
                        }}
                        onOpenApproval={() => setApprovalPost(post)}
                        onOpenDuplicate={() => setDuplicateTarget(post)}
                        onOpenDelete={() => setDeleteTarget(post)}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 9-Column Monochrome Kanban Board */}
      <section className="overflow-x-auto pb-3">
        <div className="flex min-w-max gap-3">
          {PIPELINE_COLUMNS.map((col) => {
            const columnPosts = postsByStage.get(col.id) ?? [];
            const isOver = dragOverStage === col.id;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(col.id);
                }}
                onDragLeave={() => {
                  if (dragOverStage === col.id) setDragOverStage(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverStage(null);
                  const postId =
                    draggingPostId || e.dataTransfer.getData("text/plain");
                  if (postId) handleMoveStage(postId, col.id);
                  setDraggingPostId(null);
                }}
                className={`flex w-[278px] shrink-0 flex-col rounded-lg border p-2.5 transition-colors ${
                  isOver
                    ? "border-[#272727] bg-[#EFEEE9]"
                    : "border-[#E8E5DE] bg-[#F8F7F4]"
                }`}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-[#E8E5DE] pb-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium"
                    style={{
                      backgroundColor: col.bg,
                      color: col.text,
                      borderColor: col.border,
                    }}
                  >
                    <span
                      className="size-1.5 rounded-full"
                      style={{ backgroundColor: col.dot }}
                    />
                    {col.label}
                  </span>
                  <span className="rounded bg-white px-1.5 py-0.5 text-[11px] font-semibold text-[#272727] ring-1 ring-[#E8E5DE] tabular-nums">
                    {columnPosts.length}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-2">
                  {columnPosts.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center rounded-md border border-dashed border-[#E8E5DE] bg-white px-3 py-8 text-center">
                      <FolderKanban className="size-4 text-[#8B8982]" />
                      <p className="mt-1.5 text-[11px] text-[#8B8982]">
                        No items
                      </p>
                    </div>
                  ) : (
                    columnPosts.map((post) => (
                      <PipelineCard
                        key={post.id}
                        post={post}
                        client={clientMap.get(post.clientId)}
                        campaign={
                          post.campaignId
                            ? campaignMap.get(post.campaignId)
                            : undefined
                        }
                        mediaAsset={
                          post.mediaIds[0]
                            ? mediaMap.get(post.mediaIds[0])
                            : undefined
                        }
                        todayStr={todayStr}
                        onDragStart={(id) => setDraggingPostId(id)}
                        onDragEnd={() => {
                          setDraggingPostId(null);
                          setDragOverStage(null);
                        }}
                        onOpenDetails={() => setSelectedPostId(post.id)}
                        onMoveStage={(target) =>
                          handleMoveStage(post.id, target)
                        }
                        onUpdatePriority={(priority) => {
                          updatePost(post.id, { priority });
                          toast.success(`Priority set to ${priority}.`);
                        }}
                        onOpenApproval={() => setApprovalPost(post)}
                        onOpenDuplicate={() => setDuplicateTarget(post)}
                        onOpenDelete={() => setDeleteTarget(post)}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Slide-over Content Details Panel */}
      <Sheet
        open={Boolean(selectedPost)}
        onOpenChange={handleRequestCloseSheet}
      >
        <SheetContent
          side="right"
          className="w-full overflow-y-auto border-l border-[#E8E5DE] bg-white p-5 sm:max-w-xl"
        >
          {selectedPost && (
            <div className="space-y-5">
              <SheetHeader className="border-b border-[#E8E5DE] pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  {selectedClient && (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-xs font-medium text-[#272727]">
                      <ClientAvatar client={selectedClient} size="xs" />
                      {selectedClient.brandName}
                    </span>
                  )}
                  <StatusBadge status={selectedPost.status} />
                  <ApprovalBadge status={selectedPost.approval.status} />
                </div>
                <SheetTitle className="mt-2 text-base font-semibold text-[#272727]">
                  {selectedPost.title}
                </SheetTitle>
                <SheetDescription className="text-xs text-[#686761]">
                  Edit pipeline metadata, transition stages, review approval
                  history, or open in composer.
                </SheetDescription>
              </SheetHeader>

              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/create?edit=${selectedPost.id}`}>
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 gap-1.5 rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]"
                  >
                    <ExternalLink className="size-3.5" />
                    Open in composer
                  </Button>
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setApprovalPost(selectedPost)}
                  className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs font-medium text-[#272727]"
                >
                  <ShieldCheck className="size-3.5" />
                  Client approval
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDuplicateTarget(selectedPost)}
                  className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs"
                >
                  <Copy className="size-3.5" />
                  Duplicate
                </Button>
                {selectedClient && (
                  <Link href={`/clients/${selectedClient.id}`}>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs"
                    >
                      Workspace
                    </Button>
                  </Link>
                )}
              </div>

              <div className="rounded-lg border border-[#E8E5DE] bg-[#F8F7F4] p-4">
                <Label className="text-xs font-semibold text-[#272727]">
                  Workflow stage
                </Label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ALL_WORKFLOW_STAGES.map((stage) => {
                    const current =
                      deriveWorkflowStage(selectedPost) === stage;
                    const style = getStageStyle(stage);
                    return (
                      <button
                        key={stage}
                        type="button"
                        disabled={current}
                        onClick={() => handleMoveStage(selectedPost.id, stage)}
                        className={`rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
                          current
                            ? "ring-2 ring-[#272727] ring-offset-1"
                            : "opacity-85 hover:opacity-100"
                        }`}
                        style={{
                          backgroundColor: style.bg,
                          color: style.text,
                          borderColor: style.border,
                        }}
                      >
                        {stage}
                      </button>
                    );
                  })}
                </div>
                {selectedPost.publishOutcomeNote && (
                  <p className="mt-2.5 rounded border border-[#E8E5DE] bg-white p-2 text-[11px] text-[#272727]">
                    {selectedPost.publishOutcomeNote}
                  </p>
                )}
                {selectedPost.approval.feedback && (
                  <div className="mt-2.5 rounded border border-[#272727] bg-white p-2.5 text-xs text-[#272727]">
                    <p className="font-semibold">
                      Reviewer feedback (
                      {selectedPost.approval.reviewerName || "Client"}):
                    </p>
                    <p className="mt-0.5 text-[#686761]">
                      {selectedPost.approval.feedback}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-3 rounded-lg border border-[#E8E5DE] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {selectedPost.platforms.map((pl) => (
                      <span
                        key={pl}
                        className="inline-flex items-center gap-1 rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-[#272727]"
                      >
                        <PlatformIcon platform={pl} className="size-3" />
                        {PLATFORM_MAP[pl].name}
                      </span>
                    ))}
                  </div>
                  {selectedCampaign && (
                    <Link
                      href={`/campaigns/${selectedCampaign.id}`}
                      className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-[#272727] hover:underline"
                    >
                      Campaign: {selectedCampaign.name}
                    </Link>
                  )}
                </div>

                {selectedPost.mediaIds.length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {selectedPost.mediaIds.map((id) => {
                      const asset = mediaMap.get(id);
                      if (!asset) return null;
                      return (
                        <div
                          key={id}
                          className="overflow-hidden rounded border border-[#E8E5DE]"
                        >
                          <MediaPreview
                            asset={asset}
                            className="h-24 w-full object-cover"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-3.5 rounded-lg border border-[#E8E5DE] bg-white p-4">
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-[#272727]">
                    Post title
                  </Label>
                  <Input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium text-[#272727]">
                    Caption
                  </Label>
                  <Textarea
                    rows={4}
                    value={editCaption}
                    onChange={(e) => setEditCaption(e.target.value)}
                    className="rounded-md border-[#E8E5DE] bg-white text-xs leading-relaxed"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium text-[#272727]">
                    Hashtags
                  </Label>
                  <Input
                    value={editHashtags}
                    onChange={(e) => setEditHashtags(e.target.value)}
                    className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-[#272727]">
                      Format
                    </Label>
                    <Select
                      value={editFormat}
                      onValueChange={(v) => {
                        if (typeof v === "string") {
                          setEditFormat(v as ContentFormat);
                        }
                      }}
                    >
                      <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                        {CONTENT_FORMATS.map((fmt) => (
                          <SelectItem key={fmt} value={fmt}>
                            {fmt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-[#272727]">
                      Priority
                    </Label>
                    <Select
                      value={editPriority}
                      onValueChange={(v) => {
                        if (typeof v === "string") {
                          setEditPriority(v as TaskPriority);
                        }
                      }}
                    >
                      <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                        {(
                          ["Low", "Medium", "High", "Urgent"] as TaskPriority[]
                        ).map((p) => (
                          <SelectItem key={p} value={p}>
                            {p}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-[#272727]">
                      Due date
                    </Label>
                    <Input
                      type="date"
                      value={editDueDate}
                      onChange={(e) => setEditDueDate(e.target.value)}
                      className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-[#272727]">
                      Assignee
                    </Label>
                    <Input
                      value={editAssignee}
                      onChange={(e) => setEditAssignee(e.target.value)}
                      className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-[#272727]">
                      Schedule date
                    </Label>
                    <Input
                      type="date"
                      value={editScheduledDate}
                      onChange={(e) => setEditScheduledDate(e.target.value)}
                      className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-[#272727]">
                      Schedule time
                    </Label>
                    <Input
                      type="time"
                      value={editScheduledTime}
                      onChange={(e) => setEditScheduledTime(e.target.value)}
                      className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium text-[#272727]">
                    Internal notes
                  </Label>
                  <Textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="rounded-md border-[#E8E5DE] bg-white text-xs"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteTarget(selectedPost)}
                    className="h-8 gap-1.5 rounded-md border-[#E8E5DE] text-xs font-medium text-[#272727] hover:bg-[#EFEEE9]"
                  >
                    <Trash2 className="size-3.5" />
                    Delete post
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSaveDetails}
                    className="h-8 gap-1.5 rounded-md bg-[#272727] px-3.5 text-xs font-medium text-white hover:bg-[#3B3B38]"
                  >
                    <Save className="size-3.5" />
                    Save changes
                  </Button>
                </div>
              </div>

              <div className="rounded-lg border border-[#E8E5DE] bg-white p-4">
                <p className="text-xs font-semibold text-[#272727]">
                  Recent client activity
                </p>
                {selectedActivities.length === 0 ? (
                  <p className="mt-2 text-xs text-[#686761]">
                    No recent activity logged for this client yet.
                  </p>
                ) : (
                  <div className="mt-2 divide-y divide-[#E8E5DE]">
                    {selectedActivities.map((act) => (
                      <div
                        key={act.id}
                        className="flex items-start justify-between gap-2 py-2 text-[11px]"
                      >
                        <div>
                          <p className="font-medium text-[#272727]">
                            {act.title}
                          </p>
                          <p className="text-[#686761]">{act.description}</p>
                        </div>
                        <span className="shrink-0 text-[10px] text-[#8B8982]">
                          {formatRelativeTime(act.timestamp)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Save Filter Preset Dialog */}
      <Dialog open={presetDialogOpen} onOpenChange={setPresetDialogOpen}>
        <DialogContent className="rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-[#272727]">
              Save filter preset
            </DialogTitle>
            <DialogDescription className="text-xs text-[#686761]">
              Save the current client, platform, format, stage, and overdue
              filters.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5 py-2">
            <Label htmlFor="preset-name" className="text-xs font-medium">
              Preset name
            </Label>
            <Input
              id="preset-name"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="e.g. Reels in client review"
              className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPresetDialogOpen(false)}
              className="rounded-md border-[#E8E5DE] text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSavePreset}
              className="rounded-md bg-[#272727] text-xs text-white hover:bg-[#3B3B38]"
            >
              Save preset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ApprovalDialog
        post={approvalPost}
        open={Boolean(approvalPost)}
        onOpenChange={(open) => {
          if (!open) setApprovalPost(null);
        }}
      />

      <DuplicatePostDialog
        post={duplicateTarget}
        open={Boolean(duplicateTarget)}
        onOpenChange={(open) => {
          if (!open) setDuplicateTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete pipeline item?"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title}"? This removes the post from the pipeline and calendar.`
            : ""
        }
        confirmLabel="Delete post"
        onConfirm={() => {
          if (!deleteTarget) return;
          deletePost(deleteTarget.id);
          if (selectedPostId === deleteTarget.id) setSelectedPostId(null);
          toast.success(`Deleted "${deleteTarget.title}".`);
          setDeleteTarget(null);
        }}
      />

      <ConfirmDialog
        open={unsavedConfirmOpen}
        onOpenChange={setUnsavedConfirmOpen}
        title="Discard unsaved edits?"
        description="You modified details in this panel without clicking Save changes."
        confirmLabel="Discard changes"
        onConfirm={() => {
          setUnsavedConfirmOpen(false);
          setSelectedPostId(null);
        }}
      />
    </div>
  );
}

function PipelineCard({
  post,
  client,
  campaign,
  mediaAsset,
  todayStr,
  onDragStart,
  onDragEnd,
  onOpenDetails,
  onMoveStage,
  onUpdatePriority,
  onOpenApproval,
  onOpenDuplicate,
  onOpenDelete,
}: {
  post: Post;
  client?: {
    id: string;
    brandName: string;
    logoText: string;
    brandColor: string;
    logoImageUrl?: string;
  };
  campaign?: { id: string; name: string };
  mediaAsset?: ReturnType<typeof useStudio>["mediaAssets"][number];
  todayStr: string;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  onOpenDetails: () => void;
  onMoveStage: (stage: WorkflowStage) => void;
  onUpdatePriority: (priority: TaskPriority) => void;
  onOpenApproval: () => void;
  onOpenDuplicate: () => void;
  onOpenDelete: () => void;
}) {
  const stage = deriveWorkflowStage(post);
  const format = deriveContentFormat(post);
  const priority = post.priority ?? "Medium";
  const overdue = isPostOverdue(post, todayStr);
  const dueDate = post.dueDate || post.scheduledDate;

  const currentColIdx = PIPELINE_COLUMNS.findIndex((c) => c.id === stage);
  const nextCol =
    currentColIdx >= 0 && currentColIdx < PIPELINE_COLUMNS.length - 1
      ? PIPELINE_COLUMNS[currentColIdx + 1]
      : null;

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", post.id);
        onDragStart(post.id);
      }}
      onDragEnd={onDragEnd}
      className={`group cursor-grab rounded-md border bg-white p-2.5 transition-colors hover:border-[#A3A3A3] active:cursor-grabbing ${
        overdue ? "border-[#272727]" : "border-[#E8E5DE]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {client && <ClientAvatar client={client} size="xs" />}
          <span className="truncate text-[11px] font-medium text-[#686761]">
            {client?.brandName || "Unknown client"}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {overdue && (
            <span className="inline-flex items-center gap-0.5 rounded bg-[#272727] px-1.5 py-0.5 text-[10px] font-medium text-white">
              <Clock className="size-2.5" />
              Overdue
            </span>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label={`Actions for ${post.title}`}
                  onClick={(e) => e.stopPropagation()}
                  className="flex size-6 items-center justify-center rounded text-[#8B8982] hover:bg-[#EFEEE9] hover:text-[#272727]"
                />
              }
            >
              <MoreHorizontal className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-52 rounded-lg border border-[#E8E5DE] bg-white p-1.5 shadow-md"
            >
              <DropdownMenuItem
                onClick={onOpenDetails}
                className="rounded-md text-xs"
              >
                <Layers className="size-3.5 text-[#686761]" />
                Edit details &amp; schedule
              </DropdownMenuItem>
              <DropdownMenuItem className="rounded-md text-xs">
                <Link
                  href={`/create?edit=${post.id}`}
                  className="flex w-full items-center gap-2"
                >
                  <ExternalLink className="size-3.5 text-[#686761]" />
                  Open in composer
                </Link>
              </DropdownMenuItem>
              {nextCol && (
                <DropdownMenuItem
                  onClick={() => onMoveStage(nextCol.id)}
                  className="rounded-md text-xs"
                >
                  <ChevronRight className="size-3.5 text-[#272727]" />
                  Advance to {nextCol.label}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onClick={onOpenApproval}
                className="rounded-md text-xs"
              >
                <ShieldCheck className="size-3.5 text-[#686761]" />
                Approval decision
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-[#E8E5DE]" />
              <DropdownMenuLabel className="px-2 py-1 text-[10px] text-[#8B8982]">
                Move to stage
              </DropdownMenuLabel>
              <div className="max-h-36 overflow-y-auto px-1">
                {ALL_WORKFLOW_STAGES.filter((s) => s !== stage).map((target) => (
                  <button
                    key={target}
                    type="button"
                    onClick={() => onMoveStage(target)}
                    className="flex w-full items-center rounded px-2 py-1 text-left text-[11px] text-[#272727] hover:bg-[#EFEEE9]"
                  >
                    {target}
                  </button>
                ))}
              </div>
              <DropdownMenuSeparator className="bg-[#E8E5DE]" />
              <DropdownMenuLabel className="px-2 py-1 text-[10px] text-[#8B8982]">
                Set priority
              </DropdownMenuLabel>
              <div className="flex flex-wrap gap-1 px-2 pb-1">
                {(["Urgent", "High", "Medium", "Low"] as TaskPriority[]).map(
                  (p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => onUpdatePriority(p)}
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                        priority === p
                          ? "border-[#272727] bg-[#272727] text-white"
                          : "border-[#E8E5DE] bg-white text-[#686761]"
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}
              </div>
              <DropdownMenuSeparator className="bg-[#E8E5DE]" />
              <DropdownMenuItem
                onClick={onOpenDuplicate}
                className="rounded-md text-xs"
              >
                <Copy className="size-3.5 text-[#686761]" />
                Duplicate post
              </DropdownMenuItem>
              {client && (
                <DropdownMenuItem className="rounded-md text-xs">
                  <Link
                    href={`/clients/${client.id}`}
                    className="flex w-full items-center gap-2"
                  >
                    <ExternalLink className="size-3.5 text-[#686761]" />
                    Open {client.brandName}
                  </Link>
                </DropdownMenuItem>
              )}
              {campaign && (
                <DropdownMenuItem className="rounded-md text-xs">
                  <Link
                    href={`/campaigns/${campaign.id}`}
                    className="flex w-full items-center gap-2"
                  >
                    <Send className="size-3.5 text-[#686761]" />
                    Open campaign
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onClick={onOpenDelete}
                className="rounded-md text-xs text-[#272727] focus:bg-[#EFEEE9]"
              >
                <Trash2 className="size-3.5" />
                Delete post
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenDetails}
        className="mt-2 block w-full text-left"
      >
        <p className="line-clamp-1 text-xs font-semibold text-[#272727] group-hover:underline">
          {post.title}
        </p>
        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#686761]">
          {post.caption || "No caption yet."}
        </p>

        {mediaAsset && (
          <div className="mt-2 overflow-hidden rounded border border-[#E8E5DE]">
            <MediaPreview
              asset={mediaAsset}
              className="h-20 w-full object-cover"
            />
          </div>
        )}
      </button>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <div className="flex items-center gap-1 text-[#686761]">
          {post.platforms.map((pl) => (
            <PlatformIcon key={pl} platform={pl} className="size-3.5" />
          ))}
        </div>
        <span className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-1.5 py-0.5 text-[10px] font-medium text-[#272727]">
          {format}
        </span>
        <span
          className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium ${PRIORITY_STYLES[priority]}`}
        >
          {priority}
        </span>
        <ApprovalBadge status={post.approval.status} />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-[#E8E5DE] pt-2 text-[10px] text-[#686761]">
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Calendar className="size-3 text-[#8B8982]" />
          {dueDate ? formatReadableDate(dueDate) : "No date"}
        </span>
        {post.assignee && (
          <span className="inline-flex max-w-[110px] items-center gap-1 truncate">
            <User className="size-3" />
            {post.assignee}
          </span>
        )}
      </div>

      {campaign && (
        <div className="mt-1.5 flex items-center justify-between gap-1">
          <Link
            href={`/campaigns/${campaign.id}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex max-w-full items-center gap-1 truncate rounded border border-[#E8E5DE] bg-[#F8F7F4] px-1.5 py-0.5 text-[10px] font-medium text-[#686761] hover:text-[#272727]"
          >
            <CalendarClock className="size-2.5 shrink-0" />
            <span className="truncate">{campaign.name}</span>
          </Link>
          {nextCol && (
            <button
              type="button"
              onClick={() => onMoveStage(nextCol.id)}
              title={`Move to ${nextCol.label}`}
              className="inline-flex shrink-0 items-center rounded border border-[#E8E5DE] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#272727] hover:bg-[#EFEEE9]"
            >
              Next →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
