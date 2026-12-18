"use client";

import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Archive,
  ArchiveRestore,
  Copy,
  Edit3,
  LayoutGrid,
  List,
  MoreHorizontal,
  Play,
  Plus,
  Search,
  Tag,
  Trash2,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import { formatReadableDate } from "@/lib/formatters";
import { extractTemplateVariables } from "@/lib/template-engine";
import type { ContentTemplate } from "@/types/socialpilot";
import { ClientAvatar, PlatformIcon } from "@/components/shared/platform-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  TEMPLATE_CATEGORIES,
  TemplateFormDialog,
} from "@/components/templates/template-form-dialog";
import { ApplyTemplateDialog } from "@/components/templates/apply-template-dialog";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function TemplatesView() {
  const {
    templates,
    clients,
    selectedClientId,
    updateTemplate,
    duplicateTemplate,
    archiveTemplate,
    restoreTemplate,
    deleteTemplate,
  } = useStudio();

  const activeClients = useMemo(
    () => clients.filter((c) => !c.archived),
    [clients]
  );
  const clientMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c])),
    [clients]
  );

  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState<"all" | "workspace" | "client">(
    "all"
  );
  const [clientFilter, setClientFilter] = useState<string>(selectedClientId);
  const [archiveTab, setArchiveTab] = useState<"active" | "archived">("active");

  useEffect(() => {
    setClientFilter(selectedClientId);
  }, [selectedClientId]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] =
    useState<ContentTemplate | null>(null);
  const [applyTarget, setApplyTarget] = useState<ContentTemplate | null>(null);
  const [renameTarget, setRenameTarget] = useState<ContentTemplate | null>(
    null
  );
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ContentTemplate | null>(
    null
  );

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((tpl) => {
      const wantArchived = archiveTab === "archived";
      if (tpl.archived !== wantArchived) return false;

      if (categoryFilter !== "all" && tpl.category !== categoryFilter) {
        return false;
      }
      if (scopeFilter !== "all" && tpl.scope !== scopeFilter) return false;

      if (clientFilter !== "all") {
        if (tpl.scope === "client" && tpl.clientId !== clientFilter) {
          return false;
        }
      }

      if (q) {
        const clientName = tpl.clientId
          ? clientMap.get(tpl.clientId)?.brandName.toLowerCase() ?? ""
          : "";
        const hit =
          tpl.name.toLowerCase().includes(q) ||
          tpl.description.toLowerCase().includes(q) ||
          tpl.category.toLowerCase().includes(q) ||
          clientName.includes(q) ||
          tpl.tags.some((tag) => tag.toLowerCase().includes(q));
        if (!hit) return false;
      }

      return true;
    });
  }, [
    templates,
    archiveTab,
    categoryFilter,
    scopeFilter,
    clientFilter,
    searchQuery,
    clientMap,
  ]);

  const activeCount = templates.filter((t) => !t.archived).length;
  const archivedCount = templates.filter((t) => t.archived).length;

  const openCreate = () => {
    setEditingTemplate(null);
    setFormOpen(true);
  };

  const openEdit = (tpl: ContentTemplate) => {
    setEditingTemplate(tpl);
    setFormOpen(true);
  };

  const openRename = (tpl: ContentTemplate) => {
    setRenameTarget(tpl);
    setRenameValue(tpl.name);
  };

  const handleConfirmRename = () => {
    if (!renameTarget) return;
    if (renameValue.trim().length < 2) {
      toast.error("Template name must be at least 2 characters.");
      return;
    }
    updateTemplate(renameTarget.id, { name: renameValue.trim() });
    toast.success(`Renamed template to "${renameValue.trim()}".`);
    setRenameTarget(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#E8E5DE] pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs text-[#686761]">
            {activeCount} active · {archivedCount} archived
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#272727]">
            Templates
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-0.5">
            <button
              type="button"
              onClick={() => setArchiveTab("active")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                archiveTab === "active"
                  ? "bg-white text-[#272727] shadow-2xs"
                  : "text-[#686761]"
              }`}
            >
              Active ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setArchiveTab("archived")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                archiveTab === "archived"
                  ? "bg-white text-[#272727] shadow-2xs"
                  : "text-[#686761]"
              }`}
            >
              Archived ({archivedCount})
            </button>
          </div>

          <Button
            type="button"
            onClick={openCreate}
            className="h-8 gap-1.5 rounded-md bg-[#272727] px-3 text-xs font-medium text-white hover:bg-[#3B3B38]"
          >
            <Plus className="size-3.5" />
            Create template
          </Button>
        </div>
      </header>

      {/* Filters & View Toggle */}
      <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-[#E8E5DE] bg-white p-3.5 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#8B8982]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search templates, tags, or client..."
            className="h-8 rounded-md border-[#E8E5DE] bg-white pl-8 text-xs"
          />
        </div>

        <Select
          value={categoryFilter}
          onValueChange={(v) => {
            if (typeof v === "string") setCategoryFilter(v);
          }}
        >
          <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
            <SelectItem value="all">All categories</SelectItem>
            {TEMPLATE_CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={scopeFilter}
          onValueChange={(v) => {
            if (typeof v === "string") {
              setScopeFilter(v as "all" | "workspace" | "client");
            }
          }}
        >
          <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
            <SelectValue placeholder="Scope" />
          </SelectTrigger>
          <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
            <SelectItem value="all">All scopes</SelectItem>
            <SelectItem value="workspace">Workspace shared</SelectItem>
            <SelectItem value="client">Client-specific</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={clientFilter}
          onValueChange={(v) => {
            if (typeof v === "string") setClientFilter(v);
          }}
        >
          <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
            <SelectValue placeholder="Client filter" />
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

        <div className="flex items-center justify-end gap-1">
          <div className="flex rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-0.5">
            <button
              type="button"
              aria-label="List view"
              onClick={() => setViewMode("list")}
              className={`inline-flex h-7 w-7 items-center justify-center rounded ${
                viewMode === "list"
                  ? "bg-white text-[#272727] shadow-2xs"
                  : "text-[#686761]"
              }`}
            >
              <List className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => setViewMode("grid")}
              className={`inline-flex h-7 w-7 items-center justify-center rounded ${
                viewMode === "grid"
                  ? "bg-white text-[#272727] shadow-2xs"
                  : "text-[#686761]"
              }`}
            >
              <LayoutGrid className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Gallery */}
      {filteredTemplates.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#E8E5DE] bg-white px-6 py-10 text-center">
          <p className="text-sm font-medium text-[#272727]">
            Create a reusable template to speed up your workflow.
          </p>
          <Button
            type="button"
            onClick={openCreate}
            className="mt-4 h-8 rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]"
          >
            Create template
          </Button>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTemplates.map((tpl) => {
            const ownerClient = tpl.clientId
              ? clientMap.get(tpl.clientId)
              : undefined;
            const vars = extractTemplateVariables([
              tpl.hook,
              tpl.problem,
              tpl.mainContent,
              tpl.benefits,
              tpl.proofPoints,
              tpl.cta,
              tpl.captionStructure,
              tpl.campaignBlueprint?.objective,
            ]);

            return (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-lg border border-[#E8E5DE] bg-white p-4 transition-colors hover:border-[#DDD9D0]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-[#272727]">
                        {tpl.category}
                      </span>
                      {tpl.scope === "client" && ownerClient ? (
                        <span className="inline-flex items-center gap-1 rounded border border-[#272727] bg-white px-2 py-0.5 text-[10px] font-medium text-[#272727]">
                          <ClientAvatar client={ownerClient} size="xs" />
                          {ownerClient.brandName}
                        </span>
                      ) : (
                        <span className="rounded border border-[#E8E5DE] bg-[#EFEEE9] px-2 py-0.5 text-[10px] font-medium text-[#686761]">
                          Workspace
                        </span>
                      )}
                    </div>

                    <TemplateCardMenu
                      tpl={tpl}
                      onApply={() => setApplyTarget(tpl)}
                      onEdit={() => openEdit(tpl)}
                      onRename={() => openRename(tpl)}
                      onDuplicate={() => {
                        const copy = duplicateTemplate(tpl.id);
                        if (copy) toast.success(`Duplicated "${tpl.name}".`);
                      }}
                      onToggleArchive={() => {
                        if (tpl.archived) {
                          restoreTemplate(tpl.id);
                          toast.success(`Restored "${tpl.name}".`);
                        } else {
                          archiveTemplate(tpl.id);
                          toast.success(`Archived "${tpl.name}".`);
                        }
                      }}
                      onDelete={() => setDeleteTarget(tpl)}
                    />
                  </div>

                  <h3 className="mt-3 text-sm font-semibold text-[#272727]">
                    {tpl.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#686761]">
                    {tpl.description}
                  </p>

                  {tpl.scriptArchetype && (
                    <p className="mt-2 text-[11px] font-medium text-[#686761]">
                      Format: {tpl.scriptArchetype}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[#686761]">
                    {tpl.platforms.map((pl) => (
                      <PlatformIcon key={pl} platform={pl} className="size-3.5" />
                    ))}
                    {vars.length > 0 && (
                      <span className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-1.5 py-0.5 text-[10px] font-medium text-[#272727]">
                        {vars.length} variable(s)
                      </span>
                    )}
                    {tpl.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-0.5 rounded border border-[#E8E5DE] bg-white px-1.5 py-0.5 text-[10px] text-[#686761]"
                      >
                        <Tag className="size-2.5" />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E8E5DE] pt-3">
                  <div className="text-[11px] text-[#8B8982]">
                    Updated {formatReadableDate(tpl.updatedAt)}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setApplyTarget(tpl)}
                    className="h-7 gap-1 rounded-md bg-[#272727] px-2.5 text-xs font-medium text-white hover:bg-[#3B3B38]"
                  >
                    <Play className="size-3" />
                    Use template
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#E8E5DE] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8E5DE] bg-[#F8F7F4] text-[#686761]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Template</th>
                  <th className="px-4 py-2.5 font-medium">Category</th>
                  <th className="px-4 py-2.5 font-medium">Scope</th>
                  <th className="px-4 py-2.5 font-medium">Platforms</th>
                  <th className="px-4 py-2.5 font-medium">Last updated</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E5DE]">
                {filteredTemplates.map((tpl) => {
                  const ownerClient = tpl.clientId
                    ? clientMap.get(tpl.clientId)
                    : undefined;
                  return (
                    <tr key={tpl.id} className="hover:bg-[#F8F7F4]">
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#272727]">{tpl.name}</p>
                        <p className="line-clamp-1 text-[11px] text-[#686761]">
                          {tpl.description}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-[#272727]">
                          {tpl.category}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {tpl.scope === "client" && ownerClient ? (
                          <span className="inline-flex items-center gap-1 rounded border border-[#272727] bg-white px-2 py-0.5 text-[10px] font-medium text-[#272727]">
                            {ownerClient.brandName}
                          </span>
                        ) : (
                          <span className="rounded border border-[#E8E5DE] bg-[#EFEEE9] px-2 py-0.5 text-[10px] font-medium text-[#686761]">
                            Workspace
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[#686761]">
                        <div className="flex items-center gap-1">
                          {tpl.platforms.map((pl) => (
                            <PlatformIcon
                              key={pl}
                              platform={pl}
                              className="size-3.5"
                            />
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-[#686761]">
                        {formatReadableDate(tpl.updatedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => setApplyTarget(tpl)}
                            className="h-7 rounded-md bg-[#272727] px-2.5 text-[11px] font-medium text-white hover:bg-[#3B3B38]"
                          >
                            Use
                          </Button>
                          <TemplateCardMenu
                            tpl={tpl}
                            onApply={() => setApplyTarget(tpl)}
                            onEdit={() => openEdit(tpl)}
                            onRename={() => openRename(tpl)}
                            onDuplicate={() => {
                              const copy = duplicateTemplate(tpl.id);
                              if (copy) {
                                toast.success(`Duplicated "${tpl.name}".`);
                              }
                            }}
                            onToggleArchive={() => {
                              if (tpl.archived) {
                                restoreTemplate(tpl.id);
                                toast.success(`Restored "${tpl.name}".`);
                              } else {
                                archiveTemplate(tpl.id);
                                toast.success(`Archived "${tpl.name}".`);
                              }
                            }}
                            onDelete={() => setDeleteTarget(tpl)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <TemplateFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingTemplate={editingTemplate}
        defaultClientId={clientFilter}
      />

      <ApplyTemplateDialog
        template={applyTarget}
        open={Boolean(applyTarget)}
        onOpenChange={(open) => {
          if (!open) setApplyTarget(null);
        }}
      />

      <Dialog
        open={Boolean(renameTarget)}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null);
        }}
      >
        <DialogContent className="rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-[#272727]">
              Rename template
            </DialogTitle>
            <DialogDescription className="text-xs text-[#686761]">
              Update the display title without altering template structure.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5 py-2">
            <Label className="text-xs font-medium">Template name</Label>
            <Input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRenameTarget(null)}
              className="rounded-md border-[#E8E5DE] text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirmRename}
              className="rounded-md bg-[#272727] text-xs text-white hover:bg-[#3B3B38]"
            >
              Save name
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete template?"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}"? Posts or campaigns previously created from it will not be affected.`
            : ""
        }
        confirmLabel="Delete template"
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteTemplate(deleteTarget.id);
          toast.success(`Deleted "${deleteTarget.name}".`);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

function TemplateCardMenu({
  tpl,
  onApply,
  onEdit,
  onRename,
  onDuplicate,
  onToggleArchive,
  onDelete,
}: {
  tpl: ContentTemplate;
  onApply: () => void;
  onEdit: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onToggleArchive: () => void;
  onDelete: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={`Actions for ${tpl.name}`}
            className="flex size-7 items-center justify-center rounded text-[#8B8982] hover:bg-[#EFEEE9] hover:text-[#272727]"
          />
        }
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-44 rounded-lg border border-[#E8E5DE] bg-white p-1.5 shadow-md"
      >
        <DropdownMenuItem onClick={onApply} className="rounded-md text-xs">
          <Play className="size-3.5 text-[#272727]" />
          Apply template
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onEdit} className="rounded-md text-xs">
          <Edit3 className="size-3.5 text-[#686761]" />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onRename} className="rounded-md text-xs">
          <Tag className="size-3.5 text-[#686761]" />
          Rename
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onDuplicate} className="rounded-md text-xs">
          <Copy className="size-3.5 text-[#686761]" />
          Duplicate
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-[#E8E5DE]" />
        <DropdownMenuItem
          onClick={onToggleArchive}
          className="rounded-md text-xs"
        >
          {tpl.archived ? (
            <>
              <ArchiveRestore className="size-3.5 text-[#272727]" />
              Restore
            </>
          ) : (
            <>
              <Archive className="size-3.5 text-[#686761]" />
              Archive
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={onDelete}
          className="rounded-md text-xs text-[#272727] focus:bg-[#EFEEE9]"
        >
          <Trash2 className="size-3.5" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
