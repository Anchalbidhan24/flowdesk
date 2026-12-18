"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  Copy,
  Download,
  FilePlus2,
  Hash,
  ImagePlus,
  Palette,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import { postFormSchema, type PostFormValues } from "@/lib/schemas";
import { PLATFORM_LIST, PLATFORM_MAP } from "@/lib/platforms";
import type {
  ContentFormat,
  PlatformId,
  PostStatus,
  TaskPriority,
  WorkflowStage,
} from "@/types/socialpilot";
import {
  ALL_WORKFLOW_STAGES,
  CONTENT_FORMATS,
  deriveContentFormat,
  deriveWorkflowStage,
} from "@/lib/pipeline-workflow";
import { parseHashtagsInput, toIsoDateString } from "@/lib/formatters";
import { getMediaBlob } from "@/lib/storage/media-db";
import {
  findRestrictedWordsInText,
  getMediaForScope,
} from "@/lib/data-access";
import {
  ApprovalBadge,
  ClientAvatar,
  ClientStatusBadge,
  DemoBadge,
  PlatformBadge,
  PlatformIcon,
  StatusBadge,
} from "@/components/shared/platform-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { MediaPreview } from "@/components/shared/media-preview";
import { ApprovalDialog } from "@/components/shared/approval-dialog";
import { DuplicatePostDialog } from "@/components/shared/duplicate-post-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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

