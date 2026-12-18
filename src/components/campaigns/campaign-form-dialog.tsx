"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import { campaignFormSchema, type CampaignFormValues } from "@/lib/schemas";
import { PLATFORM_LIST } from "@/lib/platforms";
import type { Campaign, CampaignStatus, PlatformId } from "@/types/socialpilot";
import { addDays, toIsoDateString } from "@/lib/formatters";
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

export function CampaignFormDialog({
  open,
  onOpenChange,
  editingCampaign,
  defaultClientId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingCampaign?: Campaign | null;
  defaultClientId?: string;
}) {
  const { clients, addCampaign, updateCampaign } = useStudio();
  const activeClients = clients.filter((c) => !c.archived);
  const fallbackClientId =
    defaultClientId && defaultClientId !== "all"
      ? defaultClientId
      : activeClients[0]?.id ?? "";

  const form = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignFormSchema),
    defaultValues: {
      clientId: fallbackClientId,
      name: "",
      objective: "",
      description: "",
      startDate: toIsoDateString(new Date()),
      endDate: addDays(toIsoDateString(new Date()), 21),
      platforms: ["instagram"],
      targetAudience: "",
      status: "Planning",
      contentTarget: 8,
      notes: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingCampaign) {
      form.reset({
        clientId: editingCampaign.clientId,
        name: editingCampaign.name,
        objective: editingCampaign.objective,
        description: editingCampaign.description,
        startDate: editingCampaign.startDate,
        endDate: editingCampaign.endDate,
        platforms: editingCampaign.platforms,
        targetAudience: editingCampaign.targetAudience,
        status: editingCampaign.status,
        contentTarget: editingCampaign.contentTarget,
        notes: editingCampaign.notes,
      });
    } else {
      form.reset({
        clientId: fallbackClientId,
        name: "",
        objective: "",
        description: "",
        startDate: toIsoDateString(new Date()),
        endDate: addDays(toIsoDateString(new Date()), 21),
        platforms: ["instagram"],
        targetAudience: "",
        status: "Planning",
        contentTarget: 8,
        notes: "",
      });
    }
  }, [open, editingCampaign, fallbackClientId, form]);

  const watchedPlatforms = form.watch("platforms") ?? [];

  const togglePlatform = (pl: PlatformId) => {
    const current = form.getValues("platforms");
    const next = current.includes(pl)
      ? current.filter((p) => p !== pl)
      : [...current, pl];
    form.setValue("platforms", next, { shouldValidate: true });
  };

  const onSubmit = (values: CampaignFormValues) => {
    if (editingCampaign) {
      updateCampaign(editingCampaign.id, values);
      toast.success(`Updated campaign "${values.name}".`);
    } else {
      addCampaign(values);
      toast.success(`Created campaign "${values.name}".`);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-[#272727]">
            {editingCampaign ? "Edit campaign" : "New client campaign"}
          </DialogTitle>
          <DialogDescription className="text-xs text-[#686761]">
            Campaigns belong strictly to one client and group related posts,
            tasks, and reporting.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Client *</Label>
              <Select
                value={form.watch("clientId")}
                onValueChange={(v) =>
                  form.setValue("clientId", v ?? fallbackClientId)
                }
                disabled={Boolean(editingCampaign)}
              >
                <SelectTrigger className="h-9 w-full rounded-md border-[#E8E5DE]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                  {activeClients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.brandName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Status</Label>
              <Select
                value={form.watch("status")}
                onValueChange={(v) =>
                  form.setValue("status", (v ?? "Planning") as CampaignStatus)
                }
              >
                <SelectTrigger className="h-9 w-full rounded-md border-[#E8E5DE]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                  {(
                    ["Planning", "Active", "Paused", "Completed"] as CampaignStatus[]
                  ).map((st) => (
                    <SelectItem key={st} value={st}>
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="camp-name" className="text-xs font-semibold">
              Campaign Name *
            </Label>
            <Input
              id="camp-name"
              placeholder="e.g. Spring Glow Refill Launch"
              className="h-9 rounded-md border-[#E8E5DE]"
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="text-[11px] text-[#272727]">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="camp-obj" className="text-xs font-semibold">
              Objective *
            </Label>
            <Input
              id="camp-obj"
              placeholder="e.g. Drive 500 waitlist signups via Reels + Carousels"
              className="h-9 rounded-md border-[#E8E5DE]"
              {...form.register("objective")}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="camp-start" className="text-xs font-semibold">
                Start Date
              </Label>
                <Input
                  id="camp-start"
                  type="date"
                  className="h-9 rounded-md border-[#E8E5DE]"
                  {...form.register("startDate")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="camp-end" className="text-xs font-semibold">
                  End Date
                </Label>
                <Input
                  id="camp-end"
                  type="date"
                  className="h-9 rounded-md border-[#E8E5DE]"
                  {...form.register("endDate")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="camp-target" className="text-xs font-semibold">
                  Content Target
                </Label>
                <Input
                  id="camp-target"
                  type="number"
                  min={1}
                  className="h-9 rounded-md border-[#E8E5DE]"
                  {...form.register("contentTarget")}
                />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-semibold">Target Platforms</Label>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORM_LIST.map((pl) => {
                const selected = watchedPlatforms.includes(pl.id);
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => togglePlatform(pl.id)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? "border-[#272727] bg-[#272727] text-[#FFFFFF]"
                        : "border-[#E8E5DE] bg-[#FFFFFF] text-[#686761] hover:bg-[#EFEEE9]"
                    }`}
                  >
                    <PlatformIcon platform={pl.id} className="size-3.5" />
                    <span>{pl.name}</span>
                    {selected && <Check className="size-3" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="camp-aud" className="text-xs font-semibold">
              Target Audience
            </Label>
            <Input
              id="camp-aud"
              className="h-9 rounded-md border-[#E8E5DE]"
              {...form.register("targetAudience")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="camp-desc" className="text-xs font-semibold">
              Description
            </Label>
            <Textarea
              id="camp-desc"
              rows={2}
              className="rounded-md border-[#E8E5DE]"
              {...form.register("description")}
            />
          </div>

          <DialogFooter className="rounded-b-lg border-t border-[#E8E5DE] bg-[#F8F7F4]">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-[#272727] hover:bg-[#EFEEE9]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="rounded-md bg-[#272727] text-[#FFFFFF] hover:bg-[#3B3B38]"
            >
              {editingCampaign ? "Save campaign" : "Create campaign"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
