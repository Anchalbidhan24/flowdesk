"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Edit3,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import { formatReadableDate } from "@/lib/formatters";
import {
  ApprovalBadge,
  CampaignStatusBadge,
  ClientAvatar,
  DemoBadge,
  PlatformBadge,
  StatusBadge,
  TaskPriorityBadge,
  TaskStatusBadge,
} from "@/components/shared/platform-badge";
import { CampaignFormDialog } from "@/components/campaigns/campaign-form-dialog";
import { TaskFormDialog } from "@/components/tasks/task-form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";

export function CampaignDetailsView({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  const {
    campaigns,
    clients,
    posts,
    tasks,
    deleteCampaign,
    updateTask,
    getClientAnalytics,
  } = useStudio();

  const campaign = campaigns.find((c) => c.id === campaignId);
  const client = campaign
    ? clients.find((c) => c.id === campaign.clientId)
    : undefined;

  const [editOpen, setEditOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const campaignPosts = useMemo(
    () => posts.filter((p) => p.campaignId === campaignId),
    [posts, campaignId]
  );

  const campaignTasks = useMemo(
    () => tasks.filter((t) => t.relatedCampaignId === campaignId),
    [tasks, campaignId]
  );

  const clientAnalytics = useMemo(
    () => (client ? getClientAnalytics(client.id) : null),
    [client, getClientAnalytics]
  );

  if (!campaign) {
    return (
      <div className="rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-10 text-center">
        <p className="text-base font-semibold text-[#272727]">
          Campaign not found
        </p>
        <p className="mt-1 text-sm text-[#686761]">
          This campaign may have been deleted or belongs to a removed client.
        </p>
        <Link href="/clients" className="mt-4 inline-block">
          <Button className="rounded-md bg-[#272727] text-[#FFFFFF] hover:bg-[#3B3B38]">
            Back to clients
          </Button>
        </Link>
      </div>
    );
  }

  const completedPostsCount = campaignPosts.filter(
    (p) => p.status === "Scheduled" || p.status === "Published"
  ).length;
  const progressPct = Math.min(
    100,
    Math.round((completedPostsCount / Math.max(1, campaign.contentTarget)) * 100)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-[#686761]">
        <Link
          href={client ? `/clients/${client.id}` : "/clients"}
          className="inline-flex items-center gap-1 font-medium text-[#686761] hover:text-[#272727]"
        >
          <ArrowLeft className="size-3.5" />
          Back to {client?.brandName ?? "Clients"}
        </Link>
      </div>

      {/* Campaign Header */}
      <section className="rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {client && <ClientAvatar client={client} size="sm" />}
              <span className="text-xs font-semibold text-[#686761]">
                {client?.brandName}
              </span>
              <CampaignStatusBadge status={campaign.status} />
              <DemoBadge label="Campaign workspace" />
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-[#272727]">
              {campaign.name}
            </h2>
            <p className="text-sm text-[#272727]">{campaign.objective}</p>
            {campaign.description && (
              <p className="max-w-3xl text-xs text-[#686761]">
                {campaign.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] px-2.5 py-1 text-xs font-medium text-[#272727]">
                <CalendarDays className="size-3.5 text-[#686761]" />
                {formatReadableDate(campaign.startDate)} –{" "}
                {formatReadableDate(campaign.endDate)}
              </span>
              {campaign.platforms.map((pl) => (
                <PlatformBadge key={pl} platform={pl} compact />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/create?clientId=${campaign.clientId}&campaignId=${campaign.id}`}
            >
              <Button className="h-9 gap-1.5 rounded-md bg-[#272727] text-xs font-medium text-[#FFFFFF] hover:bg-[#3B3B38]">
                <Plus className="size-4" />
                Add campaign post
              </Button>
            </Link>
            <Button
              type="button"
              variant="outline"
              onClick={() => setTaskOpen(true)}
              className="h-9 gap-1.5 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs text-[#272727] hover:bg-[#EFEEE9]"
            >
              <Plus className="size-4" />
              Add task
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditOpen(true)}
              className="h-9 gap-1.5 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs text-[#272727] hover:bg-[#EFEEE9]"
            >
              <Edit3 className="size-3.5" />
              Edit
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDeleteOpen(true)}
              className="h-9 rounded-md text-xs text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* Progress & Simulated Performance Summary */}
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#E8E5DE] pt-5 md:grid-cols-3">
          <div className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-[#272727]">
                <Target className="size-4 text-[#686761]" />
                Content progress
              </span>
              <span className="font-semibold text-[#272727]">
                {completedPostsCount} / {campaign.contentTarget}
              </span>
            </div>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#E8E5DE]">
              <div
                className="h-full rounded-full bg-[#272727]"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4">
            <p className="text-[11px] font-medium text-[#686761]">
              Target audience
            </p>
            <p className="mt-1 text-xs font-semibold text-[#272727]">
              {campaign.targetAudience || "General client audience"}
            </p>
          </div>

          <div className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium text-[#686761]">
                Client channel eng. rate
              </p>
              <DemoBadge label="Simulated" />
            </div>
            <p className="mt-1 text-lg font-semibold text-[#272727]">
              {clientAnalytics ? `${clientAnalytics.engagementRate}%` : "—"}
            </p>
          </div>
        </div>
      </section>

      {/* Associated Posts & Tasks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#272727]">
              Campaign posts ({campaignPosts.length})
            </h3>
            <Link
              href={`/create?clientId=${campaign.clientId}&campaignId=${campaign.id}`}
              className="text-xs font-medium text-[#272727] hover:underline"
            >
              + New post
            </Link>
          </div>

          {campaignPosts.length === 0 ? (
            <p className="rounded-md border border-dashed border-[#DDD9D0] bg-[#F8F7F4] p-6 text-center text-xs text-[#686761]">
              No posts linked to this campaign yet.
            </p>
          ) : (
            <div className="space-y-3">
              {campaignPosts.map((post) => (
                <Link
                  key={post.id}
                  href={`/create?edit=${post.id}`}
                  className="block rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3.5 transition-colors hover:border-[#272727]/40 hover:bg-[#EFEEE9]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#272727]">
                      {post.title}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <ApprovalBadge status={post.approval.status} />
                      <StatusBadge status={post.status} />
                    </div>
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-[#686761]">
                    {post.caption}
                  </p>
                  <p className="mt-2 text-[11px] text-[#686761]">
                    {formatReadableDate(post.scheduledDate)} •{" "}
                    {post.scheduledTime}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#272727]">
              Campaign tasks ({campaignTasks.length})
            </h3>
            <button
              type="button"
              onClick={() => setTaskOpen(true)}
              className="text-xs font-medium text-[#272727] hover:underline"
            >
              + Add task
            </button>
          </div>

          {campaignTasks.length === 0 ? (
            <p className="rounded-md border border-dashed border-[#DDD9D0] bg-[#F8F7F4] p-6 text-center text-xs text-[#686761]">
              No tasks linked to this campaign yet.
            </p>
          ) : (
            <div className="space-y-3">
              {campaignTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-start justify-between gap-3 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3.5"
                >
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold ${
                        task.status === "Completed"
                          ? "line-through text-[#8B8982]"
                          : "text-[#272727]"
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <TaskStatusBadge status={task.status} />
                      <TaskPriorityBadge priority={task.priority} />
                      <span className="text-[11px] text-[#686761]">
                        Due {formatReadableDate(task.dueDate)}
                      </span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() =>
                      updateTask(task.id, {
                        status:
                          task.status === "Completed" ? "To Do" : "Completed",
                      })
                    }
                    className="rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-[#272727] hover:bg-[#EFEEE9]"
                  >
                    <CheckCircle2 className="mr-1 size-3.5" />
                    {task.status === "Completed" ? "Reopen" : "Complete"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <CampaignFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        editingCampaign={campaign}
      />

      <TaskFormDialog
        open={taskOpen}
        onOpenChange={setTaskOpen}
        defaultClientId={campaign.clientId}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Campaign?"
        description={`Delete "${campaign.name}"? Linked posts and tasks will be preserved under ${client?.brandName ?? "the client"} without a campaign tag.`}
        confirmLabel="Delete Campaign"
        onConfirm={() => {
          deleteCampaign(campaign.id);
          toast.success(`Deleted "${campaign.name}".`);
          router.push(client ? `/clients/${client.id}` : "/clients");
        }}
      />
    </div>
  );
}
