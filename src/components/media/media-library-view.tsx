"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Download,
  Film,
  Grid2x2,
  Image as ImageIcon,
  Info,
  List,
  PenSquare,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import { formatBytes, formatReadableDate } from "@/lib/formatters";
import { getMediaForScope } from "@/lib/data-access";
import {
  getMediaBlob,
  MAX_MEDIA_SIZE_BYTES,
  validateMediaFile,
  type MediaAssetWithUrl,
} from "@/lib/storage/media-db";
import type { MediaOwnershipScope } from "@/types/socialpilot";
import { ClientAvatar, DemoBadge } from "@/components/shared/platform-badge";
import { MediaPreview } from "@/components/shared/media-preview";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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

export function MediaLibraryView({
  lockedClientId,
}: {
  lockedClientId?: string;
} = {}) {
  const router = useRouter();
  const {
    clients,
    campaigns,
    mediaAssets,
    isMediaLoading,
    selectedClientId,
    uploadMediaFiles,
    updateMediaAssetMetadata,
    removeMediaAsset,
  } = useStudio();

  const activeClients = useMemo(
    () => clients.filter((c) => !c.archived),
    [clients]
  );

  const [scopeFilter, setScopeFilter] = useState<string>(
    lockedClientId ?? selectedClientId
  );
  const [includeWorkspaceShared, setIncludeWorkspaceShared] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [typeFilter, setTypeFilter] = useState<"all" | "image" | "video">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Upload target metadata
  const [uploadScope, setUploadScope] = useState<MediaOwnershipScope>(
    lockedClientId ? "client" : "workspace"
  );
  const [uploadClientId, setUploadClientId] = useState<string>(
    lockedClientId ?? activeClients[0]?.id ?? ""
  );
  const [uploadCampaignId, setUploadCampaignId] = useState<string>("");
  const [uploadTagsStr, setUploadTagsStr] = useState("");

  // Detail modal edit state
  const [detailAsset, setDetailAsset] = useState<MediaAssetWithUrl | null>(
    null
  );
  const [detailDesc, setDetailDesc] = useState("");
  const [detailTagsStr, setDetailTagsStr] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<MediaAssetWithUrl | null>(
    null
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (lockedClientId) {
      setScopeFilter(lockedClientId);
      setUploadScope("client");
      setUploadClientId(lockedClientId);
    } else {
      setScopeFilter(selectedClientId);
      if (selectedClientId !== "all") {
        setUploadScope("client");
        setUploadClientId(selectedClientId);
      }
    }
  }, [lockedClientId, selectedClientId]);

  useEffect(() => {
    if (detailAsset) {
      setDetailDesc(detailAsset.description ?? "");
      setDetailTagsStr((detailAsset.tags ?? []).join(", "));
    }
  }, [detailAsset]);

  // Strict ownership isolation via data-access helper
  const scopedMedia = useMemo(
    () =>
      getMediaForScope(
        mediaAssets,
        scopeFilter === "all" ? "all" : scopeFilter,
        includeWorkspaceShared
      ),
    [mediaAssets, scopeFilter, includeWorkspaceShared]
  );

  const filteredMedia = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedMedia.filter((asset) => {
      if (typeFilter !== "all" && asset.mediaType !== typeFilter) return false;
      if (
        q &&
        !asset.name.toLowerCase().includes(q) &&
        !asset.description.toLowerCase().includes(q) &&
        !asset.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [scopedMedia, typeFilter, searchQuery]);

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;

    const validFiles: File[] = [];
    for (const f of files) {
      const err = validateMediaFile(f);
      if (err) toast.error(err);
      else validFiles.push(f);
    }
    if (validFiles.length === 0) return;

    const tags = uploadTagsStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setIsUploading(true);
    try {
      const added = await uploadMediaFiles(validFiles, {
        ownershipScope: uploadScope,
        clientId: uploadScope === "client" ? uploadClientId : undefined,
        campaignId:
          uploadScope === "client" && uploadCampaignId
            ? uploadCampaignId
            : undefined,
        tags,
      });
      toast.success(
        `Saved ${added.length} file${added.length > 1 ? "s" : ""} (${
          uploadScope === "workspace"
            ? "Workspace Shared"
            : clients.find((c) => c.id === uploadClientId)?.brandName ?? "Client"
        }).`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to store uploaded media."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (asset: MediaAssetWithUrl) => {
    const blob = await getMediaBlob(asset.id);
    if (!blob) {
      toast.error("File not found in IndexedDB.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = asset.name;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded "${asset.name}".`);
  };

  const handleSaveDetails = async () => {
    if (!detailAsset) return;
    const tags = detailTagsStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    await updateMediaAssetMetadata(detailAsset.id, {
      description: detailDesc,
      tags,
    });
    toast.success("Updated media metadata.");
    setDetailAsset(null);
  };

  const totalStorageBytes = useMemo(
    () => scopedMedia.reduce((sum, item) => sum + item.sizeBytes, 0),
    [scopedMedia]
  );

  const uploadClientCampaigns = campaigns.filter(
    (c) => c.clientId === uploadClientId
  );

  return (
    <div className="space-y-6">
      {/* Upload & Ownership Scope Panel */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleFiles(Array.from(e.dataTransfer.files));
        }}
        className={`rounded-lg border border-dashed p-5 transition-colors ${
          isDragging
            ? "border-[#272727] bg-[#EFEEE9]"
            : "border-[#DDD9D0] bg-[#F8F7F4]"
        }`}
      >
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#E8E5DE] bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-medium text-[#272727]">
                <ShieldCheck className="size-3" />
                Client-isolated IndexedDB media
              </span>
              <span className="text-xs text-[#686761]">
                {scopedMedia.length} visible assets •{" "}
                {formatBytes(totalStorageBytes)}
              </span>
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-[#272727]">
              Media library
            </h2>
            <p className="text-xs text-[#686761]">
              Every file has an explicit ownership scope (Workspace shared or a
              specific client). Up to {formatBytes(MAX_MEDIA_SIZE_BYTES)} per
              file.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!lockedClientId && (
              <Select
                value={uploadScope}
                onValueChange={(v) =>
                  setUploadScope((v ?? "workspace") as MediaOwnershipScope)
                }
              >
                <SelectTrigger className="h-9 w-40 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                  <SelectItem value="workspace">Workspace shared</SelectItem>
                  <SelectItem value="client">Specific client</SelectItem>
                </SelectContent>
              </Select>
            )}

            {uploadScope === "client" && !lockedClientId && (
              <Select
                value={uploadClientId}
                onValueChange={(v) => {
                  setUploadClientId(v ?? "");
                  setUploadCampaignId("");
                }}
              >
                <SelectTrigger className="h-9 w-44 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs">
                  <SelectValue placeholder="Choose client" />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                  {activeClients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.brandName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {uploadScope === "client" && uploadClientCampaigns.length > 0 && (
              <Select
                value={uploadCampaignId || "__none__"}
                onValueChange={(v) =>
                  setUploadCampaignId(v === "__none__" ? "" : v ?? "")
                }
              >
                <SelectTrigger className="h-9 w-40 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs">
                  <SelectValue placeholder="Campaign" />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                  <SelectItem value="__none__">No campaign</SelectItem>
                  {uploadClientCampaigns.map((camp) => (
                    <SelectItem key={camp.id} value={camp.id}>
                      {camp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Input
              value={uploadTagsStr}
              onChange={(e) => setUploadTagsStr(e.target.value)}
              placeholder="Tags (comma separated)"
              className="h-9 w-40 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs"
            />

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/mp4,video/webm,video/quicktime"
              multiple
              onChange={(e) => {
                void handleFiles(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
              className="hidden"
            />
            <Button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="h-9 gap-2 rounded-md bg-[#272727] px-4 text-xs font-medium text-[#FFFFFF] hover:bg-[#3B3B38]"
            >
              <Upload className="size-4" />
              {isUploading ? "Uploading..." : "Upload media"}
            </Button>
          </div>
        </div>
      </section>

      {/* Filters Toolbar */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8B8982]" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search filename, tag..."
              className="h-9 rounded-md border-[#E8E5DE] bg-[#FFFFFF] pl-9 text-xs"
            />
          </div>

          {!lockedClientId && (
            <Select
              value={scopeFilter}
              onValueChange={(v) => setScopeFilter(v ?? "all")}
            >
              <SelectTrigger className="h-9 w-48 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                <SelectItem value="all">All media</SelectItem>
                <SelectItem value="workspace">Workspace shared only</SelectItem>
                {activeClients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    Client: {c.brandName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {scopeFilter !== "all" && scopeFilter !== "workspace" && (
            <label className="inline-flex h-9 items-center gap-2 rounded-md border border-[#E8E5DE] bg-[#FFFFFF] px-3 text-xs font-medium text-[#272727]">
              <Switch
                size="sm"
                checked={includeWorkspaceShared}
                onCheckedChange={setIncludeWorkspaceShared}
              />
              <span>Include workspace shared</span>
            </label>
          )}

          <div className="flex items-center rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-1">
            {(
              [
                { id: "all", label: "All" },
                { id: "image", label: "Images" },
                { id: "video", label: "Videos" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                  typeFilter === tab.id
                    ? "bg-[#FFFFFF] text-[#272727] shadow-2xs"
                    : "text-[#686761] hover:text-[#272727]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1 self-start rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-1 lg:self-auto">
          <button
            type="button"
            aria-label="Grid view"
            onClick={() => setViewMode("grid")}
            className={`rounded p-1.5 transition-colors ${
              viewMode === "grid"
                ? "bg-[#FFFFFF] text-[#272727] shadow-2xs"
                : "text-[#686761] hover:text-[#272727]"
            }`}
          >
            <Grid2x2 className="size-4" />
          </button>
          <button
            type="button"
            aria-label="List view"
            onClick={() => setViewMode("list")}
            className={`rounded p-1.5 transition-colors ${
              viewMode === "list"
                ? "bg-[#FFFFFF] text-[#272727] shadow-2xs"
                : "text-[#686761] hover:text-[#272727]"
            }`}
          >
            <List className="size-4" />
          </button>
        </div>
      </section>

      {/* Media Content */}
      {isMediaLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-56 animate-pulse rounded-lg border border-[#E8E5DE] bg-[#F8F7F4]" />
          <div className="h-56 animate-pulse rounded-lg border border-[#E8E5DE] bg-[#F8F7F4]" />
          <div className="h-56 animate-pulse rounded-lg border border-[#E8E5DE] bg-[#F8F7F4]" />
        </div>
      ) : filteredMedia.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#DDD9D0] bg-[#FFFFFF] p-10 text-center">
          <p className="text-sm font-semibold text-[#272727]">
            No media assets in this view
          </p>
          <p className="mt-1 text-xs text-[#686761]">
            Upload new client media or enable &ldquo;Include Workspace
            Shared&rdquo;.
          </p>
        </div>
      ) : viewMode === "grid" ? (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredMedia.map((asset) => {
            const ownerClient =
              asset.ownershipScope === "client" && asset.clientId
                ? clients.find((c) => c.id === asset.clientId)
                : undefined;
            const postHref = ownerClient
              ? `/create?media=${asset.id}&clientId=${ownerClient.id}`
              : `/create?media=${asset.id}`;

            return (
              <div
                key={asset.id}
                className="flex flex-col overflow-hidden rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] transition-colors hover:border-[#DDD9D0]"
              >
                <div
                  onClick={() => setDetailAsset(asset)}
                  className="relative h-44 cursor-pointer overflow-hidden bg-[#F8F7F4]"
                >
                  <MediaPreview
                    asset={asset}
                    controls
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                  />
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-md border border-[#E8E5DE] bg-[#FFFFFF]/95 px-2 py-0.5 text-[11px] font-medium text-[#272727]">
                    {asset.mediaType === "video" ? (
                      <Film className="size-3" />
                    ) : (
                      <ImageIcon className="size-3" />
                    )}
                    {ownerClient ? ownerClient.brandName : "Workspace shared"}
                  </span>
                  {asset.isSamplePlaceholder && (
                    <div className="absolute right-2.5 bottom-2.5">
                      <DemoBadge label="Sample" />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="truncate text-sm font-semibold text-[#272727]">
                      {asset.name}
                    </p>
                    <p className="mt-1 text-[11px] text-[#686761]">
                      {formatBytes(asset.sizeBytes)} •{" "}
                      {formatReadableDate(asset.createdAt)}
                    </p>
                    {asset.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {asset.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[10px] text-[#686761]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-1 border-t border-[#E8E5DE] pt-3">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => router.push(postHref)}
                      className="h-8 gap-1.5 rounded-md border border-[#E8E5DE] bg-[#FFFFFF] px-3 text-xs font-medium text-[#272727] hover:bg-[#EFEEE9]"
                    >
                      <PenSquare className="size-3.5" />
                      Use in post
                    </Button>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setDetailAsset(asset)}
                        className="rounded-md text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                      >
                        <Info className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setDeleteTarget(asset)}
                        className="rounded-md text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      ) : (
        <section className="divide-y divide-[#E8E5DE] overflow-hidden rounded-lg border border-[#E8E5DE] bg-[#FFFFFF]">
          {filteredMedia.map((asset) => {
            const ownerClient =
              asset.ownershipScope === "client" && asset.clientId
                ? clients.find((c) => c.id === asset.clientId)
                : undefined;
            return (
              <div
                key={asset.id}
                className="flex flex-col justify-between gap-3 p-4 hover:bg-[#F8F7F4] sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    onClick={() => setDetailAsset(asset)}
                    className="size-14 shrink-0 cursor-pointer overflow-hidden rounded-md border border-[#E8E5DE]"
                  >
                    <MediaPreview
                      asset={asset}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-[#272727]">
                        {asset.name}
                      </p>
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[10px] font-medium text-[#686761]">
                        {ownerClient && (
                          <ClientAvatar client={ownerClient} size="xs" />
                        )}
                        {ownerClient
                          ? ownerClient.brandName
                          : "Workspace shared"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#686761]">
                      {formatBytes(asset.sizeBytes)} •{" "}
                      {formatReadableDate(asset.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      router.push(
                        ownerClient
                          ? `/create?media=${asset.id}&clientId=${ownerClient.id}`
                          : `/create?media=${asset.id}`
                      )
                    }
                    className="h-8 gap-1.5 rounded-md border border-[#E8E5DE] bg-[#FFFFFF] px-3 text-xs font-medium text-[#272727] hover:bg-[#EFEEE9]"
                  >
                    <PenSquare className="size-3.5" />
                    Use in post
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    onClick={() => void handleDownload(asset)}
                    className="rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                  >
                    <Download className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setDeleteTarget(asset)}
                    className="rounded-md text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Details & Metadata Editor */}
      <Dialog
        open={Boolean(detailAsset)}
        onOpenChange={(open) => !open && setDetailAsset(null)}
      >
        <DialogContent className="rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5 sm:max-w-lg">
          {detailAsset && (
            <>
              <DialogHeader>
                <DialogTitle className="truncate text-base font-semibold text-[#272727]">
                  {detailAsset.name}
                </DialogTitle>
                <DialogDescription className="text-xs text-[#686761]">
                  Ownership:{" "}
                  {detailAsset.ownershipScope === "workspace"
                    ? "Workspace Shared"
                    : clients.find((c) => c.id === detailAsset.clientId)
                        ?.brandName ?? "Client"}{" "}
                  • {formatBytes(detailAsset.sizeBytes)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                <div className="overflow-hidden rounded-md border border-[#E8E5DE] bg-[#F8F7F4]">
                  <MediaPreview
                    asset={detailAsset}
                    controls
                    className="max-h-56 w-full object-contain"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    Tags (comma separated)
                  </Label>
                  <Input
                    value={detailTagsStr}
                    onChange={(e) => setDetailTagsStr(e.target.value)}
                    className="h-9 rounded-md border-[#E8E5DE]"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Description</Label>
                  <Textarea
                    rows={2}
                    value={detailDesc}
                    onChange={(e) => setDetailDesc(e.target.value)}
                    className="rounded-md border-[#E8E5DE]"
                  />
                </div>
              </div>

              <DialogFooter className="rounded-b-lg border-t border-[#E8E5DE] bg-[#F8F7F4]">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleDownload(detailAsset)}
                  className="gap-1.5 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs text-[#272727] hover:bg-[#EFEEE9]"
                >
                  <Download className="size-3.5" />
                  Download
                </Button>
                <Button
                  type="button"
                  onClick={() => void handleSaveDetails()}
                  className="rounded-md bg-[#272727] text-xs text-[#FFFFFF] hover:bg-[#3B3B38]"
                >
                  Save details
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Media File?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.name}" from IndexedDB?`
            : ""
        }
        confirmLabel="Delete File"
        onConfirm={async () => {
          if (deleteTarget) {
            await removeMediaAsset(deleteTarget.id);
            toast.success(`Deleted "${deleteTarget.name}".`);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
