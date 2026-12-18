"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CalendarClock,
  Copy,
  Edit3,
  FileStack,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import type {
  ApprovalStatus,
  PlatformId,
  Post,
  PostStatus,
} from "@/types/socialpilot";
import { PLATFORM_LIST } from "@/lib/platforms";
import { formatReadableDate } from "@/lib/formatters";
import {
  ApprovalBadge,
  ClientAvatar,
  PlatformBadge,
  StatusBadge,
} from "@/components/shared/platform-badge";
import { ApprovalDialog } from "@/components/shared/approval-dialog";
import { DuplicatePostDialog } from "@/components/shared/duplicate-post-dialog";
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

export function AllContentView() {
  const router = useRouter();
  const {
    clients,
    posts,
    campaigns,
    selectedClientId,
    submitPostForApproval,
    updatePost,
    deletePost,
  } = useStudio();

  const [clientFilter, setClientFilter] = useState<string>(selectedClientId);
  const [statusFilter, setStatusFilter] = useState<PostStatus | "all">("all");
  const [approvalFilter, setApprovalFilter] = useState<ApprovalStatus | "all">(
    "all"
  );
  const [platformFilter, setPlatformFilter] = useState<PlatformId | "all">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");

  const [approvalTarget, setApprovalTarget] = useState<Post | null>(null);
  const [duplicateTarget, setDuplicateTarget] = useState<Post | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);

  useEffect(() => {
    setClientFilter(selectedClientId);
  }, [selectedClientId]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts
      .filter((p) => {
        if (clientFilter !== "all" && p.clientId !== clientFilter) return false;
        if (statusFilter !== "all" && p.status !== statusFilter) return false;
        if (approvalFilter !== "all" && p.approval.status !== approvalFilter) {
          return false;
        }
        if (
          platformFilter !== "all" &&
          !p.platforms.includes(platformFilter)
        ) {
          return false;
        }
        if (
          q &&
          !p.title.toLowerCase().includes(q) &&
          !p.caption.toLowerCase().includes(q) &&
          !p.hashtags.some((h) => h.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        `${b.scheduledDate}T${b.scheduledTime}`.localeCompare(
          `${a.scheduledDate}T${a.scheduledTime}`
        )
      );
  }, [posts, clientFilter, statusFilter, approvalFilter, platformFilter, searchQuery]);

  const pendingCount = posts.filter(
    (p) => p.approval.status === "Pending Review"
  ).length;
  const changesCount = posts.filter(
    (p) => p.approval.status === "Changes Requested"
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#E8E5DE] pb-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs text-[#686761]">
            {pendingCount} pending approval · {changesCount} changes requested
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#272727]">
            All content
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
            Create post
          </Button>
        </Link>
      </header>

      {/* Filters */}
      <section className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E8E5DE] bg-white p-3.5">
        <div className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#8B8982]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search posts, captions, tags..."
            className="h-8 rounded-md border-[#E8E5DE] pl-8 text-xs"
          />
        </div>

        <Select
          value={clientFilter}
          onValueChange={(v) => setClientFilter(v ?? "all")}
        >
          <SelectTrigger className="h-8 w-44 rounded-md border-[#E8E5DE] text-xs">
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
          value={statusFilter}
          onValueChange={(v) =>
            setStatusFilter((v ?? "all") as PostStatus | "all")
          }
        >
          <SelectTrigger className="h-8 w-36 rounded-md border-[#E8E5DE] text-xs">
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
          value={approvalFilter}
          onValueChange={(v) =>
            setApprovalFilter((v ?? "all") as ApprovalStatus | "all")
          }
        >
          <SelectTrigger className="h-8 w-44 rounded-md border-[#E8E5DE] text-xs">
            <SelectValue placeholder="All approvals" />
          </SelectTrigger>
          <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
            <SelectItem value="all">All approvals</SelectItem>
            <SelectItem value="Not Submitted">Not Submitted</SelectItem>
            <SelectItem value="Pending Review">Pending Review</SelectItem>
            <SelectItem value="Approved">Approved</SelectItem>
            <SelectItem value="Changes Requested">Changes Requested</SelectItem>
            <SelectItem value="Rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={platformFilter}
          onValueChange={(v) =>
            setPlatformFilter((v ?? "all") as PlatformId | "all")
          }
        >
          <SelectTrigger className="h-8 w-36 rounded-md border-[#E8E5DE] text-xs">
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
      </section>

      {/* Content List */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#E8E5DE] bg-white p-10 text-center">
          <FileStack className="mx-auto size-6 text-[#8B8982]" />
          <p className="mt-2.5 text-sm font-medium text-[#272727]">
            No posts match your filters
          </p>
          <p className="mt-1 text-xs text-[#686761]">
            Clear filters or compose a new post for a client.
          </p>
        </div>
      ) : (
        <section className="divide-y divide-[#E8E5DE] rounded-lg border border-[#E8E5DE] bg-white">
          {filteredPosts.map((post) => {
            const client = clients.find((c) => c.id === post.clientId);
            const camp = post.campaignId
              ? campaigns.find((c) => c.id === post.campaignId)
              : undefined;

            return (
              <div
                key={post.id}
                className="flex flex-col justify-between gap-4 p-4 hover:bg-[#F8F7F4] lg:flex-row lg:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/clients/${post.clientId}`}
                      className="inline-flex items-center gap-1.5 rounded border border-[#E8E5DE] bg-white px-2 py-0.5 text-xs font-medium text-[#272727] hover:bg-[#EFEEE9]"
                    >
                      <ClientAvatar client={client} size="xs" />
                      <span>{client?.brandName ?? "Unknown client"}</span>
                    </Link>
                    <StatusBadge status={post.status} />
                    <ApprovalBadge status={post.approval.status} />
                    {camp && (
                      <Link
                        href={`/campaigns/${camp.id}`}
                        className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-[#686761] hover:text-[#272727]"
                      >
                        {camp.name}
                      </Link>
                    )}
                    <span className="text-xs text-[#686761]">
                      {formatReadableDate(post.scheduledDate)} ·{" "}
                      {post.scheduledTime}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-[#272727]">
                    {post.title}
                  </h3>
                  <p className="line-clamp-2 text-xs text-[#686761]">
                    {post.caption}
                  </p>

                  {post.approval.feedback && (
                    <p className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2.5 py-1 text-xs text-[#272727]">
                      Feedback: &ldquo;{post.approval.feedback}&rdquo;
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    {post.platforms.map((pl) => (
                      <PlatformBadge key={pl} platform={pl} compact />
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {post.approval.status === "Not Submitted" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        submitPostForApproval(post.id, client?.contactName);
                        toast.success(`Submitted "${post.title}" for review.`);
                      }}
                      className="h-8 gap-1 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
                    >
                      <Send className="size-3.5" />
                      Submit
                    </Button>
                  )}
                  {post.approval.status === "Approved" &&
                    post.status === "Draft" && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          updatePost(post.id, { status: "Scheduled" });
                          toast.success(`Scheduled "${post.title}".`);
                        }}
                        className="h-8 gap-1 rounded-md bg-[#272727] text-xs text-white hover:bg-[#3B3B38]"
                      >
                        <CalendarClock className="size-3.5" />
                        Schedule
                      </Button>
                    )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setApprovalTarget(post)}
                    className="h-8 gap-1 rounded-md border-[#E8E5DE] text-xs"
                  >
                    <ShieldCheck className="size-3.5" />
                    Review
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
                    onClick={() => setDeleteTarget(post)}
                    className="rounded-md text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </section>
      )}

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
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Post?"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title}"?`
            : ""
        }
        confirmLabel="Delete Post"
        onConfirm={() => {
          if (deleteTarget) {
            deletePost(deleteTarget.id);
            toast.success("Post deleted.");
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
