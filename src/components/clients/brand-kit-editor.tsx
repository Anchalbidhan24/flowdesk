"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Palette, Save, ShieldAlert } from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import type { AiLanguage } from "@/types/socialpilot";
import { parseHashtagsInput } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function BrandKitEditor({ clientId }: { clientId: string }) {
  const { clients, brandKits, upsertBrandKit } = useStudio();
  const client = clients.find((c) => c.id === clientId);
  const existing = brandKits.find((b) => b.clientId === clientId);

  const [brandVoice, setBrandVoice] = useState("");
  const [preferredLanguage, setPreferredLanguage] =
    useState<AiLanguage>("English");
  const [targetAudience, setTargetAudience] = useState("");
  const [industry, setIndustry] = useState("");
  const [brandColorsStr, setBrandColorsStr] = useState("");
  const [typographyPreferences, setTypographyPreferences] = useState("");
  const [productsOrServices, setProductsOrServices] = useState("");
  const [keySellingPoints, setKeySellingPoints] = useState("");
  const [contentPillarsStr, setContentPillarsStr] = useState("");
  const [preferredCta, setPreferredCta] = useState("");
  const [restrictedWordsStr, setRestrictedWordsStr] = useState("");
  const [hashtagPreferencesStr, setHashtagPreferencesStr] = useState("");
  const [brandGuidelines, setBrandGuidelines] = useState("");

  useEffect(() => {
    setBrandVoice(existing?.brandVoice ?? "Warm, clear, and authentic");
    setPreferredLanguage(existing?.preferredLanguage ?? "English");
    setTargetAudience(existing?.targetAudience ?? "");
    setIndustry(existing?.industry ?? client?.industry ?? "");
    setBrandColorsStr(
      (existing?.brandColors ?? [client?.brandColor ?? "#A78BFA", "#FFE8EF", "#DDF5E8"]).join(", ")
    );
    setTypographyPreferences(existing?.typographyPreferences ?? "");
    setProductsOrServices(existing?.productsOrServices ?? "");
    setKeySellingPoints(existing?.keySellingPoints ?? "");
    setContentPillarsStr((existing?.contentPillars ?? []).join(", "));
    setPreferredCta(existing?.preferredCta ?? "");
    setRestrictedWordsStr((existing?.restrictedWords ?? []).join(", "));
    setHashtagPreferencesStr((existing?.hashtagPreferences ?? []).join(" "));
    setBrandGuidelines(existing?.brandGuidelines ?? "");
  }, [existing, client?.industry, client?.brandColor]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const brandColors = brandColorsStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const contentPillars = contentPillarsStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const restrictedWords = restrictedWordsStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const hashtagPreferences = parseHashtagsInput(hashtagPreferencesStr);

    upsertBrandKit(clientId, {
      brandVoice,
      preferredLanguage,
      targetAudience,
      industry,
      brandColors,
      typographyPreferences,
      productsOrServices,
      keySellingPoints,
      contentPillars,
      preferredCta,
      restrictedWords,
      hashtagPreferences,
      brandGuidelines,
    });
    toast.success(`Saved Brand Kit for ${client?.brandName ?? "client"}.`);
  };

  const colorTokens = brandColorsStr
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^#[0-9A-Fa-f]{3,8}$/.test(s));

  return (
    <form onSubmit={handleSave} className="space-y-5 rounded-lg border border-[#E8E5DE] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E5DE] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-md border border-[#E8E5DE] bg-[#F8F7F4] text-[#272727]">
            <Palette className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-[#272727]">
              {client?.brandName} brand kit
            </h3>
            <p className="text-xs text-[#686761]">
              Powers composer guardrails, template variables, and assistant output.
            </p>
          </div>
        </div>

        <Button
          type="submit"
          className="h-8 gap-1.5 rounded-md bg-[#272727] px-3.5 text-xs font-medium text-white hover:bg-[#3B3B38]"
        >
          <Save className="size-3.5" />
          Save brand kit
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="space-y-1.5 md:col-span-2">
          <Label className="text-xs font-medium text-[#272727]">Brand voice &amp; tone</Label>
          <Input
            value={brandVoice}
            onChange={(e) => setBrandVoice(e.target.value)}
            placeholder="e.g. Warm, clear, and transparent"
            className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-[#272727]">Preferred language</Label>
          <Select
            value={preferredLanguage}
            onValueChange={(v) =>
              setPreferredLanguage((v ?? "English") as AiLanguage)
            }
          >
            <SelectTrigger className="h-8 w-full rounded-md border-[#E8E5DE] bg-white text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
              <SelectItem value="English">English</SelectItem>
              <SelectItem value="Hindi">Hindi</SelectItem>
              <SelectItem value="Hinglish">Hinglish</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-[#272727]">Target audience</Label>
          <Input
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value)}
            className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-[#272727]">Industry / niche</Label>
          <Input
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium text-[#272727]">
              Brand colors (comma-separated hex)
            </Label>
            <div className="flex items-center gap-1">
              {colorTokens.map((hex) => (
                <span
                  key={hex}
                  className="size-3.5 rounded border border-[#E8E5DE]"
                  style={{ backgroundColor: hex }}
                  title={hex}
                />
              ))}
            </div>
          </div>
          <Input
            value={brandColorsStr}
            onChange={(e) => setBrandColorsStr(e.target.value)}
            className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-[#272727]">Typography preferences</Label>
          <Input
            value={typographyPreferences}
            onChange={(e) => setTypographyPreferences(e.target.value)}
            className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-[#272727]">Products or services</Label>
          <Textarea
            rows={2}
            value={productsOrServices}
            onChange={(e) => setProductsOrServices(e.target.value)}
            className="rounded-md border-[#E8E5DE] bg-white text-xs"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-[#272727]">Key selling points</Label>
          <Textarea
            rows={2}
            value={keySellingPoints}
            onChange={(e) => setKeySellingPoints(e.target.value)}
            className="rounded-md border-[#E8E5DE] bg-white text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-[#272727]">
            Content pillars (comma-separated)
          </Label>
          <Input
            value={contentPillarsStr}
            onChange={(e) => setContentPillarsStr(e.target.value)}
            placeholder="Education, Behind the Scenes, Testimonials"
            className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-[#272727]">Preferred call to action</Label>
          <Input
            value={preferredCta}
            onChange={(e) => setPreferredCta(e.target.value)}
            className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1.5 text-xs font-medium text-[#272727]">
            <ShieldAlert className="size-3.5" />
            Words or claims to avoid (comma-separated)
          </Label>
          <Input
            value={restrictedWordsStr}
            onChange={(e) => setRestrictedWordsStr(e.target.value)}
            placeholder="cure, miracle, guaranteed"
            className="h-8 rounded-md border-[#272727] bg-[#F8F7F4] text-xs"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-[#272727]">Hashtag preferences</Label>
          <Input
            value={hashtagPreferencesStr}
            onChange={(e) => setHashtagPreferencesStr(e.target.value)}
            className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-[#272727]">Brand guidelines</Label>
        <Textarea
          rows={3}
          value={brandGuidelines}
          onChange={(e) => setBrandGuidelines(e.target.value)}
          className="rounded-md border-[#E8E5DE] bg-white text-xs"
        />
      </div>
    </form>
  );
}
