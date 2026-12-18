"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CalendarClock,
  CheckCircle2,
  Clock3,
  Copy,
  Edit3,
  Plus,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import type { PlatformId, Post } from "@/types/socialpilot";
import { PLATFORM_LIST } from "@/lib/platforms";
import { formatReadableDate } from "@/lib/formatters";
import {
  ApprovalBadge,
  ClientAvatar,
  PlatformBadge,
  StatusBadge,
} from "@/components/shared/platform-badge";
import { MediaPreview } from "@/components/shared/media-preview";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DuplicatePostDialog } from "@/components/shared/duplicate-post-dialog";
import { ApprovalDialog } from "@/components/shared/approval-dialog";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function QueueView() {
  const router = useRouter();
  const {
    clients,
    posts,
    mediaAssets,
    selectedClientId,
    updatePost,
    demoPublishPost,
  } = useStudio();

  const [tab, setTab] = useState<
    "scheduled" | "pending-approval" | "drafts" | "failed"
  >("scheduled");
  const [clientFilter, setClientFilter] = useState<string>(selectedClientId);
  const [platformFilter, setPlatformFilter] = useState<PlatformId | "all">(
    "all"
  );
  const [rescheduleTarget, setRescheduleTarget] = useState<Post | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [cancelTarget, setCancelTarget] = useState<Post | null>(null);
  const [duplicateTarget, setDuplicateTarget] = useState<Post | null>(null);
  const [approvalTarget, setApprovalTarget] = useState<Post | null>(null);

  useEffect(() => {
    setClientFilter(selectedClientId);
  }, [selectedClientId]);

  const scopedPosts = useMemo(
    () =>
      clientFilter === "all"
        ? posts
        : posts.filter((p) => p.clientId === clientFilter),
    [posts, clientFilter]
  );

  const counts = useMemo(
    () => ({
      scheduled: scopedPosts.filter((p) => p.status === "Scheduled").length,
      pending: scopedPosts.filter(
        (p) => p.approval?.status === "Pending Review"
      ).length,
      drafts: scopedPosts.filter((p) => p.status === "Draft").length,
      failed: scopedPosts.filter((p) => p.status === "Failed").length,
    }),
    [scopedPosts]
  );

  const visiblePosts = useMemo(() => {
    return scopedPosts
      .filter((p) => {
        if (tab === "scheduled") return p.status === "Scheduled";
        if (tab === "pending-approval") {
          return p.approval?.status === "Pending Review";
        }
        if (tab === "drafts") return p.status === "Draft";
        return p.status === "Failed";
      })
      .filter((p) =>
        platformFilter === "all" ? true : p.platforms.includes(platformFilter)
      )
      .sort((a, b) =>
        `${a.scheduledDate}T${a.scheduledTime}`.localeCompare(
          `${b.scheduledDate}T${b.scheduledTime}`
        )
      );
  }, [scopedPosts, tab, platformFilter]);

  const openRescheduleModal = (post: Post) => {
    setRescheduleTarget(post);
    setNewDate(post.scheduledDate);
    setNewTime(post.scheduledTime);
  };

  const handleConfirmReschedule = () => {
    if (!rescheduleTarget || !newDate || !newTime) return;
    updatePost(rescheduleTarget.id, {
      scheduledDate: newDate,
      scheduledTime: newTime,
      status: "Scheduled",
    });
    toast.success(
      `Scheduled "${rescheduleTarget.title}" for ${formatReadableDate(
        newDate
      )} at ${newTime}.`
    );
    setRescheduleTarget(null);
  };

  const handleCopyForManualPost = async (post: Post) => {
    const text =
      post.hashtags.length > 0
        ? `${post.caption}\n\n${post.hashtags.join(" ")}`
        : post.caption;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Caption & hashtags copied for manual publishing.");
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 border-b border-[#E8E5DE] pb-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs text-[#686761]">
            Local planning queue · posts do not publish automatically when closed
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#272727]">
            Publishing queue
          </h2>
        </div>
        <Link
          href={
            clientFilter !== "all"
              ? `/create?clientId=${clientFilter}`
              : "/create"
          }
        >
          <Button className="h-8 gap-1.5 rounded-md bg-[#272727] px-3 text-xs font-medium text-white hover:bg-[#3B3B38]">
            <Plus className="size-3.5" />
            Add to queue
          </Button>
        </Link>
      </header>

      {/* Queue Tabs + Client & Platform Filter */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-0.5">
          <button
            type="button"
            onClick={() => setTab("scheduled")}
            className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
              tab === "scheduled"
                ? "bg-white text-[#272727] shadow-2xs"
                : "text-[#686761] hover:text-[#272727]"
            }`}
          >
            Scheduled ({counts.scheduled})
          </button>
          <button
            type="button"
            onClick={() => setTab("pending-approval")}
            className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
              tab === "pending-approval"
                ? "bg-white text-[#272727] shadow-2xs"
                : "text-[#686761] hover:text-[#272727]"
            }`}
          >
            Awaiting approval ({counts.pending})
          </button>
          <button
            type="button"
            onClick={() => setTab("drafts")}
            className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
              tab === "drafts"
                ? "bg-white text-[#272727] shadow-2xs"
                : "text-[#686761] hover:text-[#272727]"
            }`}
          >
            Drafts ({counts.drafts})
          </button>
          <button
            type="button"
            onClick={() => setTab("failed")}
            className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
              tab === "failed"
                ? "bg-white text-[#272727] shadow-2xs"
                : "text-[#686761] hover:text-[#272727]"
            }`}
          >
            Failed ({counts.failed})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={clientFilter}
            onValueChange={(v) => setClientFilter(v ?? "all")}
          >
            <SelectTrigger className="h-8 w-44 rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue placeholder="All clients" />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
              <SelectItem value="all">All clients</SelectItem>
              {clients
                .filter((c) => !c.archived)
                .map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.brandName}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>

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
        </div>
      </section>

      {visiblePosts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#E8E5DE] bg-white p-10 text-center">
          <Clock3 className="mx-auto size-6 text-[#8B8982]" />
          <p className="mt-2.5 text-sm font-medium text-[#272727]">
            No items in this queue view
          </p>
        </div>
      ) : (
        <section className="divide-y divide-[#E8E5DE] rounded-lg border border-[#E8E5DE] bg-white">
          {visiblePosts.map((post) => {
            const client = clients.find((c) => c.id === post.clientId);
            const thumb = post.mediaIds
              .map((id) => mediaAssets.find((m) => m.id === id))
              .find(Boolean);

            return (
              <div
                key={post.id}
                className="flex flex-col gap-4 p-4 hover:bg-[#F8F7F4] lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex min-w-0 flex-1 gap-3.5">
                  <div className="hidden size-16 shrink-0 overflow-hidden rounded-md border border-[#E8E5DE] bg-[#F8F7F4] sm:block">
                    {thumb ? (
                      <MediaPreview
                        asset={thumb}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[11px] font-medium text-[#8B8982]">
                        Text
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/clients/${post.clientId}`}
                        className="inline-flex items-center gap-1.5 rounded border border-[#E8E5DE] bg-white px-2 py-0.5 text-xs font-medium text-[#272727]"
                      >
                        <ClientAvatar client={client} size="xs" />
                        {client?.brandName}
                      </Link>
                      <StatusBadge status={post.status} />
                      <ApprovalBadge status={post.approval.status} />
                      <span className="inline-flex items-center gap-1 rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-xs text-[#686761]">
                        <CalendarClock className="size-3" />
                        {formatReadableDate(post.scheduledDate)} ·{" "}
                        {post.scheduledTime}
                      </span>
                    </div>

                    <h3 className="truncate text-sm font-semibold text-[#272727]">
                      {post.title}
                    </h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#686761]">
                      {post.caption}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {post.platforms.map((pl) => (
                        <PlatformBadge key={pl} platform={pl} compact />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 border-t border-[#E8E5DE] pt-3 lg:border-t-0 lg:pt-0">
                  {post.status === "Draft" || post.status === "Failed" ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => openRescheduleModal(post)}
                      className="h-8 gap-1.5 rounded-md bg-[#272727] px-3 text-xs text-white hover:bg-[#3B3B38]"
                    >
                      <CalendarClock className="size-3.5" />
                      Move to queue
                    </Button>
                  ) : (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleCopyForManualPost(post)}
                        className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs"
                      >
                        <Copy className="size-3.5" />
                        Copy
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          await demoPublishPost(post.id);
                          toast.success(
                            `Marked "${post.title}" as Demo Published.`
                          );
                        }}
                        className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
                      >
                        <Send className="size-3.5" />
                        Demo publish
                      </Button>
                    </>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setApprovalTarget(post)}
                    className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs"
                  >
                    <ShieldCheck className="size-3.5" />
                    Approval
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openRescheduleModal(post)}
                    className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs"
                  >
                    <Clock3 className="size-3.5" />
                    Reschedule
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/create?edit=${post.id}`)}
                    className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs"
                  >
                    <Edit3 className="size-3.5" />
                    Edit
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDuplicateTarget(post)}
                    className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs"
                  >
                    <CheckCircle2 className="size-3.5" />
                    Duplicate
                  </Button>

                  {post.status === "Scheduled" && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setCancelTarget(post)}
                      className="h-8 gap-1 rounded-md text-xs text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                    >
                      <XCircle className="size-3.5" />
                      Unschedule
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      <Dialog
        open={Boolean(rescheduleTarget)}
        onOpenChange={(open) => !open && setRescheduleTarget(null)}
      >
        <DialogContent className="rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-[#272727]">
              Reschedule planned post
            </DialogTitle>
            <DialogDescription className="text-xs text-[#686761]">
              Choose target date and time for &ldquo;
              {rescheduleTarget?.title}&rdquo;.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-3 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="resched-date" className="text-xs font-medium">
                Date
              </Label>
              <Input
                id="resched-date"
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="h-8 rounded-md border-[#E8E5DE]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resched-time" className="text-xs font-medium">
                Time
              </Label>
              <Input
                id="resched-time"
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="h-8 rounded-md border-[#E8E5DE]"
              />
            </div>
          </div>

          <DialogFooter className="rounded-b-lg border-t border-[#E8E5DE] bg-[#F8F7F4]">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRescheduleTarget(null)}
              className="rounded-md border-[#E8E5DE]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirmReschedule}
              className="rounded-md bg-[#272727] text-white hover:bg-[#3B3B38]"
            >
              Save schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ApprovalDialog
        post={approvalTarget}
        open={Boolean(approvalTarget)}
        onOpenChange={(open) => !open && setApprovalTarget(null)}
      />

      <DuplicatePostDialog
        post={duplicateTarget}
        open={Boolean(duplicateTarget)}
        onOpenChange={(open) => !open && setDuplicateTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title="Unschedule Post?"
        description={
          cancelTarget
            ? `Move "${cancelTarget.title}" back to Drafts?`
            : ""
        }
        confirmLabel="Move to Drafts"
        destructive={false}
        onConfirm={() => {
          if (cancelTarget) {
            updatePost(cancelTarget.id, { status: "Draft" });
            toast.success(`Moved "${cancelTarget.title}" back to Drafts.`);
            setCancelTarget(null);
          }
        }}
      />
    </div>
  );
}
