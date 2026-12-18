"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Calendar, BarChart3, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useStudio } from "@/components/providers/studio-provider";
import {
  ApprovalBadge,
  ClientAvatar,
  DemoBadge,
  PlatformBadge,
  StatusBadge,
} from "@/components/shared/platform-badge";
import { ApprovalDialog } from "@/components/shared/approval-dialog";
import { Button } from "@/components/ui/button";
import { formatCompactNumber, formatReadableDate } from "@/lib/formatters";
import type { Post } from "@/types/socialpilot";

export function ClientPortalView() {
  const { user } = useAuth();
  const { clients, posts, getClientAnalytics } = useStudio();
  const [approvalTarget, setApprovalTarget] = useState<Post | null>(null);
  const [tab, setTab] = useState<"approvals" | "calendar" | "reports">(
    "approvals"
  );

  const clientId = user?.assignedClientIds[0] ?? clients[0]?.id ?? "";
  const client = clients.find((c) => c.id === clientId);

  const clientPosts = useMemo(
    () =>
      posts
        .filter((p) => p.clientId === clientId)
        .sort((a, b) =>
          `${a.scheduledDate}T${a.scheduledTime}`.localeCompare(
            `${b.scheduledDate}T${b.scheduledTime}`
          )
        ),
    [posts, clientId]
  );

  const pendingApprovals = useMemo(
    () => clientPosts.filter((p) => p.approval.status === "Pending Review"),
    [clientPosts]
  );
  const scheduledPosts = useMemo(
    () => clientPosts.filter((p) => p.status === "Scheduled"),
    [clientPosts]
  );
  const clientAnalytics = useMemo(
    () => (clientId ? getClientAnalytics(clientId) : null),
    [clientId, getClientAnalytics]
  );

  if (!client) {
    return (
      <div className="rounded-lg border border-[#E8E5DE] bg-white p-8 text-center">
        <p className="text-sm font-semibold text-[#272727]">
          No client portal assigned
        </p>
        <p className="mt-1 text-xs text-[#686761]">
          Ask your agency Admin to assign a client workspace to your account.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-[#E8E5DE] pb-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <ClientAvatar client={client} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-[#272727]">
                {client.brandName} · Client Portal
              </h2>
              <span className="inline-flex items-center gap-1 rounded border border-[#D3DEC8] bg-[#E4EBDD] px-2 py-0.5 text-[11px] font-medium text-[#53664D]">
                <ShieldCheck className="size-3" />
                Isolated workspace
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#686761]">
              Review upcoming content, submit approval decisions, and view
              permitted reports.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-[#E8E5DE] bg-white p-1">
          {(
            [
              { id: "approvals", label: `Approvals (${pendingApprovals.length})`, icon: CheckCircle2 },
              { id: "calendar", label: `Schedule (${scheduledPosts.length})`, icon: Calendar },
              { id: "reports", label: "Reports", icon: BarChart3 },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#EAE5F4] text-[#786494]"
                    : "text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                }`}
              >
                <Icon className="size-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {tab === "approvals" && (
        <section className="rounded-lg border border-[#E8E5DE] bg-white">
          <div className="border-b border-[#E8E5DE] px-5 py-3.5">
            <h3 className="text-sm font-semibold text-[#272727]">
              Content awaiting your review
            </h3>
          </div>
          {pendingApprovals.length === 0 ? (
            <div className="px-5 py-8 text-xs text-[#686761]">
              You&apos;re all caught up. No posts are currently waiting for your approval.
            </div>
          ) : (
            <div className="divide-y divide-[#E8E5DE]">
              {pendingApprovals.map((post) => (
                <div
                  key={post.id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <ApprovalBadge status={post.approval.status} />
                      <StatusBadge status={post.status} />
                      <span className="text-xs text-[#686761]">
                        Target {formatReadableDate(post.scheduledDate)} at{" "}
                        {post.scheduledTime}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-[#272727]">
                      {post.title}
                    </h4>
                    <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#686761]">
                      {post.caption}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {post.platforms.map((pl) => (
                        <PlatformBadge key={pl} platform={pl} compact />
                      ))}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setApprovalTarget(post)}
                    className="h-8 shrink-0 rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]"
                  >
                    Review &amp; decide
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "calendar" && (
        <section className="rounded-lg border border-[#E8E5DE] bg-white">
          <div className="border-b border-[#E8E5DE] px-5 py-3.5">
            <h3 className="text-sm font-semibold text-[#272727]">
              Content schedule ({clientPosts.length})
            </h3>
          </div>
          {clientPosts.length === 0 ? (
            <div className="px-5 py-8 text-xs text-[#686761]">
              No content scheduled for {client.brandName} yet.
            </div>
          ) : (
            <div className="divide-y divide-[#E8E5DE]">
              {clientPosts.map((post) => (
                <div
                  key={post.id}
                  className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#272727]">
                      {post.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#686761]">
                      {formatReadableDate(post.scheduledDate)} at{" "}
                      {post.scheduledTime}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {post.platforms.map((pl) => (
                      <PlatformBadge key={pl} platform={pl} compact />
                    ))}
                    <ApprovalBadge status={post.approval.status} />
                    <StatusBadge status={post.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "reports" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#272727]">
              Permitted brand summary
            </h3>
            <DemoBadge label="Simulated performance data" />
          </div>
          <div className="grid grid-cols-1 divide-y divide-[#E8E5DE] rounded-lg border border-[#E8E5DE] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-4">
              <p className="text-xs text-[#686761]">Monthly target progress</p>
              <p className="mt-1 text-xl font-semibold text-[#272727] tabular-nums">
                {
                  clientPosts.filter(
                    (p) => p.status === "Scheduled" || p.status === "Published"
                  ).length
                }{" "}
                / {client.monthlyContentTarget}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#686761]">Simulated reach (30d)</p>
              <p className="mt-1 text-xl font-semibold text-[#272727] tabular-nums">
                {clientAnalytics
                  ? formatCompactNumber(
                      clientAnalytics.dailySeries.reduce(
                        (s, pt) => s + pt.reach,
                        0
                      )
                    )
                  : "—"}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#686761]">Simulated engagement rate</p>
              <p className="mt-1 text-xl font-semibold text-[#272727] tabular-nums">
                {clientAnalytics ? `${clientAnalytics.engagementRate}%` : "—"}
              </p>
            </div>
          </div>
        </section>
      )}

      <ApprovalDialog
        post={approvalTarget}
        open={Boolean(approvalTarget)}
        onOpenChange={(open) => !open && setApprovalTarget(null)}
      />
    </div>
  );
}
