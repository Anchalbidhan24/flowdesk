"use client";

import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import { PLATFORM_LIST } from "@/lib/platforms";
import {
  ALL_WORKFLOW_STAGES,
  CONTENT_FORMATS,
} from "@/lib/pipeline-workflow";
import {
  SUPPORTED_TEMPLATE_VARIABLES,
  extractTemplateVariables,
} from "@/lib/template-engine";
import { parseHashtagsInput } from "@/lib/formatters";
import type {
  CalendarBlueprintEntry,
  ContentFormat,
  ContentTemplate,
  PlatformId,
  TaskChecklistBlueprintEntry,
  TaskPriority,
  TemplateCategory,
  TemplateScope,
  WorkflowStage,
} from "@/types/socialpilot";
import { PlatformIcon } from "@/components/shared/platform-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  "Social Media Post",
  "Caption",
  "Reel Script",
  "Carousel Outline",
  "Campaign Plan",
  "Monthly Content Calendar",
  "Task Checklist",
  "Content Workflow",
  "Client Onboarding",
];

const SCRIPT_ARCHETYPES = [
  "Educational Reel",
  "Promotional Reel",
  "Product Showcase",
  "Customer Testimonial",
  "Frequently Asked Questions",
  "Myth vs Fact",
  "Behind the Scenes",
  "Storytelling",
  "Problem & Solution",
  "Offer Announcement",
];