export function PostComposer() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const editId = searchParams.get("edit");
  const prefillClientId = searchParams.get("clientId");
  const prefillCampaignId = searchParams.get("campaignId");
  const prefillDate = searchParams.get("date");
  const prefillMedia = searchParams.get("media");
  const prefillCaption = searchParams.get("caption");
  const prefillPlatform = searchParams.get("platform") as PlatformId | null;

  const {
    clients,
    accounts,
    campaigns,
    brandKits,
    posts,
    mediaAssets,
    preferences,
    selectedClientId,
    createPost,
    updatePost,
    deletePost,
    demoPublishPost,
    submitPostForApproval,
    uploadMediaFiles,
  } = useStudio();

  const editingPost = useMemo(
    () => (editId ? posts.find((p) => p.id === editId) ?? null : null),
    [editId, posts]
  );

  const activeClients = useMemo(
    () => clients.filter((c) => !c.archived),
    [clients]
  );

  const defaultClientId = useMemo(() => {
    if (editingPost) return editingPost.clientId;
    if (prefillClientId && clients.some((c) => c.id === prefillClientId)) {
      return prefillClientId;
    }
    if (
      selectedClientId !== "all" &&
      activeClients.some((c) => c.id === selectedClientId)
    ) {
      return selectedClientId;
    }
    return activeClients[0]?.id ?? "";
  }, [
    editingPost,
    prefillClientId,
    clients,
    selectedClientId,
    activeClients,
  ]);

  const [clientSearch, setClientSearch] = useState("");
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>([]);
  const [previewPlatform, setPreviewPlatform] =
    useState<PlatformId>("instagram");
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [approvalDialogOpen, setApprovalDialogOpen] = useState(false);
  const [duplicateDialogOpen, setDuplicateDialogOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [isPublishingDemo, setIsPublishingDemo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const form = useForm<PostFormValues>({
    resolver: zodResolver(postFormSchema),
    defaultValues: {
      clientId: defaultClientId,
      campaignId: prefillCampaignId ?? "",
      title: "",
      caption: "",
      hashtagsInput: "",
      platforms: ["instagram"],
      scheduledDate: prefillDate || toIsoDateString(new Date()),
      scheduledTime: preferences.posting.defaultScheduleTime || "10:00",
      contentPillar: "",
      contentFormat: "Image",
      workflowStage: "Ideas",
      priority: "Medium",
      dueDate: prefillDate || toIsoDateString(new Date()),
      assignee: preferences.profile.displayName || "Maya Lin",
      notes: "",
    },
  });

  // Sync form on edit or query parameter init
  useEffect(() => {
    if (editingPost) {
      form.reset({
        clientId: editingPost.clientId,
        campaignId: editingPost.campaignId ?? "",
        title: editingPost.title,
        caption: editingPost.caption,
        hashtagsInput: editingPost.hashtags.join(" "),
        platforms: editingPost.platforms,
        scheduledDate: editingPost.scheduledDate,
        scheduledTime: editingPost.scheduledTime,
        contentPillar: editingPost.contentPillar ?? "",
        contentFormat: deriveContentFormat(editingPost),
        workflowStage: deriveWorkflowStage(editingPost),
        priority: editingPost.priority ?? "Medium",
        dueDate: editingPost.dueDate ?? editingPost.scheduledDate,
        assignee:
          editingPost.assignee ?? preferences.profile.displayName ?? "Maya Lin",
        notes: editingPost.notes ?? "",
      });
      setSelectedMediaIds(editingPost.mediaIds);
      setPreviewPlatform(editingPost.platforms[0] ?? "instagram");
      return;
    }

    const initClientAccounts = accounts.filter(
      (a) => a.clientId === defaultClientId
    );
    const compatiblePlatforms = Array.from(
      new Set(initClientAccounts.map((a) => a.platform))
    );
    const initKit = brandKits.find((b) => b.clientId === defaultClientId);

    const initialPlatforms: PlatformId[] =
      prefillPlatform && PLATFORM_MAP[prefillPlatform]
        ? [prefillPlatform]
        : compatiblePlatforms.length > 0
        ? [compatiblePlatforms[0]]
        : ["instagram"];

    form.reset({
      clientId: defaultClientId,
      campaignId: prefillCampaignId ?? "",
      title: prefillCaption ? "AI Content Draft" : "",
      caption: prefillCaption || "",
      hashtagsInput:
        initKit?.hashtagPreferences.join(" ") ||
        (preferences.posting.autoAppendHashtags
          ? preferences.posting.defaultHashtags.join(" ")
          : ""),
      platforms: initialPlatforms,
      scheduledDate: prefillDate || toIsoDateString(new Date()),
      scheduledTime: preferences.posting.defaultScheduleTime || "10:00",
      contentPillar: initKit?.contentPillars[0] ?? "",
      contentFormat: initialPlatforms.includes("tiktok") ||
        initialPlatforms.includes("youtube")
        ? "Reel"
        : "Image",
      workflowStage: "Writing",
      priority: "Medium",
      dueDate: prefillDate || toIsoDateString(new Date()),
      assignee: preferences.profile.displayName || "Maya Lin",
      notes: "",
    });
    setSelectedMediaIds(prefillMedia ? [prefillMedia] : []);
    setPreviewPlatform(initialPlatforms[0] ?? "instagram");
  }, [
    editingPost,
    defaultClientId,
    prefillCampaignId,
    prefillDate,
    prefillMedia,
    prefillCaption,
    prefillPlatform,
    accounts,
    brandKits,
    preferences.posting.autoAppendHashtags,
    preferences.posting.defaultHashtags,
    preferences.posting.defaultScheduleTime,
    preferences.profile.displayName,
    form,
  ]);

  const watchedClientId = form.watch("clientId");
  const watchedCaption = form.watch("caption") || "";
  const watchedHashtagsInput = form.watch("hashtagsInput") || "";
  const rawWatchedPlatforms = form.watch("platforms");
  const watchedPlatforms = useMemo(
    () => rawWatchedPlatforms ?? [],
    [rawWatchedPlatforms]
  );
  const watchedTitle = form.watch("title") || "";
  const watchedDate = form.watch("scheduledDate");
  const watchedTime = form.watch("scheduledTime");

  const activeClient = useMemo(
    () => clients.find((c) => c.id === watchedClientId),
    [clients, watchedClientId]
  );
  const activeBrandKit = useMemo(
    () => brandKits.find((b) => b.clientId === watchedClientId),
    [brandKits, watchedClientId]
  );
  const clientAccounts = useMemo(
    () => accounts.filter((a) => a.clientId === watchedClientId),
    [accounts, watchedClientId]
  );
  const clientCampaigns = useMemo(
    () => campaigns.filter((c) => c.clientId === watchedClientId),
    [campaigns, watchedClientId]
  );
  // Strict media isolation: only Workspace shared + selected Client media
  const compatibleLibraryMedia = useMemo(
    () =>
      watchedClientId
        ? getMediaForScope(mediaAssets, watchedClientId, true)
        : [],
    [mediaAssets, watchedClientId]
  );

  // Switch client cleanly: reset campaign & filter out private media from other clients
  const handleSelectClient = (nextClientId: string) => {
    form.setValue("clientId", nextClientId, { shouldValidate: true });
    form.setValue("campaignId", "");

    const nextAccounts = accounts.filter((a) => a.clientId === nextClientId);
    const nextPlatforms = Array.from(
      new Set(nextAccounts.map((a) => a.platform))
    );
    if (nextPlatforms.length > 0) {
      form.setValue("platforms", [nextPlatforms[0]], { shouldValidate: true });
      setPreviewPlatform(nextPlatforms[0]);
    }

    const nextKit = brandKits.find((b) => b.clientId === nextClientId);
    if (nextKit && !editingPost) {
      form.setValue("hashtagsInput", nextKit.hashtagPreferences.join(" "));
      form.setValue("contentPillar", nextKit.contentPillars[0] ?? "");
    }

    setSelectedMediaIds((prev) =>
      prev.filter((id) => {
        const m = mediaAssets.find((item) => item.id === id);
        return m && (m.ownershipScope === "workspace" || m.clientId === nextClientId);
      })
    );
  };

  const compatiblePlatformsSet = useMemo(
    () => new Set(clientAccounts.map((a) => a.platform)),
    [clientAccounts]
  );

  const parsedHashtags = useMemo(
    () => parseHashtagsInput(watchedHashtagsInput),
    [watchedHashtagsInput]
  );

  const attachedMedia = useMemo(
    () =>
      selectedMediaIds
        .map((id) => mediaAssets.find((m) => m.id === id))
        .filter((m): m is NonNullable<typeof m> => Boolean(m)),
    [selectedMediaIds, mediaAssets]
  );

  const fullCaptionWithTags = useMemo(() => {
    if (parsedHashtags.length === 0) return watchedCaption;
    return `${watchedCaption}\n\n${parsedHashtags.join(" ")}`.trim();
  }, [watchedCaption, parsedHashtags]);

  const restrictedHits = useMemo(
    () => findRestrictedWordsInText(fullCaptionWithTags, activeBrandKit),
    [fullCaptionWithTags, activeBrandKit]
  );

  const strictestLimit = useMemo(() => {
    if (watchedPlatforms.length === 0) return 2200;
    return Math.min(
      ...watchedPlatforms.map((pl) => PLATFORM_MAP[pl].charLimit)
    );
  }, [watchedPlatforms]);

  const exceededPlatforms = useMemo(
    () =>
      watchedPlatforms.filter(
        (pl) => fullCaptionWithTags.length > PLATFORM_MAP[pl].charLimit
      ),
    [watchedPlatforms, fullCaptionWithTags.length]
  );

  const filteredClientsForPicker = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    return activeClients.filter(
      (c) =>
        !q ||
        c.brandName.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q)
    );
  }, [activeClients, clientSearch]);

  const togglePlatform = (pl: PlatformId) => {
    const current = form.getValues("platforms");
    const exists = current.includes(pl);
    const next = exists
      ? current.filter((item) => item !== pl)
      : [...current, pl];
    form.setValue("platforms", next, { shouldValidate: true });
    if (!exists) {
      setPreviewPlatform(pl);
    } else if (previewPlatform === pl && next.length > 0) {
      setPreviewPlatform(next[0]);
    }
  };

  const handleSaveWithStatus = async (
    status: PostStatus,
    alsoSubmitApproval = false
  ) => {
    const valid = await form.trigger();
    if (!valid) {
      toast.error("Please fix the highlighted form fields before continuing.");
      return null;
    }

    const values = form.getValues();
    const hashtags = parseHashtagsInput(values.hashtagsInput);

    try {
      if (editingPost) {
        updatePost(editingPost.id, {
          clientId: values.clientId,
          campaignId: values.campaignId || undefined,
          title: values.title,
          caption: values.caption,
          hashtags,
          platforms: values.platforms,
          mediaIds: selectedMediaIds,
          scheduledDate: values.scheduledDate,
          scheduledTime: values.scheduledTime,
          contentPillar: values.contentPillar || undefined,
          contentFormat: values.contentFormat || "Image",
          workflowStage: alsoSubmitApproval
            ? "Client Approval"
            : status === "Scheduled"
            ? "Scheduled"
            : status === "Published"
            ? "Published"
            : values.workflowStage || "Writing",
          priority: values.priority || "Medium",
          dueDate: values.dueDate || values.scheduledDate,
          assignee: values.assignee || undefined,
          status,
          notes: values.notes,
        });
        if (alsoSubmitApproval) {
          submitPostForApproval(editingPost.id, activeClient?.contactName);
          toast.success(
            `Saved & submitted "${values.title}" for ${activeClient?.brandName} review.`
          );
        } else {
          toast.success(
            status === "Scheduled"
              ? `Scheduled "${values.title}" for ${activeClient?.brandName}.`
              : `Saved "${values.title}" as ${status}.`
          );
        }
        return editingPost.id;
      }

      const created = createPost({
        clientId: values.clientId,
        campaignId: values.campaignId || undefined,
        title: values.title,
        caption: values.caption,
        hashtags,
        platforms: values.platforms,
        mediaIds: selectedMediaIds,
        scheduledDate: values.scheduledDate,
        scheduledTime: values.scheduledTime,
        contentPillar: values.contentPillar || undefined,
        contentFormat: values.contentFormat || "Image",
        workflowStage: alsoSubmitApproval
          ? "Client Approval"
          : status === "Scheduled"
          ? "Scheduled"
          : status === "Published"
          ? "Published"
          : values.workflowStage || "Writing",
        priority: values.priority || "Medium",
        dueDate: values.dueDate || values.scheduledDate,
        assignee: values.assignee || undefined,
        status,
        approval: alsoSubmitApproval
          ? {
              status: "Pending Review",
              submittedAt: new Date().toISOString(),
              reviewerName: activeClient?.contactName,
            }
          : { status: "Not Submitted" },
        notes: values.notes,
      });
      toast.success(
        alsoSubmitApproval
          ? `Saved & submitted "${created.title}" for client approval.`
          : status === "Scheduled"
          ? `Scheduled "${created.title}" for ${activeClient?.brandName}.`
          : `Saved "${created.title}" as Draft.`
      );
      router.replace(`/create?edit=${created.id}`);
      return created.id;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save post."
      );
      return null;
    }
  };

  const handleOpenPublishWorkflow = async () => {
    const valid = await form.trigger();
    if (!valid) {
      toast.error("Please complete required post fields before publishing.");
      return;
    }
    setPublishDialogOpen(true);
  };

  const handleConfirmDemoPublish = async () => {
    setIsPublishingDemo(true);
    try {
      const targetId = editingPost
        ? editingPost.id
        : await handleSaveWithStatus("Draft");
      if (!targetId) return;
      await demoPublishPost(targetId);
      toast.success(
        "Recorded as Published (Local Demo Mode). No live social API was called."
      );
      setPublishDialogOpen(false);
    } finally {
      setIsPublishingDemo(false);
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(fullCaptionWithTags);
      toast.success("Caption and hashtags copied to clipboard.");
    } catch {
      toast.error("Clipboard copy is unavailable.");
    }
  };

  const handleDownloadMedia = async (assetId: string, filename: string) => {
    const blob = await getMediaBlob(assetId);
    if (!blob) {
      toast.error("Media blob could not be found in IndexedDB.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded "${filename}".`);
  };

  const handleDirectUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    if (!watchedClientId) {
      toast.error("Select a client before uploading client media.");
      return;
    }

    try {
      const added = await uploadMediaFiles(files, {
        ownershipScope: "client",
        clientId: watchedClientId,
        campaignId: form.getValues("campaignId") || undefined,
      });
      setSelectedMediaIds((prev) => [
        ...prev,
        ...added.map((asset) => asset.id),
      ]);
      toast.success(
        `Uploaded ${added.length} file(s) into ${activeClient?.brandName}'s Media Library.`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to upload media file."
      );
    }
  };

  const activePreviewMeta =
    PLATFORM_MAP[
      watchedPlatforms.includes(previewPlatform)
        ? previewPlatform
        : watchedPlatforms[0] ?? "instagram"
    ];

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E8E5DE] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          {activeClient && <ClientAvatar client={activeClient} size="sm" />}
          {editingPost ? (
            <>
              <StatusBadge status={editingPost.status} />
              <ApprovalBadge status={editingPost.approval.status} />
              <span className="text-sm font-semibold text-[#272727]">
                {editingPost.title}
              </span>
            </>
          ) : (
            <span className="text-sm font-semibold text-[#272727]">
              Compose post
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {editingPost && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setApprovalDialogOpen(true)}
                className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
              >
                <ShieldCheck className="size-3.5" />
                Approval
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDuplicateDialogOpen(true)}
                className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
              >
                <Copy className="size-3.5" />
                Duplicate
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDeleteConfirmOpen(true)}
                className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727] hover:bg-[#EFEEE9]"
              >
                <Trash2 className="size-3.5" />
                Delete
              </Button>
            </>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              router.push(
                watchedClientId
                  ? `/ai-assistant?clientId=${watchedClientId}`
                  : "/ai-assistant"
              )
            }
            className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
          >
            <Sparkles className="size-3.5" />
            AI ideas
          </Button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="space-y-5 rounded-lg border border-[#E8E5DE] bg-white p-5 xl:col-span-7"
        >
          {/* Required Client Selector */}
          <div className="space-y-3 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-xs font-medium text-[#272727]">
                Client workspace *
              </Label>
              {activeClient && (
                <div className="flex items-center gap-1.5">
                  <ClientStatusBadge status={activeClient.status} />
                  <span className="text-[11px] text-[#686761]">
                    {activeClient.industry}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#8B8982]" />
                <Input
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Filter clients..."
                  className="h-8 rounded-md border-[#E8E5DE] bg-white pl-8 text-xs"
                />
              </div>

              <Select
                value={watchedClientId}
                onValueChange={(v) => v && handleSelectClient(v)}
              >
                <SelectTrigger className="h-8 w-full rounded-md border-[#E8E5DE] bg-white text-xs font-medium">
                  <SelectValue placeholder="Select a client..." />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  {filteredClientsForPicker.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.brandName} — {c.status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {form.formState.errors.clientId && (
              <p className="text-xs font-medium text-[#272727]">
                {form.formState.errors.clientId.message}
              </p>
            )}
          </div>

          {/* Post Title & Optional Campaign */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="post-title" className="text-xs font-medium text-[#272727]">
                Post title *
              </Label>
              <Input
                id="post-title"
                placeholder="e.g. Winter Barrier Carousel"
                className="h-9 rounded-md border-[#E8E5DE] bg-white"
                {...form.register("title")}
              />
              {form.formState.errors.title && (
                <p className="text-xs font-medium text-[#272727]">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-[#272727]">
                Campaign (optional)
              </Label>
              <Select
                value={form.watch("campaignId") || "__none__"}
                onValueChange={(v) =>
                  form.setValue("campaignId", v === "__none__" ? "" : v ?? "")
                }
              >
                <SelectTrigger className="h-9 w-full rounded-md border-[#E8E5DE] bg-white text-xs">
                  <SelectValue placeholder="No campaign" />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  <SelectItem value="__none__">No campaign</SelectItem>
                  {clientCampaigns.map((camp) => (
                    <SelectItem key={camp.id} value={camp.id}>
                      {camp.name} ({camp.status})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Compatible Client Platforms */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-xs font-medium text-[#272727]">
                Platforms ({clientAccounts.length} connected for{" "}
                {activeClient?.brandName ?? "client"})
              </Label>
              <span className="text-[11px] text-[#686761]">
                {watchedPlatforms.length} selected
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PLATFORM_LIST.map((pl) => {
                const selected = watchedPlatforms.includes(pl.id);
                const hasClientAccount = compatiblePlatformsSet.has(pl.id);
                const matchingAccount = clientAccounts.find(
                  (a) => a.platform === pl.id
                );

                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => togglePlatform(pl.id)}
                    title={
                      matchingAccount
                        ? `${matchingAccount.accountName} (${matchingAccount.handle})`
                        : `No ${pl.name} account added for this client yet`
                    }
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? "border-[#272727] bg-[#272727] text-white"
                        : "border-[#E8E5DE] bg-white text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                    } ${!hasClientAccount && !selected ? "opacity-55" : ""}`}
                  >
                    <PlatformIcon platform={pl.id} className="size-3.5" />
                    <span>{pl.name}</span>
                    {matchingAccount && (
                      <span className="hidden text-[10px] opacity-75 sm:inline">
                        ({matchingAccount.handle})
                      </span>
                    )}
                    {selected && <Check className="size-3" />}
                  </button>
                );
              })}
            </div>
            {form.formState.errors.platforms && (
              <p className="text-xs font-medium text-[#272727]">
                {form.formState.errors.platforms.message}
              </p>
            )}
          </div>

          {/* Content Pillar + Brand Kit Quick Insert */}
          {activeBrandKit && (
            <div className="space-y-2.5 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#272727]">
                  <Palette className="size-3.5 text-[#686761]" />
                  {activeClient?.brandName} brand kit
                </span>
                <span className="text-[11px] text-[#686761]">
                  Voice: {activeBrandKit.brandVoice}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {activeBrandKit.contentPillars.map((pillar) => (
                  <button
                    key={pillar}
                    type="button"
                    onClick={() => form.setValue("contentPillar", pillar)}
                    className={`rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                      form.watch("contentPillar") === pillar
                        ? "border-[#272727] bg-[#272727] text-white"
                        : "border-[#E8E5DE] bg-white text-[#686761] hover:text-[#272727]"
                    }`}
                  >
                    {pillar}
                  </button>
                ))}
                {activeBrandKit.preferredCta && (
                  <button
                    type="button"
                    onClick={() => {
                      const cur = form.getValues("caption");
                      form.setValue(
                        "caption",
                        cur
                          ? `${cur}\n\n${activeBrandKit.preferredCta}`
                          : activeBrandKit.preferredCta
                      );
                    }}
                    className="rounded border border-[#E8E5DE] bg-white px-2 py-0.5 text-[11px] font-medium text-[#272727] hover:bg-[#EFEEE9]"
                  >
                    + Insert Brand CTA
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Caption Editor */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="post-caption" className="text-xs font-medium text-[#272727]">
                Caption
              </Label>
              <div className="flex items-center gap-2 text-[11px]">
                <span
                  className={`font-medium tabular-nums ${
                    exceededPlatforms.length > 0
                      ? "font-semibold text-[#272727]"
                      : "text-[#686761]"
                  }`}
                >
                  {fullCaptionWithTags.length} / {strictestLimit} chars
                </span>
                <button
                  type="button"
                  onClick={handleCopyCaption}
                  className="inline-flex items-center gap-1 rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 font-medium text-[#272727] hover:bg-[#EFEEE9]"
                >
                  <Copy className="size-3" />
                  Copy
                </button>
              </div>
            </div>

            <Textarea
              id="post-caption"
              rows={6}
              placeholder="Write a caption tailored to this client's brand voice..."
              className="rounded-md border-[#E8E5DE] bg-white text-sm leading-relaxed"
              {...form.register("caption")}
            />
            {form.formState.errors.caption && (
              <p className="text-xs font-medium text-[#272727]">
                {form.formState.errors.caption.message}
              </p>
            )}

            {restrictedHits.length > 0 && (
              <div className="flex items-start gap-2 rounded-md border border-[#272727] bg-[#F8F7F4] p-2.5 text-xs text-[#272727]">
                <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                <span>
                  Brand kit alert: caption contains restricted word(s) for{" "}
                  {activeClient?.brandName}:{" "}
                  <strong>{restrictedHits.join(", ")}</strong>.
                </span>
              </div>
            )}

            {exceededPlatforms.length > 0 && (
              <div className="flex items-start gap-2 rounded-md border border-[#272727] bg-[#EFEEE9] p-2.5 text-xs text-[#272727]">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span>
                  Exceeds character limit on:{" "}
                  <strong>
                    {exceededPlatforms
                      .map(
                        (pl) =>
                          `${PLATFORM_MAP[pl].name} (${PLATFORM_MAP[pl].charLimit})`
                      )
                      .join(", ")}
                  </strong>
                  .
                </span>
              </div>
            )}
          </div>

          {/* Hashtags & Content Pillar */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="post-hashtags" className="text-xs font-medium text-[#272727]">
                  Hashtags
                </Label>
                {activeBrandKit && activeBrandKit.hashtagPreferences.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const current = parseHashtagsInput(
                        form.getValues("hashtagsInput")
                      );
                      const merged = Array.from(
                        new Set([
                          ...current,
                          ...activeBrandKit.hashtagPreferences,
                        ])
                      );
                      form.setValue("hashtagsInput", merged.join(" "));
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#272727] hover:underline"
                  >
                    <Hash className="size-3" />
                    Add brand tags
                  </button>
                )}
              </div>
              <Input
                id="post-hashtags"
                placeholder="#BrandTag #Campaign"
                className="h-9 rounded-md border-[#E8E5DE] bg-white"
                {...form.register("hashtagsInput")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="post-pillar" className="text-xs font-medium text-[#272727]">
                Content pillar / category
              </Label>
              <Input
                id="post-pillar"
                placeholder="e.g. Education, BTS, Testimonial"
                className="h-9 rounded-md border-[#E8E5DE] bg-white"
                {...form.register("contentPillar")}
              />
            </div>
          </div>

          {/* Client-Isolated Media Upload & Picker */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-xs font-medium text-[#272727]">
                Media ({activeClient?.brandName} + shared)
              </Label>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/mp4,video/webm,video/quicktime"
                  multiple
                  onChange={handleDirectUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
                >
                  <Upload className="size-3.5" />
                  Upload
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setMediaPickerOpen(true)}
                  className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-[#F8F7F4] text-xs text-[#272727]"
                >
                  <ImagePlus className="size-3.5" />
                  Library ({compatibleLibraryMedia.length})
                </Button>
              </div>
            </div>

            {attachedMedia.length === 0 ? (
              <div className="rounded-md border border-dashed border-[#E8E5DE] bg-[#F8F7F4] p-4 text-center text-xs text-[#686761]">
                No media attached. Only {activeClient?.brandName}&apos;s assets
                and shared media are available here.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {attachedMedia.map((asset) => (
                  <div
                    key={asset.id}
                    className="group relative overflow-hidden rounded-md border border-[#E8E5DE] bg-[#F8F7F4]"
                  >
                    <MediaPreview
                      asset={asset}
                      controls
                      className="h-28 w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${asset.name}`}
                      onClick={() =>
                        setSelectedMediaIds((prev) =>
                          prev.filter((id) => id !== asset.id)
                        )
                      }
                      className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded border border-[#E8E5DE] bg-white text-[#272727] hover:bg-[#272727] hover:text-white"
                    >
                      <X className="size-3.5" />
                    </button>
                    <p className="truncate px-2.5 py-1.5 text-[11px] font-medium text-[#272727]">
                      {asset.name}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pipeline Metadata: Format, Stage, Priority, Due Date & Assignee */}
          <div className="grid grid-cols-1 gap-3 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3.5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1">
              <Label className="text-[11px] font-medium text-[#272727]">
                Content format
              </Label>
              <Select
                value={form.watch("contentFormat") ?? "Image"}
                onValueChange={(value) => {
                  if (typeof value === "string") {
                    form.setValue("contentFormat", value as ContentFormat);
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
              <Label className="text-[11px] font-medium text-[#272727]">
                Pipeline stage
              </Label>
              <Select
                value={form.watch("workflowStage") ?? "Writing"}
                onValueChange={(value) => {
                  if (typeof value === "string") {
                    form.setValue("workflowStage", value as WorkflowStage);
                  }
                }}
              >
                <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  {ALL_WORKFLOW_STAGES.map((stage) => (
                    <SelectItem key={stage} value={stage}>
                      {stage}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-[11px] font-medium text-[#272727]">
                Priority
              </Label>
              <Select
                value={form.watch("priority") ?? "Medium"}
                onValueChange={(value) => {
                  if (typeof value === "string") {
                    form.setValue("priority", value as TaskPriority);
                  }
                }}
              >
                <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  {(["Low", "Medium", "High", "Urgent"] as TaskPriority[]).map(
                    (p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label
                htmlFor="post-due-date"
                className="text-[11px] font-medium text-[#272727]"
              >
                Production due
              </Label>
              <Input
                id="post-due-date"
                type="date"
                className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                {...form.register("dueDate")}
              />
            </div>

            <div className="space-y-1">
              <Label
                htmlFor="post-assignee"
                className="text-[11px] font-medium text-[#272727]"
              >
                Assignee
              </Label>
              <Input
                id="post-assignee"
                placeholder="Maya Lin"
                className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                {...form.register("assignee")}
              />
            </div>
          </div>

          {/* Schedule Date & Time + Internal Notes */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="post-date" className="text-xs font-medium text-[#272727]">
                Schedule date
              </Label>
              <Input
                id="post-date"
                type="date"
                className="h-9 rounded-md border-[#E8E5DE] bg-white"
                {...form.register("scheduledDate")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="post-time" className="text-xs font-medium text-[#272727]">
                Schedule time
              </Label>
              <Input
                id="post-time"
                type="time"
                className="h-9 rounded-md border-[#E8E5DE] bg-white"
                {...form.register("scheduledTime")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="post-notes" className="text-xs font-medium text-[#272727]">
              Internal agency notes (excluded from client approvals)
            </Label>
            <Input
              id="post-notes"
              placeholder="Shoot cue, UTM parameters, or reviewer notes..."
              className="h-9 rounded-md border-[#E8E5DE] bg-white"
              {...form.register("notes")}
            />
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E5DE] pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleSaveWithStatus("Draft")}
                className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white px-3 text-xs font-medium text-[#272727]"
              >
                <FilePlus2 className="size-3.5" />
                Save draft
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleSaveWithStatus("Draft", true)}
                className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white px-3 text-xs font-medium text-[#272727]"
              >
                <ShieldCheck className="size-3.5" />
                Submit for approval
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleSaveWithStatus("Scheduled")}
                className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white px-3 text-xs font-medium text-[#272727]"
              >
                <CalendarClock className="size-3.5" />
                Schedule post
              </Button>
              <Button
                type="button"
                onClick={() => void handleOpenPublishWorkflow()}
                className="h-8 gap-1.5 rounded-md bg-[#272727] px-3 text-xs font-medium text-white hover:bg-[#3B3B38]"
              >
                <Send className="size-3.5" />
                Publish (demo)
              </Button>
            </div>
          </div>
        </form>

        {/* Live Platform Post Preview */}
        <aside className="space-y-4 xl:col-span-5">
          <div className="rounded-lg border border-[#E8E5DE] bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#272727]">
                  Post preview
                </h3>
                <p className="text-xs text-[#686761]">
                  Scoped to {activeClient?.brandName ?? "selected client"}
                </p>
              </div>
              <DemoBadge label="Preview" />
            </div>

            {watchedPlatforms.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-1.5">
                {watchedPlatforms.map((pl) => {
                  const isActive = activePreviewMeta.id === pl;
                  return (
                    <button
                      key={pl}
                      type="button"
                      onClick={() => setPreviewPlatform(pl)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                        isActive
                          ? "border-[#272727] bg-[#272727] text-white"
                          : "border-[#E8E5DE] bg-white text-[#686761] hover:text-[#272727]"
                      }`}
                    >
                      {PLATFORM_MAP[pl].name}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="overflow-hidden rounded-md border border-[#E8E5DE] bg-[#F8F7F4]">
              <div className="flex items-center justify-between border-b border-[#E8E5DE] bg-white px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <ClientAvatar client={activeClient} size="sm" />
                  <div>
                    <p className="text-xs font-semibold text-[#272727]">
                      {activeClient?.brandName ?? "Client Brand"}
                    </p>
                    <p className="text-[11px] text-[#686761]">
                      {activePreviewMeta.name} · {watchedDate} {watchedTime}
                    </p>
                  </div>
                </div>
                <PlatformBadge platform={activePreviewMeta.id} compact />
              </div>

              {attachedMedia.length > 0 && (
                <div className="border-b border-[#E8E5DE] bg-white">
                  <MediaPreview
                    asset={attachedMedia[0]}
                    controls
                    className="max-h-64 w-full object-cover"
                  />
                  {attachedMedia.length > 1 && (
                    <p className="px-4 py-1.5 text-[11px] text-[#686761]">
                      +{attachedMedia.length - 1} additional attachment(s)
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2 p-4">
                {watchedTitle && (
                  <p className="text-xs font-semibold text-[#272727]">
                    {watchedTitle}
                  </p>
                )}
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#272727]">
                  {watchedCaption ||
                    "Your client caption preview will appear here..."}
                </p>
                {parsedHashtags.length > 0 && (
                  <p className="text-xs font-medium text-[#686761]">
                    {parsedHashtags.join(" ")}
                  </p>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Media Picker Dialog */}
      <Dialog open={mediaPickerOpen} onOpenChange={setMediaPickerOpen}>
        <DialogContent className="rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-[#272727]">
              Select media for {activeClient?.brandName}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#686761]">
              Showing {activeClient?.brandName}&apos;s assets and workspace-shared
              media.
            </DialogDescription>
          </DialogHeader>

          {compatibleLibraryMedia.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#686761]">
              No compatible media available for this client yet.
            </div>
          ) : (
            <div className="grid max-h-80 grid-cols-2 gap-3 overflow-y-auto py-2 sm:grid-cols-3">
              {compatibleLibraryMedia.map((asset) => {
                const selected = selectedMediaIds.includes(asset.id);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() =>
                      setSelectedMediaIds((prev) =>
                        selected
                          ? prev.filter((id) => id !== asset.id)
                          : [...prev, asset.id]
                      )
                    }
                    className={`relative overflow-hidden rounded-md border text-left transition-colors ${
                      selected
                        ? "border-[#272727] ring-2 ring-[#272727]"
                        : "border-[#E8E5DE] hover:border-[#A3A3A3]"
                    }`}
                  >
                    <MediaPreview
                      asset={asset}
                      className="h-28 w-full object-cover"
                    />
                    <span className="absolute top-2 left-2 rounded border border-[#E8E5DE] bg-white/95 px-1.5 py-0.5 text-[10px] font-medium text-[#272727]">
                      {asset.ownershipScope === "workspace"
                        ? "Shared"
                        : "Client"}
                    </span>
                    {selected && (
                      <span className="absolute top-2 right-2 flex size-5 items-center justify-center rounded bg-[#272727] text-white">
                        <Check className="size-3" />
                      </span>
                    )}
                    <p className="truncate bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#272727]">
                      {asset.name}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          <DialogFooter className="rounded-b-lg border-t border-[#E8E5DE] bg-[#F8F7F4]">
            <Button
              type="button"
              onClick={() => setMediaPickerOpen(false)}
              className="rounded-md bg-[#272727] text-xs text-white hover:bg-[#3B3B38]"
            >
              Done ({selectedMediaIds.length} attached)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manual Handoff + Demo Publish Modal */}
      <Dialog open={publishDialogOpen} onOpenChange={setPublishDialogOpen}>
        <DialogContent className="rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-[#272727]">
              Manual publish handoff &amp; demo simulation
            </DialogTitle>
            <DialogDescription className="text-xs text-[#686761]">
              Official platform publishing APIs are not configured, so Flowdesk
              records a local demo publication instead.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3.5">
              <p className="font-semibold text-[#272727]">
                Step 1: Copy caption &amp; hashtags
              </p>
              <p className="mt-1 line-clamp-3 text-[#686761]">
                {fullCaptionWithTags}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyCaption}
                className="mt-2.5 h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs"
              >
                <Copy className="size-3.5" />
                Copy full caption
              </Button>
            </div>

            {attachedMedia.length > 0 && (
              <div className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3.5">
                <p className="font-semibold text-[#272727]">
                  Step 2: Download attached media ({attachedMedia.length})
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {attachedMedia.map((asset) => (
                    <Button
                      key={asset.id}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void handleDownloadMedia(asset.id, asset.name)
                      }
                      className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs"
                    >
                      <Download className="size-3.5" />
                      {asset.name}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="rounded-b-lg border-t border-[#E8E5DE] bg-[#F8F7F4]">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPublishDialogOpen(false)}
              className="rounded-md border-[#E8E5DE]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isPublishingDemo}
              onClick={() => void handleConfirmDemoPublish()}
              className="rounded-md bg-[#272727] text-xs text-white hover:bg-[#3B3B38]"
            >
              {isPublishingDemo ? "Recording..." : "Record demo publish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ApprovalDialog
        post={editingPost}
        open={approvalDialogOpen}
        onOpenChange={setApprovalDialogOpen}
      />

      <DuplicatePostDialog
        post={editingPost}
        open={duplicateDialogOpen}
        onOpenChange={setDuplicateDialogOpen}
        onDuplicated={(created) => router.push(`/create?edit=${created.id}`)}
      />

      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Delete Post?"
        description={
          editingPost
            ? `Permanently delete "${editingPost.title}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Post"
        onConfirm={() => {
          if (editingPost) {
            deletePost(editingPost.id);
            toast.success(`Deleted "${editingPost.title}".`);
            router.push("/calendar");
          }
        }}
      />
    </div>
  );
}
