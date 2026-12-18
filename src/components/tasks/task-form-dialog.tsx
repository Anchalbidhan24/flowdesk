"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useStudio } from "@/components/providers/studio-provider";
import { taskFormSchema, type TaskFormValues } from "@/lib/schemas";
import { DEFAULT_TASK_TEMPLATES } from "@/lib/seed-data";
import type { Task, TaskPriority, TaskStatus } from "@/types/socialpilot";
import { addDays, toIsoDateString } from "@/lib/formatters";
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

export function TaskFormDialog({
  open,
  onOpenChange,
  editingTask,
  defaultClientId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingTask?: Task | null;
  defaultClientId?: string;
}) {
  const { clients, campaigns, addTask, updateTask } = useStudio();

  const activeClients = clients.filter((c) => !c.archived);
  const fallbackClientId =
    defaultClientId && defaultClientId !== "all"
      ? defaultClientId
      : activeClients[0]?.id ?? "";

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      clientId: fallbackClientId,
      title: "",
      description: "",
      dueDate: addDays(toIsoDateString(new Date()), 2),
      priority: "Medium",
      status: "To Do",
      category: "Content",
      relatedCampaignId: "",
      internalNotes: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      form.reset({
        clientId: editingTask.clientId,
        title: editingTask.title,
        description: editingTask.description,
        dueDate: editingTask.dueDate,
        priority: editingTask.priority,
        status: editingTask.status,
        category: editingTask.category,
        relatedCampaignId: editingTask.relatedCampaignId ?? "",
        internalNotes: editingTask.internalNotes,
      });
    } else {
      form.reset({
        clientId: fallbackClientId,
        title: "",
        description: "",
        dueDate: addDays(toIsoDateString(new Date()), 2),
        priority: "Medium",
        status: "To Do",
        category: "Content",
        relatedCampaignId: "",
        internalNotes: "",
      });
    }
  }, [open, editingTask, fallbackClientId, form]);

  const watchedClientId = form.watch("clientId");
  const clientCampaigns = campaigns.filter(
    (c) => c.clientId === watchedClientId
  );

  const applyTemplate = (title: string) => {
    const tpl = DEFAULT_TASK_TEMPLATES.find((t) => t.title === title);
    if (!tpl) return;
    form.setValue("title", tpl.title);
    form.setValue("category", tpl.category);
    form.setValue("description", tpl.description);
    form.setValue("priority", tpl.priority);
  };

  const onSubmit = (values: TaskFormValues) => {
    const payload = {
      ...values,
      relatedCampaignId: values.relatedCampaignId || undefined,
      relatedPostId: editingTask?.relatedPostId,
    };
    if (editingTask) {
      updateTask(editingTask.id, payload);
      toast.success(`Updated task "${values.title}".`);
    } else {
      addTask(payload);
      toast.success(`Created task "${values.title}".`);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-5 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-[#272727]">
            {editingTask ? "Edit task" : "New client task"}
          </DialogTitle>
          <DialogDescription className="text-xs text-[#686761]">
            Track deliverables, approvals, and deadlines per client.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
          {!editingTask && (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                Quick template (optional)
              </Label>
              <Select
                onValueChange={(v) => {
                  if (typeof v === "string" && v) applyTemplate(v);
                }}
              >
                <SelectTrigger className="h-9 w-full rounded-md border-[#E8E5DE] bg-[#F8F7F4] text-xs">
                  <SelectValue placeholder="Choose a workflow template..." />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                  {DEFAULT_TASK_TEMPLATES.map((t) => (
                    <SelectItem key={t.title} value={t.title}>
                      {t.title} ({t.category})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="task-client" className="text-xs font-semibold">
                Client *
              </Label>
              <Select
                value={watchedClientId}
                onValueChange={(v) => {
                  form.setValue("clientId", v ?? fallbackClientId);
                  form.setValue("relatedCampaignId", "");
                }}
              >
                <SelectTrigger
                  id="task-client"
                  className="h-9 w-full rounded-md border-[#E8E5DE]"
                >
                  <SelectValue placeholder="Select client" />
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
              <Label htmlFor="task-due" className="text-xs font-semibold">
                Due date *
              </Label>
              <Input
                id="task-due"
                type="date"
                className="h-9 rounded-md border-[#E8E5DE]"
                {...form.register("dueDate")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-title" className="text-xs font-semibold">
              Task title *
            </Label>
            <Input
              id="task-title"
              placeholder="e.g. Draft January carousel captions"
              className="h-9 rounded-md border-[#E8E5DE]"
              {...form.register("title")}
            />
            {form.formState.errors.title && (
              <p className="text-[11px] text-[#272727]">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Priority</Label>
              <Select
                value={form.watch("priority")}
                onValueChange={(v) =>
                  form.setValue("priority", (v ?? "Medium") as TaskPriority)
                }
              >
                <SelectTrigger className="h-9 w-full rounded-md border-[#E8E5DE]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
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

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Status</Label>
              <Select
                value={form.watch("status")}
                onValueChange={(v) =>
                  form.setValue("status", (v ?? "To Do") as TaskStatus)
                }
              >
                <SelectTrigger className="h-9 w-full rounded-md border-[#E8E5DE]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                  {(
                    [
                      "To Do",
                      "In Progress",
                      "Waiting",
                      "Completed",
                    ] as TaskStatus[]
                  ).map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="task-cat" className="text-xs font-semibold">
                Category
              </Label>
              <Input
                id="task-cat"
                className="h-9 rounded-md border-[#E8E5DE]"
                {...form.register("category")}
              />
            </div>
          </div>

          {clientCampaigns.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                Related campaign (optional)
              </Label>
              <Select
                value={form.watch("relatedCampaignId") || "__none__"}
                onValueChange={(v) =>
                  form.setValue(
                    "relatedCampaignId",
                    v === "__none__" ? "" : v ?? ""
                  )
                }
              >
                <SelectTrigger className="h-9 w-full rounded-md border-[#E8E5DE]">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
                  <SelectItem value="__none__">No campaign</SelectItem>
                  {clientCampaigns.map((camp) => (
                    <SelectItem key={camp.id} value={camp.id}>
                      {camp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="task-desc" className="text-xs font-semibold">
              Description
            </Label>
            <Textarea
              id="task-desc"
              rows={2}
              className="rounded-md border-[#E8E5DE]"
              {...form.register("description")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-notes" className="text-xs font-semibold">
              Internal Notes
            </Label>
            <Input
              id="task-notes"
              className="h-9 rounded-md border-[#E8E5DE]"
              {...form.register("internalNotes")}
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
              {editingTask ? "Save task" : "Create task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