export function TemplateFormDialog({
  open,
  onOpenChange,
  editingTemplate,
  defaultClientId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingTemplate?: ContentTemplate | null;
  defaultClientId?: string;
}) {
  const { clients, addTemplate, updateTemplate } = useStudio();
  const activeClients = useMemo(
    () => clients.filter((c) => !c.archived),
    [clients]
  );

  const [name, setName] = useState("");
  const [category, setCategory] =
    useState<TemplateCategory>("Social Media Post");
  const [description, setDescription] = useState("");
  const [scope, setScope] = useState<TemplateScope>("workspace");
  const [clientId, setClientId] = useState("");
  const [platforms, setPlatforms] = useState<PlatformId[]>(["instagram"]);
  const [tagsInput, setTagsInput] = useState("");

  const [scriptArchetype, setScriptArchetype] = useState("Educational Reel");
  const [hook, setHook] = useState("");
  const [problem, setProblem] = useState("");
  const [mainContent, setMainContent] = useState("");
  const [benefits, setBenefits] = useState("");
  const [proofPoints, setProofPoints] = useState("");
  const [cta, setCta] = useState("");
  const [captionStructure, setCaptionStructure] = useState("");
  const [hashtagsInput, setHashtagsInput] = useState("");
  const [mediaRequirements, setMediaRequirements] = useState("");
  const [contentPillar, setContentPillar] = useState("");
  const [postingNotes, setPostingNotes] = useState("");

  const [calendarEntries, setCalendarEntries] = useState<
    CalendarBlueprintEntry[]
  >([]);
  const [checklistTasks, setChecklistTasks] = useState<
    TaskChecklistBlueprintEntry[]
  >([]);
  const [workflowStages, setWorkflowStages] = useState<WorkflowStage[]>([
    "Ideas",
    "Brief Ready",
    "Writing",
    "Designing",
    "Internal Review",
    "Client Approval",
    "Approved",
    "Scheduled",
  ]);

  const [campObjective, setCampObjective] = useState("");
  const [campDurationDays, setCampDurationDays] = useState(30);
  const [campContentTarget, setCampContentTarget] = useState(12);
  const [campAudience, setCampAudience] = useState("");
  const [campNotes, setCampNotes] = useState("");

  useEffect(() => {
    if (!open) return;

    if (editingTemplate) {
      setName(editingTemplate.name);
      setCategory(editingTemplate.category);
      setDescription(editingTemplate.description);
      setScope(editingTemplate.scope);
      setClientId(editingTemplate.clientId || activeClients[0]?.id || "");
      setPlatforms(editingTemplate.platforms);
      setTagsInput(editingTemplate.tags.join(", "));
      setScriptArchetype(
        editingTemplate.scriptArchetype || "Educational Reel"
      );
      setHook(editingTemplate.hook ?? "");
      setProblem(editingTemplate.problem ?? "");
      setMainContent(editingTemplate.mainContent ?? "");
      setBenefits(editingTemplate.benefits ?? "");
      setProofPoints(editingTemplate.proofPoints ?? "");
      setCta(editingTemplate.cta ?? "");
      setCaptionStructure(editingTemplate.captionStructure ?? "");
      setHashtagsInput((editingTemplate.hashtagSuggestions ?? []).join(" "));
      setMediaRequirements(editingTemplate.mediaRequirements ?? "");
      setContentPillar(editingTemplate.contentPillar ?? "");
      setPostingNotes(editingTemplate.postingNotes ?? "");
      setCalendarEntries(editingTemplate.calendarEntries ?? []);
      setChecklistTasks(editingTemplate.checklistTasks ?? []);
      setWorkflowStages(
        editingTemplate.workflowStages ?? [
          "Ideas",
          "Brief Ready",
          "Writing",
          "Designing",
          "Internal Review",
          "Client Approval",
          "Approved",
          "Scheduled",
        ]
      );
      setCampObjective(editingTemplate.campaignBlueprint?.objective ?? "");
      setCampDurationDays(
        editingTemplate.campaignBlueprint?.durationDays ?? 30
      );
      setCampContentTarget(
        editingTemplate.campaignBlueprint?.contentTarget ?? 12
      );
      setCampAudience(
        editingTemplate.campaignBlueprint?.targetAudience ?? ""
      );
      setCampNotes(editingTemplate.campaignBlueprint?.notes ?? "");
      return;
    }

    const initClient =
      defaultClientId && defaultClientId !== "all"
        ? defaultClientId
        : activeClients[0]?.id || "";
    setName("");
    setCategory("Social Media Post");
    setDescription("");
    setScope(
      defaultClientId && defaultClientId !== "all" ? "client" : "workspace"
    );
    setClientId(initClient);
    setPlatforms(["instagram"]);
    setTagsInput("evergreen, reusable");
    setScriptArchetype("Educational Reel");
    setHook("Stop scrolling if {{target_audience}} struggles with {{problem}}.");
    setProblem(
      "Most people overlook why {{main_content}} matters for {{brand_name}}."
    );
    setMainContent("Share 3 practical steps in a {{brand_tone}} tone.");
    setBenefits("{{benefits}}");
    setProofPoints("{{proof_points}}");
    setCta("{{call_to_action}}");
    setCaptionStructure(
      "{{hook}}\n\n{{problem}}\n\n{{main_content}}\n\n{{benefits}}\n\n{{call_to_action}}"
    );
    setHashtagsInput("");
    setMediaRequirements("Vertical 9:16 video or 1080x1350 cover card");
    setContentPillar("Education");
    setPostingNotes("Verify {{brand_name}} brand voice before scheduling.");
    setCalendarEntries([
      {
        dayOffset: 1,
        title: "{{brand_name}} Hero Intro",
        platform: "instagram",
        format: "Carousel",
        pillar: "Brand Story",
        hook: "Why {{brand_name}} approaches {{target_audience}} differently",
        cta: "{{call_to_action}}",
      },
    ]);
    setChecklistTasks([
      {
        title: "Collect brand assets for {{brand_name}}",
        dayOffset: 1,
        priority: "High",
        category: "Assets",
        description: "Confirm logo, product shots, and brand kit.",
      },
    ]);
    setWorkflowStages([
      "Ideas",
      "Brief Ready",
      "Writing",
      "Designing",
      "Internal Review",
      "Client Approval",
      "Approved",
      "Scheduled",
    ]);
    setCampObjective("Grow awareness & engagement for {{brand_name}}");
    setCampDurationDays(30);
    setCampContentTarget(12);
    setCampAudience("{{target_audience}}");
    setCampNotes("Review weekly metrics on {{scheduled_date}}.");
  }, [open, editingTemplate, defaultClientId, activeClients]);

  const detectedVars = useMemo(
    () =>
      extractTemplateVariables([
        hook,
        problem,
        mainContent,
        benefits,
        proofPoints,
        cta,
        captionStructure,
        campObjective,
        campAudience,
        ...calendarEntries.flatMap((e) => [e.title, e.hook, e.cta]),
        ...checklistTasks.flatMap((t) => [t.title, t.description]),
      ]),
    [
      hook,
      problem,
      mainContent,
      benefits,
      proofPoints,
      cta,
      captionStructure,
      campObjective,
      campAudience,
      calendarEntries,
      checklistTasks,
    ]
  );

  const togglePlatform = (pl: PlatformId) => {
    setPlatforms((prev) => {
      if (prev.includes(pl)) {
        return prev.length > 1 ? prev.filter((p) => p !== pl) : prev;
      }
      return [...prev, pl];
    });
  };

  const handleInsertVariable = (key: string) => {
    const token = `{{${key}}}`;
    setCaptionStructure((prev) => (prev ? `${prev} ${token}` : token));
  };

  const handleSave = () => {
    if (name.trim().length < 2) {
      toast.error("Template name must be at least 2 characters.");
      return;
    }
    if (scope === "client") {
      if (!clientId || !clients.some((c) => c.id === clientId)) {
        toast.error("Select a valid client for a client-specific template.");
        return;
      }
    }

    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const payload: Omit<
      ContentTemplate,
      "id" | "createdAt" | "updatedAt" | "archived"
    > = {
      name: name.trim(),
      category,
      description:
        description.trim() || `${category} template for Flowdesk`,
      scope,
      clientId: scope === "client" ? clientId : undefined,
      platforms: platforms.length > 0 ? platforms : ["instagram"],
      tags,
      scriptArchetype,
      hook: hook || undefined,
      problem: problem || undefined,
      mainContent: mainContent || undefined,
      benefits: benefits || undefined,
      proofPoints: proofPoints || undefined,
      cta: cta || undefined,
      captionStructure: captionStructure || undefined,
      hashtagSuggestions: parseHashtagsInput(hashtagsInput),
      mediaRequirements: mediaRequirements || undefined,
      contentPillar: contentPillar || undefined,
      postingNotes: postingNotes || undefined,
      calendarEntries:
        category === "Monthly Content Calendar" ? calendarEntries : undefined,
      checklistTasks:
        category === "Task Checklist" ||
        category === "Client Onboarding" ||
        category === "Content Workflow"
          ? checklistTasks
          : undefined,
      workflowStages:
        category === "Content Workflow" ? workflowStages : undefined,
      campaignBlueprint:
        category === "Campaign Plan"
          ? {
              objective: campObjective.trim() || "Campaign Growth Plan",
              durationDays: Number(campDurationDays) || 30,
              contentTarget: Number(campContentTarget) || 12,
              targetAudience: campAudience.trim() || "{{target_audience}}",
              notes: campNotes,
            }
          : undefined,
    };

    if (editingTemplate) {
      updateTemplate(editingTemplate.id, payload);
      toast.success(`Updated template "${payload.name}".`);
    } else {
      addTemplate(payload);
      toast.success(`Created template "${payload.name}".`);
    }
    onOpenChange(false);
  };

  const isPostLikeCategory =
    category === "Social Media Post" ||
    category === "Caption" ||
    category === "Reel Script" ||
    category === "Carousel Outline";

  const isTaskLikeCategory =
    category === "Task Checklist" ||
    category === "Client Onboarding" ||
    category === "Content Workflow";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-[#272727]">
            {editingTemplate ? "Edit template" : "Create template"}
          </DialogTitle>
          <DialogDescription className="text-xs text-[#686761]">
            Build editable starting structures with{" "}
            <code>{"{{variable}}"}</code> placeholders and client scope
            isolation.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="grid grid-cols-1 gap-3 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-medium">Template name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Skincare Myth vs Fact Reel Script"
                className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">Category</Label>
              <Select
                value={category}
                onValueChange={(v) => {
                  if (typeof v === "string") setCategory(v as TemplateCategory);
                }}
              >
                <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  {TEMPLATE_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">Scope</Label>
              <Select
                value={scope}
                onValueChange={(v) => {
                  if (typeof v === "string") setScope(v as TemplateScope);
                }}
              >
                <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  <SelectItem value="workspace">
                    Workspace template (shared)
                  </SelectItem>
                  <SelectItem value="client">Client-specific</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {scope === "client" && (
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs font-medium">Owning client</Label>
                <Select
                  value={clientId}
                  onValueChange={(v) => {
                    if (typeof v === "string") setClientId(v);
                  }}
                >
                  <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                    <SelectValue placeholder="Choose owning client" />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                    {activeClients.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.brandName} ({c.industry})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-medium">Description</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="When to use this template and what outcome it supports..."
                className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Tags (comma separated)
              </Label>
              <Input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="launch, education, reels"
                className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">Platforms</Label>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {PLATFORM_LIST.map((pl) => {
                  const active = platforms.includes(pl.id);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => togglePlatform(pl.id)}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? "border-[#272727] bg-[#272727] text-white"
                          : "border-[#E8E5DE] bg-white text-[#686761]"
                      }`}
                    >
                      <PlatformIcon platform={pl.id} className="size-3" />
                      {pl.shortName}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#272727]">
                <Sparkles className="size-3.5 text-[#686761]" />
                Variables (click to insert)
              </span>
              <span className="text-[11px] text-[#686761]">
                Detected: {detectedVars.length}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SUPPORTED_TEMPLATE_VARIABLES.map((v) => (
                <button
                  key={v.key}
                  type="button"
                  title={v.description}
                  onClick={() => handleInsertVariable(v.key)}
                  className="rounded border border-[#E8E5DE] bg-white px-2 py-0.5 font-mono text-[11px] text-[#272727] hover:bg-[#EFEEE9]"
                >
                  {`{{${v.key}}}`}
                </button>
              ))}
            </div>
          </div>

          {isPostLikeCategory && (
            <div className="space-y-3 rounded-md border border-[#E8E5DE] bg-white p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">
                    Script / post archetype
                  </Label>
                  <Select
                    value={scriptArchetype}
                    onValueChange={(v) => {
                      if (typeof v === "string") setScriptArchetype(v);
                    }}
                  >
                    <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                      {SCRIPT_ARCHETYPES.map((arch) => (
                        <SelectItem key={arch} value={arch}>
                          {arch}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium">Content pillar</Label>
                  <Input
                    value={contentPillar}
                    onChange={(e) => setContentPillar(e.target.value)}
                    placeholder="Education, Proof, Offer..."
                    className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Opening hook</Label>
                  <Input
                    value={hook}
                    onChange={(e) => setHook(e.target.value)}
                    className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium">
                    Problem / tension
                  </Label>
                  <Input
                    value={problem}
                    onChange={(e) => setProblem(e.target.value)}
                    className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Main content</Label>
                  <Input
                    value={mainContent}
                    onChange={(e) => setMainContent(e.target.value)}
                    className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Benefits</Label>
                  <Input
                    value={benefits}
                    onChange={(e) => setBenefits(e.target.value)}
                    className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Proof points</Label>
                  <Input
                    value={proofPoints}
                    onChange={(e) => setProofPoints(e.target.value)}
                    className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Call to action</Label>
                  <Input
                    value={cta}
                    onChange={(e) => setCta(e.target.value)}
                    className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  Caption / script structure
                </Label>
                <Textarea
                  rows={5}
                  value={captionStructure}
                  onChange={(e) => setCaptionStructure(e.target.value)}
                  className="rounded-md border-[#E8E5DE] bg-white text-xs leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">
                    Hashtag suggestions
                  </Label>
                  <Input
                    value={hashtagsInput}
                    onChange={(e) => setHashtagsInput(e.target.value)}
                    placeholder="#GlowTips #WeeklySeries"
                    className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium">
                    Media requirements
                  </Label>
                  <Input
                    value={mediaRequirements}
                    onChange={(e) => setMediaRequirements(e.target.value)}
                    className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">Posting notes</Label>
                <Input
                  value={postingNotes}
                  onChange={(e) => setPostingNotes(e.target.value)}
                  className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                />
              </div>
            </div>
          )}

          {category === "Monthly Content Calendar" && (
            <div className="space-y-3 rounded-md border border-[#E8E5DE] bg-white p-4">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-medium">
                  Content plan slots ({calendarEntries.length})
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setCalendarEntries((prev) => [
                      ...prev,
                      {
                        dayOffset: prev.length * 3 + 1,
                        title: "{{brand_name}} Planned Post",
                        platform: platforms[0] ?? "instagram",
                        format: "Image",
                        pillar: "Education",
                        hook: "{{hook}}",
                        cta: "{{call_to_action}}",
                      },
                    ])
                  }
                  className="h-7 gap-1 rounded-md border-[#E8E5DE] text-xs"
                >
                  <Plus className="size-3.5" />
                  Add slot
                </Button>
              </div>
              <div className="space-y-2">
                {calendarEntries.map((entry, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-2.5 sm:grid-cols-6"
                  >
                    <Input
                      type="number"
                      min={1}
                      max={31}
                      value={entry.dayOffset}
                      onChange={(e) =>
                        setCalendarEntries((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, dayOffset: Number(e.target.value) || 1 }
                              : row
                          )
                        )
                      }
                      placeholder="Day #"
                      className="h-8 rounded border-[#E8E5DE] bg-white text-xs"
                    />
                    <Input
                      value={entry.title}
                      onChange={(e) =>
                        setCalendarEntries((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, title: e.target.value } : row
                          )
                        )
                      }
                      placeholder="Post title"
                      className="h-8 rounded border-[#E8E5DE] bg-white text-xs sm:col-span-2"
                    />
                    <Select
                      value={entry.platform}
                      onValueChange={(v) => {
                        if (typeof v !== "string") return;
                        setCalendarEntries((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, platform: v as PlatformId }
                              : row
                          )
                        );
                      }}
                    >
                      <SelectTrigger className="h-8 rounded border-[#E8E5DE] bg-white text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                        {PLATFORM_LIST.map((pl) => (
                          <SelectItem key={pl.id} value={pl.id}>
                            {pl.shortName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select
                      value={entry.format}
                      onValueChange={(v) => {
                        if (typeof v !== "string") return;
                        setCalendarEntries((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, format: v as ContentFormat }
                              : row
                          )
                        );
                      }}
                    >
                      <SelectTrigger className="h-8 rounded border-[#E8E5DE] bg-white text-xs">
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
                    <div className="flex items-center gap-1">
                      <Input
                        value={entry.pillar}
                        onChange={(e) =>
                          setCalendarEntries((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, pillar: e.target.value }
                                : row
                            )
                          )
                        }
                        placeholder="Pillar"
                        className="h-8 rounded border-[#E8E5DE] bg-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarEntries((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="rounded p-1.5 text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isTaskLikeCategory && (
            <div className="space-y-3 rounded-md border border-[#E8E5DE] bg-white p-4">
              {category === "Content Workflow" && (
                <div className="space-y-1.5 border-b border-[#E8E5DE] pb-3">
                  <Label className="text-xs font-medium">
                    Pipeline stages
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_WORKFLOW_STAGES.slice(0, 9).map((st) => {
                      const active = workflowStages.includes(st);
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            setWorkflowStages((prev) =>
                              prev.includes(st)
                                ? prev.filter((x) => x !== st)
                                : [...prev, st]
                            )
                          }
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                            active
                              ? "border-[#272727] bg-[#272727] text-white"
                              : "border-[#E8E5DE] bg-white text-[#686761]"
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <Label className="text-xs font-medium">
                  Task checklist steps ({checklistTasks.length})
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setChecklistTasks((prev) => [
                      ...prev,
                      {
                        title: "New milestone for {{brand_name}}",
                        dayOffset: prev.length + 1,
                        priority: "Medium",
                        category: "Production",
                        description: "Describe deliverables and handoff.",
                      },
                    ])
                  }
                  className="h-7 gap-1 rounded-md border-[#E8E5DE] text-xs"
                >
                  <Plus className="size-3.5" />
                  Add step
                </Button>
              </div>
              <div className="space-y-2">
                {checklistTasks.map((task, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-2.5 sm:grid-cols-6"
                  >
                    <Input
                      value={task.title}
                      onChange={(e) =>
                        setChecklistTasks((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, title: e.target.value } : row
                          )
                        )
                      }
                      placeholder="Task title"
                      className="h-8 rounded border-[#E8E5DE] bg-white text-xs sm:col-span-2"
                    />
                    <Input
                      type="number"
                      min={0}
                      max={90}
                      value={task.dayOffset}
                      onChange={(e) =>
                        setChecklistTasks((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, dayOffset: Number(e.target.value) || 0 }
                              : row
                          )
                        )
                      }
                      placeholder="Day +"
                      className="h-8 rounded border-[#E8E5DE] bg-white text-xs"
                    />
                    <Select
                      value={task.priority}
                      onValueChange={(v) => {
                        if (typeof v !== "string") return;
                        setChecklistTasks((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, priority: v as TaskPriority }
                              : row
                          )
                        );
                      }}
                    >
                      <SelectTrigger className="h-8 rounded border-[#E8E5DE] bg-white text-xs">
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
                    <Input
                      value={task.category}
                      onChange={(e) =>
                        setChecklistTasks((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, category: e.target.value }
                              : row
                          )
                        )
                      }
                      placeholder="Category"
                      className="h-8 rounded border-[#E8E5DE] bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setChecklistTasks((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      className="inline-flex h-8 items-center justify-center rounded border border-[#E8E5DE] bg-white text-xs text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {category === "Campaign Plan" && (
            <div className="grid grid-cols-1 gap-3 rounded-md border border-[#E8E5DE] bg-white p-4 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs font-medium">
                  Campaign objective
                </Label>
                <Input
                  value={campObjective}
                  onChange={(e) => setCampObjective(e.target.value)}
                  className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">Duration (days)</Label>
                <Input
                  type="number"
                  min={1}
                  max={365}
                  value={campDurationDays}
                  onChange={(e) =>
                    setCampDurationDays(Number(e.target.value) || 30)
                  }
                  className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">Content target</Label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={campContentTarget}
                  onChange={(e) =>
                    setCampContentTarget(Number(e.target.value) || 12)
                  }
                  className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs font-medium">Target audience</Label>
                <Input
                  value={campAudience}
                  onChange={(e) => setCampAudience(e.target.value)}
                  className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs font-medium">Campaign notes</Label>
                <Textarea
                  rows={2}
                  value={campNotes}
                  onChange={(e) => setCampNotes(e.target.value)}
                  className="rounded-md border-[#E8E5DE] bg-white text-xs"
                />
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="border-t border-[#E8E5DE] pt-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-md border-[#E8E5DE] text-xs"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            className="rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]"
          >
            {editingTemplate ? "Save template" : "Create template"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
