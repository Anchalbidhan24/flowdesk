"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  CalendarRange,
  Copy,
  FilePlus2,
  Hash,
  Lightbulb,
  Megaphone,
  MessageSquareQuote,
  Palette,
  PenLine,
  ShieldAlert,
  Sparkles,
  Video,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import { aiPromptSchema, type AiPromptFormValues } from "@/lib/schemas";
import type {
  AiGenerationMode,
  AiLanguage,
  AiTone,
  PlatformId,
} from "@/types/socialpilot";
import { PLATFORM_LIST } from "@/lib/platforms";
import { aiContentProvider } from "@/lib/ai/content-generator";
import { formatRelativeTime, toIsoDateString } from "@/lib/formatters";
import {
  ClientAvatar,
  DemoBadge,
  PlatformBadge,
} from "@/components/shared/platform-badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const AI_MODES: {
  id: AiGenerationMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "caption", label: "Captions", icon: PenLine },
  { id: "hashtags", label: "Hashtags", icon: Hash },
  { id: "reel-ideas", label: "Reel Hooks & Reels", icon: Video },
  { id: "calendar-ideas", label: "Content Calendar", icon: CalendarRange },
  { id: "hooks", label: "Hooks", icon: Lightbulb },
  { id: "cta", label: "Calls to Action", icon: MessageSquareQuote },
  { id: "campaign-concepts", label: "Campaign Concepts", icon: Megaphone },
];

