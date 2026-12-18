"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Calendar as CalendarIcon,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  GripVertical,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import type { PlatformId, Post, PostStatus } from "@/types/socialpilot";
import { PLATFORM_LIST, STATUS_STYLES } from "@/lib/platforms";
import { toIsoDateString, formatReadableDate } from "@/lib/formatters";
import {
  ApprovalBadge,
  ClientAvatar,
  PlatformBadge,
  StatusBadge,
} from "@/components/shared/platform-badge";
import { MediaPreview } from "@/components/shared/media-preview";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DuplicatePostDialog } from "@/components/shared/duplicate-post-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type CalendarMode = "month" | "week" | "day";

function getStartOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  d.setHours(12, 0, 0, 0);
  return d;
}

function buildMonthGrid(anchor: Date): { date: Date; inMonth: boolean }[] {
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const firstOfMonth = new Date(year, month, 1, 12, 0, 0);
  const start = getStartOfWeek(firstOfMonth);
  const days: { date: Date; inMonth: boolean }[] = [];

  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push({
      date: d,
      inMonth: d.getMonth() === month,
    });
  }
  return days;
}

export function CalendarView({
  lockedClientId,
}: {
  lockedClientId?: string;
} = {}) {
  const router = useRouter();
  const {
    clients,
    campaigns,
    posts,
    tasks,
    mediaAssets,
    selectedClientId,
    updatePost,
    deletePost,
  } = useStudio();

  const activeClients = useMemo(
    () => clients.filter((c) => !c.archived),
    [clients]
  );

  const [calendarScopeMode, setCalendarScopeMode] = useState<"all" | "single">(
    lockedClientId || selectedClientId !== "all" ? "single" : "all"
  );
  const [clientFilter, setClientFilter] = useState<string>(
    lockedClientId ??
      (selectedClientId !== "all"
        ? selectedClientId
        : activeClients[0]?.id ?? "all")
  );
  const [mode, setMode] = useState<CalendarMode>("month");
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [platformFilter, setPlatformFilter] = useState<PlatformId | "all">(
    "all"
  );
  const [statusFilter, setStatusFilter] = useState<PostStatus | "all">("all");
  const [campaignFilter, setCampaignFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showTasks, setShowTasks] = useState(true);

  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [duplicateTarget, setDuplicateTarget] = useState<Post | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [draggedPostId, setDraggedPostId] = useState<string | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);

  useEffect(() => {
    if (lockedClientId) {
      setCalendarScopeMode("single");
      setClientFilter(lockedClientId);
    } else if (selectedClientId !== "all") {
      setCalendarScopeMode("single");
      setClientFilter(selectedClientId);
    }
  }, [lockedClientId, selectedClientId]);

  const effectiveClientScope = lockedClientId
    ? lockedClientId
    : calendarScopeMode === "all"
    ? "all"
    : clientFilter;

  const todayStr = toIsoDateString(new Date());

  const availableCampaigns = useMemo(() => {
    if (effectiveClientScope === "all") return campaigns;
    return campaigns.filter((c) => c.clientId === effectiveClientScope);
  }, [campaigns, effectiveClientScope]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (
        effectiveClientScope !== "all" &&
        post.clientId !== effectiveClientScope
      ) {
        return false;
      }
      if (
        platformFilter !== "all" &&
        !post.platforms.includes(platformFilter)
      ) {
        return false;
      }
      if (statusFilter !== "all" && post.status !== statusFilter) {
        return false;
      }
      if (campaignFilter !== "all" && post.campaignId !== campaignFilter) {
        return false;
      }
      if (
        q &&
        !post.title.toLowerCase().includes(q) &&
        !post.caption.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    posts,
    effectiveClientScope,
    platformFilter,
    statusFilter,
    campaignFilter,
    searchQuery,
  ]);

  const postsByDate = useMemo(() => {
    const map = new Map<string, Post[]>();
    for (const post of filteredPosts) {
      const list = map.get(post.scheduledDate) ?? [];
      list.push(post);
      map.set(post.scheduledDate, list);
    }
    for (const [key, list] of map.entries()) {
      list.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
      map.set(key, list);
    }
    return map;
  }, [filteredPosts]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, typeof tasks>();
    if (!showTasks) return map;
    for (const t of tasks) {
      if (
        effectiveClientScope !== "all" &&
        t.clientId !== effectiveClientScope
      ) {
        continue;
      }
      if (t.status === "Completed") continue;
      const list = map.get(t.dueDate) ?? [];
      list.push(t);
      map.set(t.dueDate, list);
    }
    return map;
  }, [tasks, showTasks, effectiveClientScope]);

  const navigatePeriod = (dir: -1 | 1) => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      if (mode === "month") next.setMonth(next.getMonth() + dir);
      else if (mode === "week") next.setDate(next.getDate() + dir * 7);
      else next.setDate(next.getDate() + dir);
      return next;
    });
  };

  const periodHeading = useMemo(() => {
    if (mode === "month") {
      return anchorDate.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });
    }
    if (mode === "week") {
      const start = getStartOfWeek(anchorDate);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      return `${start.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })} – ${end.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}`;
    }
    return anchorDate.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }, [anchorDate, mode]);

  const monthCells = useMemo(() => buildMonthGrid(anchorDate), [anchorDate]);

  const weekCells = useMemo(() => {
    const start = getStartOfWeek(anchorDate);
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [anchorDate]);

  // Rescheduling preserves clientId strictly!
  const handleDropOnDate = (targetDateStr: string) => {
    setDragOverDate(null);
    if (!draggedPostId) return;
    const post = posts.find((p) => p.id === draggedPostId);
    setDraggedPostId(null);
    if (!post || post.scheduledDate === targetDateStr) return;
    updatePost(post.id, { scheduledDate: targetDateStr });
    toast.success(
      `Rescheduled "${post.title}" to ${formatReadableDate(targetDateStr)}.`
    );
  };

  const activeDayStr = toIsoDateString(anchorDate);
  const dayPosts = postsByDate.get(activeDayStr) ?? [];

  const buildCreateHref = (dateStr: string) => {
    const params = new URLSearchParams({ date: dateStr });
    if (effectiveClientScope !== "all") {
      params.set("clientId", effectiveClientScope);
    }
    return `/create?${params.toString()}`;
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <section className="space-y-3 rounded-lg border border-[#E8E5DE] bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-0.5 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-0.5">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Previous period"
                onClick={() => navigatePeriod(-1)}
                className="rounded text-[#272727] hover:bg-white"
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setAnchorDate(new Date())}
                className="rounded px-2.5 text-xs font-medium text-[#272727] hover:bg-white"
              >
                Today
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Next period"
                onClick={() => navigatePeriod(1)}
                className="rounded text-[#272727] hover:bg-white"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>

            <h2 className="min-w-40 text-base font-semibold text-[#272727]">
              {periodHeading}
            </h2>

            <div className="flex items-center rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-0.5">
              {(["month", "week", "day"] as CalendarMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                    mode === m
                      ? "bg-white text-[#272727] shadow-2xs"
                      : "text-[#686761] hover:text-[#272727]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!lockedClientId && (
              <div className="flex items-center rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-0.5">
                <button
                  type="button"
                  onClick={() => setCalendarScopeMode("all")}
                  className={`rounded px-2.5 py-1 text-xs font-medium ${
                    calendarScopeMode === "all"
                      ? "bg-white text-[#272727] shadow-2xs"
                      : "text-[#686761]"
                  }`}
                >
                  All clients
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCalendarScopeMode("single");
                    if (clientFilter === "all" && activeClients[0]) {
                      setClientFilter(activeClients[0].id);
                    }
                  }}
                  className={`rounded px-2.5 py-1 text-xs font-medium ${
                    calendarScopeMode === "single"
                      ? "bg-white text-[#272727] shadow-2xs"
                      : "text-[#686761]"
                  }`}
                >
                  Single client
                </button>
              </div>
            )}

            {!lockedClientId && calendarScopeMode === "single" && (
              <Select
                value={clientFilter}
                onValueChange={(v) => {
                  setClientFilter(v ?? activeClients[0]?.id ?? "all");
                  setCampaignFilter("all");
                }}
              >
                <SelectTrigger className="h-8 w-44 rounded-md border-[#E8E5DE] bg-white text-xs font-medium">
                  <SelectValue placeholder="Choose client" />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  {activeClients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.brandName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Link href={buildCreateHref(activeDayStr)}>
              <Button className="h-8 gap-1.5 rounded-md bg-[#272727] px-3 text-xs font-medium text-white hover:bg-[#3B3B38]">
                <Plus className="size-3.5" />
                New post
              </Button>
            </Link>
          </div>
        </div>

        {/* Filters Row */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#E8E5DE] pt-3">
          <div className="relative w-full sm:w-52">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#8B8982]" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search calendar posts..."
              className="h-8 rounded-md border-[#E8E5DE] bg-white pl-8 text-xs"
            />
          </div>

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
              setStatusFilter((v ?? "all") as PostStatus | "all")
            }
          >
            <SelectTrigger className="h-8 w-32 rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue placeholder="All statuses" />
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
            value={campaignFilter}
            onValueChange={(v) => setCampaignFilter(v ?? "all")}
          >
            <SelectTrigger className="h-8 w-44 rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue placeholder="All campaigns" />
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

          <button
            type="button"
            onClick={() => setShowTasks((s) => !s)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors ${
              showTasks
                ? "border-[#272727] bg-[#EFEEE9] text-[#272727]"
                : "border-[#E8E5DE] bg-white text-[#686761]"
            }`}
          >
            <CheckSquare className="size-3.5" />
            Task deadlines
          </button>
        </div>
      </section>

      {/* MONTH VIEW */}
      {mode === "month" && (
        <section className="overflow-hidden rounded-lg border border-[#E8E5DE] bg-white">
          <div className="grid grid-cols-7 border-b border-[#E8E5DE] bg-[#F8F7F4] text-center text-[11px] font-medium text-[#686761]">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-[#E8E5DE]">
            {monthCells.map(({ date, inMonth }) => {
              const dateStr = toIsoDateString(date);
              const items = postsByDate.get(dateStr) ?? [];
              const dayTasks = tasksByDate.get(dateStr) ?? [];
              const isToday = dateStr === todayStr;
              const isDragTarget = dragOverDate === dateStr;

              return (
                <div
                  key={dateStr}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverDate !== dateStr) setDragOverDate(dateStr);
                  }}
                  onDragLeave={() => {
                    if (dragOverDate === dateStr) setDragOverDate(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOnDate(dateStr);
                  }}
                  onClick={() => router.push(buildCreateHref(dateStr))}
                  className={`group min-h-[120px] cursor-pointer p-2 transition-colors ${
                    !inMonth ? "bg-[#F8F7F4] text-[#8B8982]" : "bg-white"
                  } ${
                    isDragTarget
                      ? "bg-[#EFEEE9] ring-2 ring-inset ring-[#272727]"
                      : "hover:bg-[#F8F7F4]"
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span
                      className={`inline-flex size-6 items-center justify-center rounded-md text-xs font-medium ${
                        isToday
                          ? "bg-[#272727] text-white"
                          : inMonth
                          ? "text-[#272727]"
                          : "text-[#8B8982]"
                      }`}
                    >
                      {date.getDate()}
                    </span>
                    <span className="rounded p-0.5 text-[#272727] opacity-0 transition-opacity group-hover:opacity-100">
                      <Plus className="size-3.5" />
                    </span>
                  </div>

                  <div className="space-y-1">
                    {items.slice(0, 3).map((post) => {
                      const st = STATUS_STYLES[post.status];
                      const cli = clients.find((c) => c.id === post.clientId);
                      return (
                        <button
                          key={post.id}
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            e.stopPropagation();
                            setDraggedPostId(post.id);
                          }}
                          onDragEnd={() => {
                            setDraggedPostId(null);
                            setDragOverDate(null);
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPost(post);
                          }}
                          className="flex w-full items-center gap-1 rounded border border-l-2 px-1.5 py-1 text-left text-[11px] font-medium transition-colors hover:opacity-90"
                          style={{
                            backgroundColor: st.bg,
                            color: st.text,
                            borderColor: st.border,
                            borderLeftColor: "#272727",
                          }}
                        >
                          <GripVertical className="hidden size-3 shrink-0 opacity-45 sm:block" />
                          {effectiveClientScope === "all" && cli && (
                            <span className="hidden shrink-0 rounded border border-[#E8E5DE] bg-white px-1 text-[9px] font-semibold text-[#272727] md:inline">
                              {cli.logoText}
                            </span>
                          )}
                          <span className="flex-1 truncate">{post.title}</span>
                        </button>
                      );
                    })}
                    {dayTasks.slice(0, 1).map((t) => (
                      <div
                        key={t.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push("/tasks");
                        }}
                        className="flex items-center gap-1 rounded border border-dashed border-[#DDD9D0] bg-[#F8F7F4] px-1.5 py-0.5 text-[10px] font-medium text-[#686761]"
                      >
                        <CheckSquare className="size-2.5 shrink-0" />
                        <span className="truncate">{t.title}</span>
                      </div>
                    ))}
                    {items.length > 3 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setAnchorDate(date);
                          setMode("day");
                        }}
                        className="w-full rounded bg-[#EFEEE9] px-1.5 py-0.5 text-left text-[10px] font-medium text-[#272727]"
                      >
                        +{items.length - 3} more
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* WEEK VIEW */}
      {mode === "week" && (
        <section className="grid grid-cols-1 gap-3 md:grid-cols-7">
          {weekCells.map((date) => {
            const dateStr = toIsoDateString(date);
            const items = postsByDate.get(dateStr) ?? [];
            const isToday = dateStr === todayStr;
            const isDragTarget = dragOverDate === dateStr;

            return (
              <div
                key={dateStr}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverDate(dateStr);
                }}
                onDragLeave={() => setDragOverDate(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnDate(dateStr);
                }}
                className={`flex min-h-[260px] flex-col rounded-lg border bg-white p-3 transition-colors ${
                  isDragTarget
                    ? "border-[#272727] bg-[#F8F7F4]"
                    : "border-[#E8E5DE]"
                }`}
              >
                <div className="mb-3 flex items-center justify-between border-b border-[#E8E5DE] pb-2">
                  <div>
                    <p className="text-[11px] font-medium text-[#8B8982]">
                      {date.toLocaleDateString("en-US", { weekday: "short" })}
                    </p>
                    <p
                      className={`text-xs font-semibold ${
                        isToday
                          ? "inline-block rounded bg-[#272727] px-1.5 py-0.5 text-white"
                          : "text-[#272727]"
                      }`}
                    >
                      {date.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Create post on ${dateStr}`}
                    onClick={() => router.push(buildCreateHref(dateStr))}
                    className="rounded text-[#272727] hover:bg-[#EFEEE9]"
                  >
                    <Plus className="size-3.5" />
                  </Button>
                </div>

                <div className="flex-1 space-y-2">
                  {items.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => router.push(buildCreateHref(dateStr))}
                      className="flex h-24 w-full items-center justify-center rounded-md border border-dashed border-[#E8E5DE] text-[11px] text-[#8B8982] hover:bg-[#F8F7F4] hover:text-[#272727]"
                    >
                      + Plan post
                    </button>
                  ) : (
                    items.map((post) => {
                      const st = STATUS_STYLES[post.status];
                      const cli = clients.find((c) => c.id === post.clientId);
                      return (
                        <button
                          key={post.id}
                          type="button"
                          draggable
                          onDragStart={() => setDraggedPostId(post.id)}
                          onDragEnd={() => {
                            setDraggedPostId(null);
                            setDragOverDate(null);
                          }}
                          onClick={() => setSelectedPost(post)}
                          className="w-full rounded-md border border-l-2 p-2 text-left transition-colors"
                          style={{
                            backgroundColor: st.bg,
                            color: st.text,
                            borderColor: st.border,
                            borderLeftColor: "#272727",
                          }}
                        >
                          <div className="flex items-center justify-between text-[10px] font-medium opacity-80">
                            <span>{post.scheduledTime}</span>
                            <span>{cli?.brandName ?? post.status}</span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs font-semibold">
                            {post.title}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* DAY VIEW */}
      {mode === "day" && (
        <section className="rounded-lg border border-[#E8E5DE] bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E5DE] pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-md border border-[#E8E5DE] bg-[#F8F7F4] text-[#272727]">
                <CalendarIcon className="size-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#272727]">
                  {periodHeading}
                </h3>
                <p className="text-xs text-[#686761]">
                  {dayPosts.length} post{dayPosts.length === 1 ? "" : "s"}{" "}
                  planned
                </p>
              </div>
            </div>
            <Link href={buildCreateHref(activeDayStr)}>
              <Button className="h-8 gap-1.5 rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]">
                <Plus className="size-3.5" />
                Add post for day
              </Button>
            </Link>
          </div>

          {dayPosts.length === 0 ? (
            <div className="rounded-md border border-dashed border-[#E8E5DE] bg-[#F8F7F4] p-10 text-center">
              <p className="text-xs font-medium text-[#686761]">
                Your calendar is clear. Create a post to plan your next
                publication.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E8E5DE] rounded-md border border-[#E8E5DE]">
              {dayPosts.map((post) => {
                const cli = clients.find((c) => c.id === post.clientId);
                return (
                  <div
                    key={post.id}
                    onClick={() => setSelectedPost(post)}
                    className="flex cursor-pointer flex-col justify-between gap-3 bg-white p-4 hover:bg-[#F8F7F4] sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <ClientAvatar client={cli} size="xs" />
                        <span className="text-xs font-medium text-[#272727]">
                          {cli?.brandName}
                        </span>
                        <span className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-xs font-medium text-[#272727] tabular-nums">
                          {post.scheduledTime}
                        </span>
                        <StatusBadge status={post.status} />
                        <ApprovalBadge status={post.approval.status} />
                      </div>
                      <h4 className="truncate text-sm font-semibold text-[#272727]">
                        {post.title}
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {post.platforms.map((pl) => (
                          <PlatformBadge key={pl} platform={pl} compact />
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Post Quick Inspector Modal */}
      <Dialog
        open={Boolean(selectedPost)}
        onOpenChange={(open) => !open && setSelectedPost(null)}
      >
        <DialogContent className="rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-lg">
          {selectedPost && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  {(() => {
                    const cli = clients.find(
                      (c) => c.id === selectedPost.clientId
                    );
                    return (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-xs font-medium text-[#272727]">
                        <ClientAvatar client={cli} size="xs" />
                        {cli?.brandName}
                      </span>
                    );
                  })()}
                  <StatusBadge status={selectedPost.status} />
                  <ApprovalBadge status={selectedPost.approval.status} />
                </div>
                <DialogTitle className="mt-1 text-base font-semibold text-[#272727]">
                  {selectedPost.title}
                </DialogTitle>
                <DialogDescription className="text-xs text-[#686761]">
                  {formatReadableDate(selectedPost.scheduledDate)} at{" "}
                  {selectedPost.scheduledTime}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                <div className="flex flex-wrap gap-1.5">
                  {selectedPost.platforms.map((pl) => (
                    <PlatformBadge key={pl} platform={pl} />
                  ))}
                </div>

                <div className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3 text-xs leading-relaxed text-[#272727]">
                  {selectedPost.caption}
                </div>

                {selectedPost.mediaIds.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {selectedPost.mediaIds.map((mid) => {
                      const asset = mediaAssets.find((m) => m.id === mid);
                      if (!asset) return null;
                      return (
                        <MediaPreview
                          key={mid}
                          asset={asset}
                          className="h-20 w-28 rounded-md border border-[#E8E5DE] object-cover"
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              <DialogFooter className="flex-wrap gap-2 rounded-b-lg border-t border-[#E8E5DE] bg-[#F8F7F4]">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    const target = selectedPost;
                    setSelectedPost(null);
                    setDeleteTarget(target);
                  }}
                  className="mr-auto gap-1.5 rounded-md text-xs text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const target = selectedPost;
                    setSelectedPost(null);
                    setDuplicateTarget(target);
                  }}
                  className="gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs"
                >
                  <Copy className="size-3.5" />
                  Duplicate
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    const id = selectedPost.id;
                    setSelectedPost(null);
                    router.push(`/create?edit=${id}`);
                  }}
                  className="gap-1.5 rounded-md bg-[#272727] text-xs text-white hover:bg-[#3B3B38]"
                >
                  <Edit3 className="size-3.5" />
                  Edit post
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <DuplicatePostDialog
        post={duplicateTarget}
        open={Boolean(duplicateTarget)}
        onOpenChange={(open) => !open && setDuplicateTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Post?"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title}" from your local calendar and queue?`
            : ""
        }
        confirmLabel="Delete Post"
        onConfirm={() => {
          if (deleteTarget) {
            deletePost(deleteTarget.id);
            toast.success(`Deleted "${deleteTarget.title}".`);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
