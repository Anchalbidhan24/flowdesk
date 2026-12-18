"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useStudio } from "@/components/providers/studio-provider";
import { clientFormSchema, type ClientFormValues } from "@/lib/schemas";
import type { Client, ClientStatus } from "@/types/socialpilot";
import { toIsoDateString } from "@/lib/formatters";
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

const CLIENT_COLOR_PRESETS = [
  "#272727",
  "#404040",
  "#686761",
  "#8B8982",
  "#A3A3A3",
  "#DDD9D0",
];

interface ClientFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingClient?: Client | null;
  onCreated?: (client: Client) => void;
}

export function ClientFormDialog({
  open,
  onOpenChange,
  editingClient,
  onCreated,
}: ClientFormDialogProps) {
  const { addClient, updateClient } = useStudio();

  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: {
      brandName: "",
      logoText: "CB",
      brandColor: "#272727",
      logoImageUrl: "",
      industry: "",
      contactName: "",
      email: "",
      phone: "",
      website: "",
      status: "Active",
      startDate: toIsoDateString(new Date()),
      contractEndDate: "",
      servicesProvidedInput: "Content Strategy, Social Scheduling",
      monthlyContentTarget: 12,
      internalNotes: "",
      brandDescription: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingClient) {
      form.reset({
        brandName: editingClient.brandName,
        logoText: editingClient.logoText,
        brandColor: editingClient.brandColor,
        logoImageUrl: editingClient.logoImageUrl ?? "",
        industry: editingClient.industry,
        contactName: editingClient.contactName,
        email: editingClient.email ?? "",
        phone: editingClient.phone ?? "",
        website: editingClient.website ?? "",
        status: editingClient.status,
        startDate: editingClient.startDate,
        contractEndDate: editingClient.contractEndDate ?? "",
        servicesProvidedInput: editingClient.servicesProvided.join(", "),
        monthlyContentTarget: editingClient.monthlyContentTarget,
        internalNotes: editingClient.internalNotes,
        brandDescription: editingClient.brandDescription,
      });
    } else {
      form.reset({
        brandName: "",
        logoText: "CB",
        brandColor: "#272727",
        logoImageUrl: "",
        industry: "",
        contactName: "",
        email: "",
        phone: "",
        website: "",
        status: "Active",
        startDate: toIsoDateString(new Date()),
        contractEndDate: "",
        servicesProvidedInput: "Content Strategy, Social Scheduling",
        monthlyContentTarget: 12,
        internalNotes: "",
        brandDescription: "",
      });
    }
  }, [open, editingClient, form]);

  const brandName = form.watch("brandName");
  useEffect(() => {
    if (!editingClient && brandName.trim().length >= 2) {
      const words = brandName.trim().split(/\s+/);
      const auto =
        words.length >= 2
          ? `${words[0][0]}${words[1][0]}`.toUpperCase()
          : brandName.trim().slice(0, 2).toUpperCase();
      form.setValue("logoText", auto);
    }
  }, [brandName, editingClient, form]);

  const onSubmit = (values: ClientFormValues) => {
    const servicesProvided = values.servicesProvidedInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      brandName: values.brandName,
      logoText: values.logoText.toUpperCase(),
      brandColor: values.brandColor,
      logoImageUrl: values.logoImageUrl || undefined,
      industry: values.industry,
      contactName: values.contactName,
      email: values.email || undefined,
      phone: values.phone || undefined,
      website: values.website || undefined,
      status: values.status,
      startDate: values.startDate,
      contractEndDate: values.contractEndDate || undefined,
      servicesProvided,
      monthlyContentTarget: values.monthlyContentTarget,
      internalNotes: values.internalNotes,
      brandDescription: values.brandDescription,
    };

    if (editingClient) {
      updateClient(editingClient.id, payload);
      toast.success(`Updated client "${values.brandName}".`);
      onOpenChange(false);
    } else {
      const created = addClient(payload);
      toast.success(`Created workspace for "${created.brandName}".`);
      onOpenChange(false);
      onCreated?.(created);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-[#272727]">
            {editingClient ? `Edit ${editingClient.brandName}` : "Add client"}
          </DialogTitle>
          <DialogDescription className="text-xs text-[#686761]">
            Creates an isolated client workspace with its own brand kit, posts,
            calendar, tasks, campaigns, and media scope.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cli-name" className="text-xs font-medium">
                Brand / business name *
              </Label>
              <Input
                id="cli-name"
                placeholder="e.g. Velvet Bakery"
                className="h-8 rounded-md border-[#E8E5DE]"
                {...form.register("brandName")}
              />
              {form.formState.errors.brandName && (
                <p className="text-[11px] font-medium text-[#272727]">
                  {form.formState.errors.brandName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cli-industry" className="text-xs font-medium">
                Industry / niche *
              </Label>
              <Input
                id="cli-industry"
                placeholder="e.g. Skincare, SaaS, Hospitality"
                className="h-8 rounded-md border-[#E8E5DE]"
                {...form.register("industry")}
              />
              {form.formState.errors.industry && (
                <p className="text-[11px] font-medium text-[#272727]">
                  {form.formState.errors.industry.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="cli-initials" className="text-xs font-medium">
                Logo initials
              </Label>
              <Input
                id="cli-initials"
                maxLength={4}
                className="h-8 rounded-md border-[#E8E5DE] uppercase"
                {...form.register("logoText")}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs font-medium">Monochrome tone</Label>
              <div className="flex flex-wrap items-center gap-2">
                {CLIENT_COLOR_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select color ${hex}`}
                    onClick={() => form.setValue("brandColor", hex)}
                    className={`size-6 rounded-md border-2 transition-transform ${
                      form.watch("brandColor") === hex
                        ? "scale-110 border-[#272727]"
                        : "border-transparent"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <Input
                  type="text"
                  className="h-8 w-24 rounded-md border-[#E8E5DE] text-xs"
                  {...form.register("brandColor")}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="cli-contact" className="text-xs font-medium">
                Client contact name *
              </Label>
              <Input
                id="cli-contact"
                placeholder="e.g. Sarah Jenkins"
                className="h-8 rounded-md border-[#E8E5DE]"
                {...form.register("contactName")}
              />
              {form.formState.errors.contactName && (
                <p className="text-[11px] font-medium text-[#272727]">
                  {form.formState.errors.contactName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cli-email" className="text-xs font-medium">
                Email (optional)
              </Label>
              <Input
                id="cli-email"
                type="email"
                placeholder="client@brand.com"
                className="h-8 rounded-md border-[#E8E5DE]"
                {...form.register("email")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cli-phone" className="text-xs font-medium">
                Phone (optional)
              </Label>
              <Input
                id="cli-phone"
                placeholder="+1 (555) 000-0000"
                className="h-8 rounded-md border-[#E8E5DE]"
                {...form.register("phone")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="cli-status" className="text-xs font-medium">
                Client status
              </Label>
              <Select
                value={form.watch("status")}
                onValueChange={(v) =>
                  form.setValue("status", (v ?? "Active") as ClientStatus)
                }
              >
                <SelectTrigger
                  id="cli-status"
                  className="h-8 w-full rounded-md border-[#E8E5DE]"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  {(
                    [
                      "Lead",
                      "Onboarding",
                      "Active",
                      "Paused",
                      "Completed",
                    ] as ClientStatus[]
                  ).map((st) => (
                    <SelectItem key={st} value={st}>
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cli-start" className="text-xs font-medium">
                Start date
              </Label>
              <Input
                id="cli-start"
                type="date"
                className="h-8 rounded-md border-[#E8E5DE]"
                {...form.register("startDate")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cli-target" className="text-xs font-medium">
                Monthly content target
              </Label>
              <Input
                id="cli-target"
                type="number"
                min={1}
                max={300}
                className="h-8 rounded-md border-[#E8E5DE]"
                {...form.register("monthlyContentTarget")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cli-website" className="text-xs font-medium">
                Website (optional)
              </Label>
              <Input
                id="cli-website"
                placeholder="https://example.com"
                className="h-8 rounded-md border-[#E8E5DE]"
                {...form.register("website")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cli-end" className="text-xs font-medium">
                Contract end date (optional)
              </Label>
              <Input
                id="cli-end"
                type="date"
                className="h-8 rounded-md border-[#E8E5DE]"
                {...form.register("contractEndDate")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cli-services" className="text-xs font-medium">
              Services provided (comma separated)
            </Label>
            <Input
              id="cli-services"
              placeholder="Content Strategy, Reels Production, Community Management"
              className="h-8 rounded-md border-[#E8E5DE]"
              {...form.register("servicesProvidedInput")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cli-desc" className="text-xs font-medium">
              Brand description
            </Label>
            <Textarea
              id="cli-desc"
              rows={2}
              placeholder="Summary of the brand's mission and offerings..."
              className="rounded-md border-[#E8E5DE]"
              {...form.register("brandDescription")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cli-notes" className="text-xs font-medium">
              Internal agency notes (private)
            </Label>
            <Textarea
              id="cli-notes"
              rows={2}
              placeholder="Meeting preferences, billing cadence, or review notes..."
              className="rounded-md border-[#E8E5DE]"
              {...form.register("internalNotes")}
            />
          </div>

          <DialogFooter className="rounded-b-lg border-t border-[#E8E5DE] bg-[#F8F7F4]">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-md border-[#E8E5DE]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="rounded-md bg-[#272727] px-4 text-white hover:bg-[#3B3B38]"
            >
              {editingClient ? "Save changes" : "Create workspace"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
