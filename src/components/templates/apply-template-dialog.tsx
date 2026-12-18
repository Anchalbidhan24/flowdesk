"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ListChecks,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import { PLATFORM_MAP } from "@/lib/platforms";
import {
  SUPPORTED_TEMPLATE_VARIABLES,
  buildDefaultVariableValues,
  extractTemplateVariables,
  resolveTemplateText,
} from "@/lib/template-engine";
import { addDays, toIsoDateString } from "@/lib/formatters";
import type { ContentTemplate, PlatformId } from "@/types/socialpilot";
import { ClientAvatar } from "@/components/shared/platform-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

export function ApplyTemplateDialog({
  template,
  open,
  onOpenChange,
}: {
  template: ContentTemplate | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const {
    clients,
    brandKits,
    campaigns,
    selectedClientId,
    preferences,
    createPost,
    addTask,
    addCampaign,
  } = useStudio();

  const activeClients = useMemo(
    () => clients.filter((c) => !c.archived),
    [clients]
  );

  const [targetClientId, setTargetClientId] = useState("");
  const [targetCampaignId, setTargetCampaignId] = useState("none");
  const [targetPlatform, setTargetPlatform] =
    useState<PlatformId>("instagram");
  const [targetDate, setTargetDate] = useState(() =>
    toIsoDateString(new Date())
  );
  const [variables, setVariables] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open || !template) return;

    const initClient =
      template.scope === "client" && template.clientId
        ? template.clientId
        : selectedClientId !== "all" &&
          activeClients.some((c) => c.id === selectedClientId)
        ? selectedClientId
        : activeClients[0]?.id ?? "";

    setTargetClientId(initClient);
    setTargetCampaignId("none");
    setTargetPlatform(template.platforms[0] ?? "instagram");
    setTargetDate(toIsoDateString(new Date()));
  }, [open, template, selectedClientId, activeClients]);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === targetClientId),
    [clients, targetClientId]
  );
  const selectedKit = useMemo(
    () => brandKits.find((b) => b.clientId === targetClientId),
    [brandKits, targetClientId]
  );
  const clientCampaigns = useMemo(
    () => campaigns.filter((c) => c.clientId === targetClientId),
    [campaigns, targetClientId]
  );
  const selectedCampaign = useMemo(
    () =>
      targetCampaignId !== "none"
        ? clientCampaigns.find((c) => c.id === targetCampaignId)
        : undefined,
    [clientCampaigns, targetCampaignId]
  );

  useEffect(() => {
    if (!open || !template) return;
    const defaults = buildDefaultVariableValues({
      client: selectedClient,
      brandKit: selectedKit,
      campaign: selectedCampaign,
      platform: targetPlatform,
      scheduledDate: targetDate,
      templateDefaults: {
        hook: template.hook,
        problem: template.problem,
        mainContent: template.mainContent,
        benefits: template.benefits,
        proofPoints: template.proofPoints,
        cta: template.cta,
      },
    });
    setVariables(defaults);
  }, [
    open,
    template,
    selectedClient,
    selectedKit,
    selectedCampaign,
    targetPlatform,
    targetDate,
  ]);

  const usedVariableKeys = useMemo(() => {
    if (!template) return [];
    return extractTemplateVariables([
      template.name,
      template.hook,
      template.problem,
      template.mainContent,
      template.benefits,
      template.proofPoints,
      template.cta,
      template.captionStructure,
      template.campaignBlueprint?.objective,
      template.campaignBlueprint?.targetAudience,
      template.campaignBlueprint?.notes,
      ...(template.calendarEntries ?? []).flatMap((e) => [
        e.title,
        e.hook,
        e.cta,
        e.pillar,
      ]),
      ...(template.checklistTasks ?? []).flatMap((t) => [
        t.title,
        t.description,
      ]),
    ]);
  }, [template]);

  const previewOutcome = useMemo(() => {
    if (!template) return { text: "", missingKeys: [] as string[] };
    const rawBody =
      template.captionStructure ||
      [
        template.hook,
        template.problem,
        template.mainContent,
        template.benefits,
        template.proofPoints,
        template.cta,
      ]
        .filter(Boolean)
        .join("\n\n");
    const res = resolveTemplateText(rawBody, variables);
    const pass2 = resolveTemplateText(res.resolved, variables);
    return {
      text: pass2.resolved,
      missingKeys: Array.from(new Set([...pass2.missingKeys])),
    };
  }, [template, variables]);

  const missingVariables = useMemo(
    () => usedVariableKeys.filter((key) => !(variables[key] ?? "").trim()),
    [usedVariableKeys, variables]
  );

  if (!template) return null;

  const isPostType =
    template.category === "Social Media Post" ||
    template.category === "Caption" ||
    template.category === "Reel Script" ||
    template.category === "Carousel Outline";

  const handleApply = () => {
    if (!selectedClient) {
      toast.error("Please select a valid client before applying this template.");
      return;
    }

    if (isPostType) {
      const resolvedTitle = resolveTemplateText(
        `${selectedClient.brandName} — ${template.name}`,
        variables
      ).resolved;
      const mergedHashtags = Array.from(
        new Set([
          ...(template.hashtagSuggestions ?? []),
          ...(selectedKit?.hashtagPreferences ?? []),
        ])
      ).slice(0, 12);

      const draft = createPost({
        clientId: selectedClient.id,
        campaignId: selectedCampaign?.id,
        title: resolvedTitle,
        caption: previewOutcome.text,
        hashtags: mergedHashtags,
        platforms: template.platforms.includes(targetPlatform)
          ? template.platforms
          : [targetPlatform],
        mediaIds: [],
        scheduledDate: targetDate,
        scheduledTime: preferences.posting.defaultScheduleTime || "10:00",
        contentPillar:
          template.contentPillar || selectedKit?.contentPillars[0] || undefined,
        contentFormat:
          template.category === "Reel Script"
            ? "Reel"
            : template.category === "Carousel Outline"
            ? "Carousel"
            : "Image",
        workflowStage: "Writing",
        priority: "Medium",
        dueDate: targetDate,
        assignee: preferences.profile.displayName || "Maya Lin",
        status: "Draft",
        approval: { status: "Not Submitted" },
        notes: [
          template.mediaRequirements
            ? `Media spec: ${template.mediaRequirements}`
            : "",
          template.postingNotes ?? "",
        ]
          .filter(Boolean)
          .join(" • "),
      });

      toast.success(
        `Created editable draft for ${selectedClient.brandName} from "${template.name}".`
      );
      onOpenChange(false);
      router.push(`/create?edit=${draft.id}`);
      return;
    }

    if (template.category === "Monthly Content Calendar") {
      const entries = template.calendarEntries ?? [];
      if (entries.length === 0) {
        toast.error("This calendar template has no slots to apply.");
        return;
      }
      entries.forEach((slot) => {
        const scheduledDate = addDays(
          targetDate,
          Math.max(0, slot.dayOffset - 1)
        );
        const slotVars = {
          ...variables,
          platform: PLATFORM_MAP[slot.platform].name,
          scheduled_date: scheduledDate,
        };
        const title = resolveTemplateText(slot.title, slotVars).resolved;
        const hook = resolveTemplateText(slot.hook, slotVars).resolved;
        const cta = resolveTemplateText(slot.cta, slotVars).resolved;
        createPost({
          clientId: selectedClient.id,
          campaignId: selectedCampaign?.id,
          title,
          caption: `${hook}\n\n[${slot.format} outline for ${selectedClient.brandName}]\n\n${cta}`,
          hashtags: selectedKit?.hashtagPreferences.slice(0, 5) ?? [],
          platforms: [slot.platform],
          mediaIds: [],
          scheduledDate,
          scheduledTime: preferences.posting.defaultScheduleTime || "10:00",
          contentPillar: slot.pillar,
          contentFormat: slot.format,
          workflowStage: "Brief Ready",
          priority: "Medium",
          dueDate: scheduledDate,
          assignee: preferences.profile.displayName || "Maya Lin",
          status: "Draft",
          approval: { status: "Not Submitted" },
          notes: `Generated from calendar template "${template.name}" (Day ${slot.dayOffset}).`,
        });
      });
      toast.success(
        `Added ${entries.length} planned draft(s) to ${selectedClient.brandName}'s calendar.`
      );
      onOpenChange(false);
      router.push("/calendar");
      return;
    }

    if (
      template.category === "Task Checklist" ||
      template.category === "Client Onboarding" ||
      template.category === "Content Workflow"
    ) {
      const rows = template.checklistTasks ?? [];
      if (rows.length === 0) {
        toast.error("This checklist template has no tasks defined.");
        return;
      }
      rows.forEach((row) => {
        const title = resolveTemplateText(row.title, variables).resolved;
        const description = resolveTemplateText(
          row.description,
          variables
        ).resolved;
        addTask({
          clientId: selectedClient.id,
          title,
          description,
          dueDate: addDays(targetDate, Math.max(0, row.dayOffset)),
          priority: row.priority,
          status: "To Do",
          category: row.category,
          relatedCampaignId: selectedCampaign?.id,
          internalNotes: `Created from "${template.name}" template.`,
        });
      });
      toast.success(
        `Created ${rows.length} task(s) for ${selectedClient.brandName}.`
      );
      onOpenChange(false);
      router.push("/tasks");
      return;
    }

    if (template.category === "Campaign Plan") {
      const bp = template.campaignBlueprint;
      const objective = resolveTemplateText(
        bp?.objective || template.description,
        variables
      ).resolved;
      const targetAudience = resolveTemplateText(
        bp?.targetAudience || selectedKit?.targetAudience || "",
        variables
      ).resolved;
      const notes = resolveTemplateText(bp?.notes || "", variables).resolved;

      const created = addCampaign({
        clientId: selectedClient.id,
        name: `${selectedClient.brandName} — ${template.name}`,
        objective,
        description: template.description,
        startDate: targetDate,
        endDate: addDays(targetDate, bp?.durationDays ?? 30),
        platforms: template.platforms,
        targetAudience: targetAudience || "Target customers",
        status: "Planning",
        contentTarget: bp?.contentTarget ?? 12,
        notes,
      });

      toast.success(
        `Created campaign plan "${created.name}" for ${selectedClient.brandName}.`
      );
      onOpenChange(false);
      router.push(`/campaigns/${created.id}`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-[#272727]">
            Apply template: {template.name}
          </DialogTitle>
          <DialogDescription className="text-xs text-[#686761]">
            Review client scope and variable values before generating new
            records. Your template remains unchanged.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="grid grid-cols-1 gap-3 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Target client *</Label>
              <Select
                value={targetClientId}
                disabled={
                  template.scope === "client" && Boolean(template.clientId)
                }
                onValueChange={(v) => {
                  if (typeof v === "string") {
                    setTargetClientId(v);
                    setTargetCampaignId("none");
                  }
                }}
              >
                <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                  <SelectValue placeholder="Choose client" />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  {activeClients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.brandName} ({c.industry})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {template.scope === "client" && selectedClient && (
                <p className="text-[11px] text-[#686761]">
                  Client-scoped template locked to{" "}
                  <strong>{selectedClient.brandName}</strong>.
                </p>
              )}
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Campaign (optional)
              </Label>
              <Select
                value={targetCampaignId}
                onValueChange={(v) => {
                  if (typeof v === "string") setTargetCampaignId(v);
                }}
              >
                <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  <SelectItem value="none">No campaign link</SelectItem>
                  {clientCampaigns.map((camp) => (
                    <SelectItem key={camp.id} value={camp.id}>
                      {camp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">Primary platform</Label>
              <Select
                value={targetPlatform}
                onValueChange={(v) => {
                  if (typeof v === "string") setTargetPlatform(v as PlatformId);
                }}
              >
                <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  {template.platforms.map((pl) => (
                    <SelectItem key={pl} value={pl}>
                      {PLATFORM_MAP[pl].name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Start / target date
              </Label>
              <Input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
              />
            </div>
          </div>

          {selectedClient && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E8E5DE] bg-white px-3.5 py-2 text-xs">
              <div className="flex items-center gap-2">
                <ClientAvatar client={selectedClient} size="xs" />
                <span>
                  Loaded Brand Kit for{" "}
                  <strong>{selectedClient.brandName}</strong>:{" "}
                  <span className="text-[#686761]">
                    {selectedKit?.brandVoice || "Default tone"}
                  </span>
                </span>
              </div>
              {selectedKit?.preferredCta && (
                <span className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-[#272727]">
                  CTA: {selectedKit.preferredCta}
                </span>
              )}
            </div>
          )}

          {usedVariableKeys.length > 0 && (
            <div className="space-y-3 rounded-md border border-[#E8E5DE] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#272727]">
                  Template variables
                </span>
                {missingVariables.length > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded border border-[#272727] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-[#272727]">
                    <AlertTriangle className="size-3" />
                    {missingVariables.length} missing
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded border border-[#E8E5DE] bg-[#EFEEE9] px-2 py-0.5 text-[11px] font-medium text-[#272727]">
                    <CheckCircle2 className="size-3" />
                    All populated
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {usedVariableKeys.map((key) => {
                  const spec = SUPPORTED_TEMPLATE_VARIABLES.find(
                    (s) => s.key === key
                  );
                  const val = variables[key] ?? "";
                  const isMissing = !val.trim();
                  return (
                    <div key={key} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <Label className="text-[11px] font-medium text-[#272727]">
                          {spec?.label || key}{" "}
                          <code className="text-[10px] text-[#8B8982]">{`{{${key}}}`}</code>
                        </Label>
                        {isMissing && (
                          <span className="text-[10px] font-semibold text-[#272727]">
                            Missing
                          </span>
                        )}
                      </div>
                      <Input
                        value={val}
                        onChange={(e) =>
                          setVariables((prev) => ({
                            ...prev,
                            [key]: e.target.value,
                          }))
                        }
                        placeholder={`Enter ${spec?.label || key}...`}
                        className={`h-8 rounded-md text-xs ${
                          isMissing
                            ? "border-[#272727] bg-[#F8F7F4]"
                            : "border-[#E8E5DE] bg-white"
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2 rounded-md border border-[#E8E5DE] bg-white p-4">
            <Label className="text-xs font-semibold text-[#272727]">
              Preview output
            </Label>

            {isPostType && (
              <div className="whitespace-pre-wrap rounded border border-[#E8E5DE] bg-[#F8F7F4] p-3 text-xs leading-relaxed text-[#272727]">
                {previewOutcome.text || "No caption structure defined."}
              </div>
            )}

            {template.category === "Monthly Content Calendar" && (
              <div className="space-y-1.5">
                {(template.calendarEntries ?? []).map((slot, i) => (
                  <div
                    key={i}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#E8E5DE] bg-[#F8F7F4] px-3 py-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#272727]">
                      <Calendar className="size-3.5 text-[#686761]" />
                      {addDays(targetDate, Math.max(0, slot.dayOffset - 1))}:{" "}
                      {resolveTemplateText(slot.title, variables).resolved}
                    </span>
                    <span className="rounded border border-[#E8E5DE] bg-white px-2 py-0.5 text-[10px] font-medium text-[#272727]">
                      {PLATFORM_MAP[slot.platform].shortName} · {slot.format}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {(template.category === "Task Checklist" ||
              template.category === "Client Onboarding" ||
              template.category === "Content Workflow") && (
              <div className="space-y-1.5">
                {(template.checklistTasks ?? []).map((row, i) => (
                  <div
                    key={i}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#E8E5DE] bg-[#F8F7F4] px-3 py-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#272727]">
                      <ListChecks className="size-3.5 text-[#686761]" />
                      {resolveTemplateText(row.title, variables).resolved}
                    </span>
                    <span className="text-[11px] text-[#686761]">
                      Due {addDays(targetDate, Math.max(0, row.dayOffset))} ·{" "}
                      {row.priority}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {template.category === "Campaign Plan" && (
              <div className="space-y-1 rounded border border-[#E8E5DE] bg-[#F8F7F4] p-3 text-xs text-[#272727]">
                <p className="font-semibold">
                  Objective:{" "}
                  {
                    resolveTemplateText(
                      template.campaignBlueprint?.objective || "",
                      variables
                    ).resolved
                  }
                </p>
                <p className="text-[#686761]">
                  Duration: {template.campaignBlueprint?.durationDays ?? 30} days
                  · Content target:{" "}
                  {template.campaignBlueprint?.contentTarget ?? 12} posts
                </p>
              </div>
            )}

            {missingVariables.length > 0 && (
              <p className="text-[11px] text-[#686761]">
                Unfilled placeholders such as{" "}
                <code>{`{{${missingVariables[0]}}}`}</code> remain visible so
                you can edit them manually.
              </p>
            )}
          </div>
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
            onClick={handleApply}
            className="gap-1.5 rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]"
          >
            {isPostType
              ? "Open draft in composer"
              : template.category === "Monthly Content Calendar"
              ? "Generate calendar drafts"
              : template.category === "Campaign Plan"
              ? "Create client campaign"
              : "Create checklist tasks"}
            <ArrowRight className="size-3.5" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