export function AiAssistantView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClientId = searchParams.get("clientId");

  const {
    clients,
    brandKits,
    aiHistory,
    selectedClientId,
    recordAiGeneration,
    createPost,
  } = useStudio();

  const activeClients = useMemo(
    () => clients.filter((c) => !c.archived),
    [clients]
  );

  const initialClient = useMemo(() => {
    if (queryClientId && activeClients.some((c) => c.id === queryClientId)) {
      return queryClientId;
    }
    if (
      selectedClientId !== "all" &&
      activeClients.some((c) => c.id === selectedClientId)
    ) {
      return selectedClientId;
    }
    return activeClients[0]?.id ?? "__general__";
  }, [queryClientId, selectedClientId, activeClients]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [aiStatus, setAiStatus] = useState<{
    checked: boolean;
    configured: boolean;
    model: string | null;
  }>({
    checked: false,
    configured: false,
    model: null,
  });
  const [lastOutputSource, setLastOutputSource] = useState<{
    isDemo: boolean;
    label: string;
  }>({
    isDemo: false,
    label: "Ready",
  });
  const [editableOutputs, setEditableOutputs] = useState<string[]>([
    "Select a client Brand Kit on the left and click Generate to produce tailored captions, hooks, hashtags, calendars, or campaign concepts.",
  ]);
  const [activeOutputMeta, setActiveOutputMeta] = useState<{
    clientId?: string;
    mode: AiGenerationMode;
    tone: AiTone;
    language: AiLanguage;
    platform: PlatformId;
    prompt: string;
  }>({
    clientId: initialClient === "__general__" ? undefined : initialClient,
    mode: "caption",
    tone: "Friendly",
    language: "English",
    platform: "instagram",
    prompt: "Winter product ritual story",
  });

  const form = useForm<AiPromptFormValues>({
    resolver: zodResolver(aiPromptSchema),
    defaultValues: {
      clientId: initialClient,
      mode: "caption",
      tone: "Friendly",
      language: "English",
      platform: "instagram",
      prompt: "Winter product ritual story",
    },
  });

  const watchedClientId = form.watch("clientId");
  const selectedClient = useMemo(
    () =>
      watchedClientId && watchedClientId !== "__general__"
        ? clients.find((c) => c.id === watchedClientId)
        : undefined,
    [clients, watchedClientId]
  );
  const selectedBrandKit = useMemo(
    () =>
      selectedClient
        ? brandKits.find((b) => b.clientId === selectedClient.id)
        : undefined,
    [brandKits, selectedClient]
  );

  // Check server-side Gemini availability (never fetches the secret key itself)
  useEffect(() => {
    let active = true;
    fetch("/api/v1/ai/status", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: { configured?: boolean; model?: string | null } | null
        ) => {
          if (!active) return;
          setAiStatus({
            checked: true,
            configured: Boolean(data?.configured),
            model: data?.model ?? null,
          });
        }
      )
      .catch(() => {
        if (active) {
          setAiStatus({ checked: true, configured: false, model: null });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync preferred language from Brand Kit when switching clients
  useEffect(() => {
    if (selectedBrandKit) {
      form.setValue("language", selectedBrandKit.preferredLanguage);
    }
  }, [selectedBrandKit, form]);

  const onGenerate = async (values: AiPromptFormValues) => {
    setIsGenerating(true);
    try {
      const result = await aiContentProvider.generate({
        client: selectedClient,
        brandKit: selectedBrandKit,
        mode: values.mode,
        tone: values.tone,
        language: values.language,
        platform: values.platform,
        prompt: values.prompt,
      });

      if (result.restrictedHits.length > 0) {
        toast.warning(
          `Prompt mentions Brand Kit restricted word(s): ${result.restrictedHits.join(
            ", "
          )}`
        );
      }

      setEditableOutputs(result.outputs);
      setLastOutputSource({
        isDemo: result.isDemo,
        label: result.isDemo
          ? "Template fallback"
          : result.providerLabel || "Gemini AI",
      });
      setActiveOutputMeta({
        ...values,
        clientId: selectedClient?.id,
      });
      recordAiGeneration({
        clientId: selectedClient?.id,
        mode: values.mode,
        tone: values.tone,
        language: values.language,
        platform: values.platform,
        prompt: values.prompt,
        outputs: result.outputs,
        isDemo: result.isDemo,
      });

      if (result.isDemo && result.fallbackReason) {
        toast.warning(
          `Gemini fallback (${result.fallbackReason}) — showing local template output.`
        );
      } else if (result.isDemo) {
        toast.success(
          selectedClient
            ? `Generated demo ideas using ${selectedClient.brandName}'s Brand Kit.`
            : "Generated demo ideas (template mode)."
        );
      } else {
        toast.success(
          selectedClient
            ? `Generated with Gemini using ${selectedClient.brandName}'s Brand Kit.`
            : "Generated content with Gemini AI."
        );
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyOutput = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied generated content to clipboard.");
    } catch {
      toast.error("Clipboard copy is unavailable.");
    }
  };

  const handleSaveAsDraft = (text: string, idx: number) => {
    const targetClientId =
      activeOutputMeta.clientId || activeClients[0]?.id;
    if (!targetClientId) {
      toast.error("Create a client first before saving drafts.");
      return;
    }
    const client = clients.find((c) => c.id === targetClientId);
    const kit = brandKits.find((b) => b.clientId === targetClientId);
    const created = createPost({
      clientId: targetClientId,
      title: `${client?.brandName ?? "Client"} AI Idea #${idx + 1}`,
      caption: text,
      hashtags: kit?.hashtagPreferences ?? [],
      platforms: [activeOutputMeta.platform],
      mediaIds: [],
      scheduledDate: toIsoDateString(new Date()),
      scheduledTime: "10:00",
      status: "Draft",
      approval: { status: "Not Submitted" },
      notes: `Generated in ${
        lastOutputSource.isDemo ? "Demo AI Assistant" : "Gemini AI Assistant"
      } (${activeOutputMeta.tone}, ${activeOutputMeta.language})`,
    });
    toast.success(`Saved Draft under ${client?.brandName}!`, {
      action: {
        label: "Open in Composer",
        onClick: () => router.push(`/create?edit=${created.id}`),
      },
    });
  };

  const selectedMode = form.watch("mode");

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 border-b border-[#E8E5DE] pb-5 md:flex-row md:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {aiStatus.configured ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#D3DEC8] bg-[#E4EBDD] px-2 py-0.5 text-[11px] font-medium text-[#53664D]">
                <Sparkles className="size-3" />
                Gemini AI connected ({aiStatus.model || "gemini-3.5-flash-lite"} · server-side key)
              </span>
            ) : (
              <>
                <DemoBadge label="Brand-kit-aware demo generator" />
                <span className="inline-flex items-center gap-1 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-[#686761]">
                  <ShieldAlert className="size-3 text-[#272727]" />
                  {aiStatus.checked
                    ? "No external AI API key configured"
                    : "Checking AI configuration..."}
                </span>
              </>
            )}
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-[#272727]">
            AI content assistant
          </h2>
          <p className="max-w-3xl text-xs leading-relaxed text-[#686761] sm:text-sm">
            Select any client to infuse their Brand Kit (voice, products, target
            audience, pillars, preferred CTA, and hashtags) into{" "}
            {aiStatus.configured ? "Gemini AI generations" : "demo templates"}{" "}
            across English, Hindi, and Hinglish. API keys always stay
            server-side in environment variables.
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Prompt Builder */}
        <form
          onSubmit={form.handleSubmit(onGenerate)}
          className="space-y-5 rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5 xl:col-span-5"
        >
          {/* Client Brand Kit Selector */}
          <div className="space-y-2 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3.5">
            <Label className="text-xs font-semibold text-[#272727]">
              Target client &amp; brand kit
            </Label>
            <Select
              value={watchedClientId || "__general__"}
              onValueChange={(v) =>
                form.setValue("clientId", v ?? "__general__")
              }
            >
              <SelectTrigger className="h-9 w-full rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs font-medium">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                <SelectItem value="__general__">
                  General agency prompt (no brand kit)
                </SelectItem>
                {activeClients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.brandName} ({c.industry})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {selectedClient && selectedBrandKit && (
              <div className="space-y-1.5 pt-1 text-[11px] text-[#686761]">
                <div className="flex items-center gap-1.5 font-semibold text-[#272727]">
                  <ClientAvatar client={selectedClient} size="xs" />
                  <Palette className="size-3 text-[#686761]" />
                  <span>Voice: {selectedBrandKit.brandVoice}</span>
                </div>
                {selectedBrandKit.contentPillars.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {selectedBrandKit.contentPillars.map((pillar) => (
                      <button
                        key={pillar}
                        type="button"
                        onClick={() =>
                          form.setValue(
                            "prompt",
                            `${pillar} for ${selectedClient.brandName}`,
                            { shouldValidate: true }
                          )
                        }
                        className="rounded-md border border-[#E8E5DE] bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-medium text-[#272727] hover:bg-[#EFEEE9]"
                      >
                        + {pillar}
                      </button>
                    ))}
                  </div>
                )}
                {selectedBrandKit.restrictedWords.length > 0 && (
                  <p className="text-[10px] text-[#686761]">
                    Avoids: {selectedBrandKit.restrictedWords.join(", ")}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-semibold">Content type</Label>
            <div className="grid grid-cols-2 gap-2">
              {AI_MODES.map((m) => {
                const Icon = m.icon;
                const active = selectedMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => form.setValue("mode", m.id)}
                    className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? "border-[#272727] bg-[#272727] text-[#FFFFFF]"
                        : "border-[#E8E5DE] bg-[#FFFFFF] text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                    }`}
                  >
                    <Icon className="size-3.5 shrink-0" />
                    <span className="truncate">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Tone</Label>
              <Select
                value={form.watch("tone")}
                onValueChange={(v) =>
                  form.setValue("tone", (v ?? "Friendly") as AiTone)
                }
              >
                <SelectTrigger className="h-9 w-full rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                  {(
                    [
                      "Professional",
                      "Friendly",
                      "Funny",
                      "Educational",
                      "Emotional",
                    ] as AiTone[]
                  ).map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Language</Label>
              <Select
                value={form.watch("language")}
                onValueChange={(v) =>
                  form.setValue("language", (v ?? "English") as AiLanguage)
                }
              >
                <SelectTrigger className="h-9 w-full rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                  <SelectItem value="English">English</SelectItem>
                  <SelectItem value="Hindi">Hindi</SelectItem>
                  <SelectItem value="Hinglish">Hinglish</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Platform</Label>
              <Select
                value={form.watch("platform")}
                onValueChange={(v) =>
                  form.setValue("platform", (v ?? "instagram") as PlatformId)
                }
              >
                <SelectTrigger className="h-9 w-full rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                  {PLATFORM_LIST.map((pl) => (
                    <SelectItem key={pl.id} value={pl.id}>
                      {pl.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ai-prompt" className="text-xs font-semibold">
              Topic or prompt
            </Label>
            <Textarea
              id="ai-prompt"
              rows={4}
              placeholder="Describe the offer, seasonal launch, or story..."
              className="rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-sm"
              {...form.register("prompt")}
            />
            {form.formState.errors.prompt && (
              <p className="text-xs text-[#272727]">
                {form.formState.errors.prompt.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isGenerating}
            className="h-10 w-full gap-2 rounded-md bg-[#272727] text-sm font-medium text-[#FFFFFF] hover:bg-[#3B3B38]"
          >
            <Sparkles className="size-4" />
            {isGenerating
              ? "Generating ideas..."
              : aiStatus.configured
              ? selectedClient
                ? `Generate for ${selectedClient.brandName} with Gemini`
                : "Generate with Gemini"
              : selectedClient
              ? `Generate for ${selectedClient.brandName} (demo)`
              : "Generate ideas (demo)"}
          </Button>
        </form>

        {/* Outputs + History */}
        <div className="space-y-6 xl:col-span-7">
          <div className="space-y-4 rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-[#272727]">
                  Generated suggestions (editable)
                </h3>
                <PlatformBadge platform={activeOutputMeta.platform} compact />
              </div>
              {lastOutputSource.isDemo ? (
                <DemoBadge label="Template output" />
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#DCD3EC] bg-[#EAE5F4] px-2 py-0.5 text-[11px] font-medium text-[#786494]">
                  <Sparkles className="size-3" />
                  {lastOutputSource.label}
                </span>
              )}
            </div>

            <div className="space-y-4">
              {editableOutputs.map((output, idx) => (
                <div
                  key={idx}
                  className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-4"
                >
                  <div className="mb-2 flex items-center justify-between text-[11px] text-[#686761]">
                    <span className="font-semibold text-[#272727]">
                      Variation #{idx + 1} • {activeOutputMeta.tone} •{" "}
                      {activeOutputMeta.language}
                    </span>
                    <span>{output.length} chars</span>
                  </div>

                  <Textarea
                    rows={5}
                    value={output}
                    onChange={(e) => {
                      const next = [...editableOutputs];
                      next[idx] = e.target.value;
                      setEditableOutputs(next);
                    }}
                    className="rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs leading-relaxed sm:text-sm"
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleCopyOutput(output)}
                      className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs text-[#272727] hover:bg-[#EFEEE9]"
                    >
                      <Copy className="size-3.5" />
                      Copy
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleSaveAsDraft(output, idx)}
                      className="h-8 gap-1.5 rounded-md bg-[#272727] text-xs text-[#FFFFFF] hover:bg-[#3B3B38]"
                    >
                      <FilePlus2 className="size-3.5" />
                      Save as client draft
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {aiHistory.length > 0 && (
            <div className="rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5">
              <h3 className="mb-3 text-sm font-semibold text-[#272727]">
                Recent generations
              </h3>
              <div className="space-y-2">
                {aiHistory.slice(0, 4).map((rec) => {
                  const cli = rec.clientId
                    ? clients.find((c) => c.id === rec.clientId)
                    : undefined;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => {
                        form.reset({
                          clientId: rec.clientId ?? "__general__",
                          mode: rec.mode,
                          tone: rec.tone,
                          language: rec.language,
                          platform: rec.platform,
                          prompt: rec.prompt,
                        });
                        setEditableOutputs(rec.outputs);
                        setLastOutputSource({
                          isDemo: rec.isDemo,
                          label: rec.isDemo ? "Template output" : "Gemini AI",
                        });
                        setActiveOutputMeta({
                          clientId: rec.clientId,
                          mode: rec.mode,
                          tone: rec.tone,
                          language: rec.language,
                          platform: rec.platform,
                          prompt: rec.prompt,
                        });
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3 text-left transition-colors hover:bg-[#EFEEE9]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#272727]">
                          {cli ? `${cli.brandName}: ` : ""}
                          {rec.prompt}
                        </p>
                        <p className="text-[11px] text-[#686761]">
                          {rec.mode} • {rec.tone} • {rec.language}
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] text-[#8B8982]">
                        {formatRelativeTime(rec.createdAt)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
