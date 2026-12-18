"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useStudio } from "@/components/providers/studio-provider";
import { ClientAvatar, PlatformBadge } from "@/components/shared/platform-badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { deriveWorkflowStage } from "@/lib/pipeline-workflow";
import {
  getPostsForScope,
  getTasksForScope,
  isTaskOverdue,
  LEGACY_CLIENT_ID,
} from "@/lib/data-access";
import { formatReadableDate, toIsoDateString } from "@/lib/formatters";
import type { TaskPriority } from "@/types/socialpilot";

interface AttentionItem {
  id: string;
  kind: "task" | "post";
  urgencyRank: number;
  sortDate: string;
  priorityWeight: number;
  title: string;
  clientName: string;
  statusLabel: string;
  metaLabel: string;
  href: string;
  actionLabel: string;
  isOverdue: boolean;
}

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  Urgent: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

export function OverviewView() {
  const {
    clients,
    posts,
    tasks,
    selectedClientId,
    setSelectedClientId,
    reassignLegacyRecords,
  } = useStudio();

  const [legacyTargetId, setLegacyTargetId] = useState("");

  const activeClients = useMemo(
    () => clients.filter((c) => !c.archived && c.id !== LEGACY_CLIENT_ID),
    [clients]
  );

  const legacyClient = useMemo(
    () => clients.find((c) => c.id === LEGACY_CLIENT_ID),
    [clients]
  );

  const clientMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c])),
    [clients]
  );

  const scopedClient = useMemo(
    () =>
      selectedClientId === "all"
        ? null
        : clients.find((c) => c.id === selectedClientId) ?? null,
    [clients, selectedClientId]
  );

  const scopedPosts = useMemo(
    () => getPostsForScope(posts, selectedClientId),
    [posts, selectedClientId]
  );

  const scopedTasks = useMemo(
    () => getTasksForScope(tasks, selectedClientId),
    [tasks, selectedClientId]
  );

  const todayStr = toIsoDateString(new Date());

  // Build deduplicated, urgency-ordered list of items requiring immediate action:
  // 1) Overdue tasks
  // 2) Failed posts, Changes Requested, Pending Client Approvals, and Internal Reviews
  const attentionItems = useMemo<AttentionItem[]>(() => {
    const items: AttentionItem[] = [];
    const seenIds = new Set<string>();

    for (const task of scopedTasks) {
      if (!isTaskOverdue(task, todayStr)) continue;
      const key = `task:${task.id}`;
      if (seenIds.has(key)) continue;
      seenIds.add(key);

      const cli = clientMap.get(task.clientId);
      items.push({
        id: key,
        kind: "task",
        urgencyRank: 0,
        sortDate: task.dueDate,
        priorityWeight: PRIORITY_WEIGHT[task.priority] ?? 2,
        title: task.title,
        clientName: cli?.brandName ?? "Client",
        statusLabel: "Overdue task",
        metaLabel: `Due ${formatReadableDate(task.dueDate)}`,
        href: "/tasks",
        actionLabel: "Open task",
        isOverdue: true,
      });
    }

    for (const post of scopedPosts) {
      const key = `post:${post.id}`;
      if (seenIds.has(key)) continue;

      const stage = deriveWorkflowStage(post);
      const cli = clientMap.get(post.clientId);
      const schedulePastDue =
        post.status !== "Published" && post.scheduledDate < todayStr;

      let urgencyRank: number | null = null;
      let statusLabel = "";

      if (post.status === "Failed" || stage === "Failed") {
        urgencyRank = 1;
        statusLabel = "Publish failed";
      } else if (post.approval?.status === "Changes Requested") {
        urgencyRank = 2;
        statusLabel = "Changes requested";
      } else if (post.approval?.status === "Pending Review") {
        urgencyRank = 3;
        statusLabel = "Pending approval";
      } else if (stage === "Internal Review") {
        urgencyRank = 4;
        statusLabel = "Internal review";
      }

      if (urgencyRank === null) continue;
      seenIds.add(key);

      items.push({
        id: key,
        kind: "post",
        urgencyRank,
        sortDate: post.scheduledDate,
        priorityWeight: schedulePastDue ? 0 : 1,
        title: post.title,
        clientName: cli?.brandName ?? "Client",
        statusLabel,
        metaLabel: `Target ${formatReadableDate(post.scheduledDate)}`,
        href: `/create?edit=${post.id}`,
        actionLabel:
          urgencyRank === 3 || urgencyRank === 4 ? "Review" : "Open post",
        isOverdue: schedulePastDue,
      });
    }

    return items.sort((a, b) => {
      if (a.urgencyRank !== b.urgencyRank) return a.urgencyRank - b.urgencyRank;
      if (a.sortDate !== b.sortDate) return a.sortDate.localeCompare(b.sortDate);
      return a.priorityWeight - b.priorityWeight;
    });
  }, [scopedTasks, scopedPosts, clientMap, todayStr]);

  const metrics = useMemo(() => {
    const activeClientCount = scopedClient
      ? scopedClient.status === "Active"
        ? 1
        : 0
      : activeClients.filter((c) => c.status === "Active").length;

    const scheduledCount = scopedPosts.filter(
      (p) => p.status === "Scheduled"
    ).length;

    const overdueTasksCount = attentionItems.filter(
      (item) => item.kind === "task"
    ).length;
    const reviewItemsCount = attentionItems.length - overdueTasksCount;

    return {
      activeClientCount,
      scheduledCount,
      needsAttentionCount: attentionItems.length,
      overdueTasksCount,
      reviewItemsCount,
    };
  }, [scopedClient, activeClients, scopedPosts, attentionItems]);

  const upcomingPosts = useMemo(() => {
    return scopedPosts
      .filter((p) => p.status === "Scheduled")
      .sort((a, b) =>
        `${a.scheduledDate}T${a.scheduledTime}`.localeCompare(
          `${b.scheduledDate}T${b.scheduledTime}`
        )
      )
      .slice(0, 5);
  }, [scopedPosts]);

  const compactClients = useMemo(() => {
    const source = scopedClient ? [scopedClient] : activeClients;
    return source
      .map((client) => {
        const pendingApprovals = posts.filter(
          (p) =>
            p.clientId === client.id &&
            p.approval?.status === "Pending Review"
        ).length;
        return { client, pendingApprovals };
      })
      .sort((a, b) => {
        if (b.pendingApprovals !== a.pendingApprovals) {
          return b.pendingApprovals - a.pendingApprovals;
        }
        if (a.client.status === "Active" && b.client.status !== "Active") {
          return -1;
        }
        if (b.client.status === "Active" && a.client.status !== "Active") {
          return 1;
        }
        return a.client.brandName.localeCompare(b.client.brandName);
      })
      .slice(0, 3);
  }, [scopedClient, activeClients, posts]);

  const createPostHref = scopedClient
    ? `/create?clientId=${scopedClient.id}`
    : "/create";

  const viewAllAttentionHref = useMemo(() => {
    const hasTasks = attentionItems.some((i) => i.kind === "task");
    const hasPosts = attentionItems.some((i) => i.kind === "post");
    if (hasTasks && !hasPosts) return "/tasks";
    if (hasPosts && !hasTasks) return "/content";
    return "/reminders";
  }, [attentionItems]);

  return (
    <div className="space-y-6">
      {/* Preserved Legacy Records Migration Prompt (only when legacy records exist) */}
      {legacyClient && activeClients.length > 0 && (
        <section className="rounded-lg border border-[#E6DAC5] bg-[#F1E8D9]/45 p-4">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div className="flex items-start gap-2.5 text-xs text-[#272727]">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#806746]" />
              <div>
                <p className="font-semibold">
                  Legacy records preserved for review
                </p>
                <p className="mt-0.5 text-[#686761]">
                  Existing records created before multi-client support are kept
                  under &ldquo;Unassigned Legacy Records&rdquo;. Assign them to a
                  client workspace when ready.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={legacyTargetId || activeClients[0].id}
                onValueChange={(v) => setLegacyTargetId(v ?? activeClients[0].id)}
              >
                <SelectTrigger className="h-8 w-44 rounded-md border-[#E8E5DE] bg-white text-xs">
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
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const target = legacyTargetId || activeClients[0].id;
                  reassignLegacyRecords(target);
                  toast.success("Legacy records reassigned.");
                }}
                className="h-8 rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]"
              >
                Assign records
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* A. Compact Page Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#E8E5DE] pb-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#272727]">
            Overview
          </h2>
          <p className="mt-1 text-sm text-[#686761]">
            {scopedClient
              ? `Here's what needs your attention for ${scopedClient.brandName}.`
              : "Here's what needs your attention today."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            value={selectedClientId}
            onValueChange={(v) => setSelectedClientId(v ?? "all")}
          >
            <SelectTrigger
              aria-label="Filter dashboard by client"
              className="h-9 w-44 rounded-md border-[#E8E5DE] bg-white text-xs font-medium text-[#272727]"
            >
              <SelectValue />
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

          <Link href={createPostHref}>
            <Button className="h-9 gap-1.5 rounded-md bg-[#272727] px-3.5 text-xs font-medium text-white hover:bg-[#3B3B38]">
              <Plus className="size-3.5" />
              Create post
            </Button>
          </Link>
        </div>
      </header>

      {/* B. Only Three Summary Metrics */}
      <section
        aria-label="Workspace summary metrics"
        className="grid grid-cols-1 divide-y divide-[#E8E5DE] rounded-lg border border-[#E8E5DE] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0"
      >
        <Link
          href={scopedClient ? `/clients/${scopedClient.id}` : "/clients"}
          className="block px-5 py-4 transition-colors hover:bg-[#EFEEE9]/60"
        >
          <p className="text-xs font-medium text-[#686761]">Active clients</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#272727] tabular-nums">
            {metrics.activeClientCount}
          </p>
          <p className="mt-1 text-xs text-[#8B8982]">
            {scopedClient
              ? `${scopedClient.brandName} · ${scopedClient.status}`
              : `${activeClients.length} total non-archived`}
          </p>
        </Link>

        <Link
          href="/queue"
          className="block px-5 py-4 transition-colors hover:bg-[#EFEEE9]/60"
        >
          <p className="text-xs font-medium text-[#686761]">Scheduled posts</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#272727] tabular-nums">
            {metrics.scheduledCount}
          </p>
          <p className="mt-1 text-xs text-[#8B8982]">
            Planned in publishing queue
          </p>
        </Link>

        <Link
          href={viewAllAttentionHref}
          className="block px-5 py-4 transition-colors hover:bg-[#EFEEE9]/60"
        >
          <p className="text-xs font-medium text-[#686761]">Needs attention</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#272727] tabular-nums">
            {metrics.needsAttentionCount}
          </p>
          <p className="mt-1 text-xs text-[#8B8982]">
            {metrics.overdueTasksCount} overdue tasks ·{" "}
            {metrics.reviewItemsCount} content reviews
          </p>
        </Link>
      </section>

      {/* C & D. Primary Focus (Needs Your Attention) + Upcoming Content */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* C. Needs Your Attention */}
        <section className="rounded-lg border border-[#E8E5DE] bg-white xl:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E8E5DE] px-5 py-3.5">
            <div>
              <h3 className="text-base font-semibold text-[#272727]">
                Needs your attention
              </h3>
            </div>
            {attentionItems.length > 5 && (
              <Link
                href={viewAllAttentionHref}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#686761] hover:text-[#272727]"
              >
                View all ({attentionItems.length})
                <ArrowUpRight className="size-3.5" />
              </Link>
            )}
          </div>

          {attentionItems.length === 0 ? (
            <div className="px-5 py-8">
              <p className="text-sm font-medium text-[#53664D]">
                You&apos;re all caught up.
              </p>
              <p className="mt-1 text-xs text-[#686761]">
                No overdue tasks, pending approvals, or blocked posts in this
                view.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E8E5DE]">
              {attentionItems.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#EFEEE9]/50 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium ${
                          item.isOverdue || item.urgencyRank <= 2
                            ? "bg-[#F4E2E6] text-[#A65F75]"
                            : "bg-[#F1E8D9] text-[#806746]"
                        }`}
                      >
                        {item.statusLabel}
                      </span>
                      <span className="truncate text-xs text-[#686761]">
                        {item.clientName}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-medium text-[#272727]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#8B8982]">
                      {item.metaLabel}
                    </p>
                  </div>

                  <Link href={item.href} className="shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-md border-[#E8E5DE] bg-white px-3 text-xs font-medium text-[#272727] hover:bg-[#EFEEE9]"
                    >
                      {item.actionLabel}
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* D. Upcoming Content */}
        <section className="rounded-lg border border-[#E8E5DE] bg-white xl:col-span-5">
          <div className="flex items-center justify-between gap-3 border-b border-[#E8E5DE] px-5 py-3.5">
            <h3 className="text-base font-semibold text-[#272727]">
              Upcoming content
            </h3>
            <div className="flex items-center gap-3 text-xs font-medium">
              <Link
                href="/calendar"
                className="text-[#686761] hover:text-[#272727]"
              >
                View calendar
              </Link>
              <Link
                href="/queue"
                className="text-[#686761] hover:text-[#272727]"
              >
                View queue
              </Link>
            </div>
          </div>

          {upcomingPosts.length === 0 ? (
            <div className="px-5 py-8">
              <p className="text-sm font-medium text-[#272727]">
                No upcoming scheduled posts
              </p>
              <p className="mt-1 text-xs text-[#686761]">
                Your calendar is clear. Schedule a post to populate the queue.
              </p>
              <Link href={createPostHref} className="mt-4 inline-block">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs font-medium text-[#272727] hover:bg-[#EFEEE9]"
                >
                  <Plus className="size-3.5" />
                  Create post
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#E8E5DE]">
              {upcomingPosts.map((post) => {
                const cli = clientMap.get(post.clientId);
                return (
                  <Link
                    key={post.id}
                    href={`/create?edit=${post.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#EFEEE9]/50"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#272727]">
                        {post.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#686761]">
                        {cli?.brandName ?? "Client"} ·{" "}
                        {formatReadableDate(post.scheduledDate)} at{" "}
                        {post.scheduledTime}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {post.platforms.slice(0, 2).map((pl) => (
                        <PlatformBadge key={pl} platform={pl} compact />
                      ))}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* E. Compact Client Overview */}
      <section className="rounded-lg border border-[#E8E5DE] bg-white">
        <div className="flex items-center justify-between border-b border-[#E8E5DE] px-5 py-3.5">
          <h3 className="text-base font-semibold text-[#272727]">Clients</h3>
          <Link
            href="/clients"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#686761] hover:text-[#272727]"
          >
            View all clients
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>

        {compactClients.length === 0 ? (
          <div className="px-5 py-6">
            <p className="text-xs text-[#686761]">
              Add your first client to get started.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E8E5DE]">
            {compactClients.map(({ client, pendingApprovals }) => (
              <Link
                key={client.id}
                href={`/clients/${client.id}`}
                className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-[#EFEEE9]/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <ClientAvatar client={client} size="sm" />
                  <span className="truncate text-sm font-medium text-[#272727]">
                    {client.brandName}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-4 text-xs">
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                      client.status === "Active"
                        ? "bg-[#E4EBDD] text-[#53664D]"
                        : "bg-[#F8F7F4] text-[#686761]"
                    }`}
                  >
                    {client.status}
                  </span>
                  <span className="min-w-[105px] text-right font-medium text-[#272727] tabular-nums">
                    {pendingApprovals} pending{" "}
                    {pendingApprovals === 1 ? "approval" : "approvals"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
