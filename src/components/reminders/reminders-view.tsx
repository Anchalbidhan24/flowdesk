"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Check,
  Clock,
  Plus,
  RotateCcw,
  Settings2,
  Trash2,
  X,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import { toIsoDateString } from "@/lib/formatters";
import type { SmartReminderKind, SmartReminderUrgency } from "@/lib/reminders";
import { ClientAvatar } from "@/components/shared/platform-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const KIND_LABELS: Record<SmartReminderKind, string> = {
  "scheduled-soon": "Upcoming schedule",
  "overdue-task": "Overdue task",
  "upcoming-task": "Upcoming task",
  "pending-approval": "Client approval",
  "changes-requested": "Changes requested",
  "account-attention": "Account check",
  "failed-post": "Failed post",
  custom: "Custom reminder",
};

const URGENCY_STYLES: Record<SmartReminderUrgency, string> = {
  urgent: "bg-[#F4E2E6] text-[#A65F75] border-[#E8CDD3]",
  warning: "bg-[#F1E8D9] text-[#806746] border-[#E6DAC5]",
  info: "bg-[#EAE5F4] text-[#786494] border-[#DCD3EC]",
};

export function RemindersView() {
  const {
    clients,
    posts,
    tasks,
    smartReminders,
    reminderState,
    preferences,
    selectedClientId,
    addCustomReminder,
    deleteCustomReminder,
    snoozeReminder,
    dismissReminder,
    completeReminder,
    resetDismissedReminders,
  } = useStudio();

  const activeClients = useMemo(
    () => clients.filter((c) => !c.archived),
    [clients]
  );
  const clientMap = useMemo(
    () => new Map(clients.map((c) => [c.id, c])),
    [clients]
  );

  const [clientFilter, setClientFilter] = useState<string>(selectedClientId);
  const [urgencyFilter, setUrgencyFilter] = useState<string>("all");
  const [kindFilter, setKindFilter] = useState<string>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteCustomId, setDeleteCustomId] = useState<string | null>(null);

  useEffect(() => {
    setClientFilter(selectedClientId);
  }, [selectedClientId]);

  const [formClientId, setFormClientId] = useState<string>(
    selectedClientId !== "all" ? selectedClientId : "none"
  );
  const [formTitle, setFormTitle] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formDueDate, setFormDueDate] = useState(() =>
    toIsoDateString(new Date())
  );
  const [formDueTime, setFormDueTime] = useState("10:00");
  const [formRelatedPostId, setFormRelatedPostId] = useState("none");
  const [formRelatedTaskId, setFormRelatedTaskId] = useState("none");

  const filteredReminders = useMemo(() => {
    return smartReminders.filter((item) => {
      if (clientFilter !== "all" && item.clientId !== clientFilter) {
        return false;
      }
      if (urgencyFilter !== "all" && item.urgency !== urgencyFilter) {
        return false;
      }
      if (kindFilter !== "all" && item.kind !== kindFilter) {
        return false;
      }
      return true;
    });
  }, [smartReminders, clientFilter, urgencyFilter, kindFilter]);

  const urgentCount = smartReminders.filter(
    (r) => r.urgency === "urgent"
  ).length;
  const warningCount = smartReminders.filter(
    (r) => r.urgency === "warning"
  ).length;
  const customCount = smartReminders.filter((r) => r.isCustom).length;
  const hiddenCount =
    reminderState.dismissedIds.length +
    Object.keys(reminderState.snoozedUntil).length;

  const clientPosts = useMemo(
    () =>
      formClientId !== "none"
        ? posts.filter((p) => p.clientId === formClientId)
        : posts.slice(0, 15),
    [posts, formClientId]
  );
  const clientTasks = useMemo(
    () =>
      formClientId !== "none"
        ? tasks.filter(
            (t) => t.clientId === formClientId && t.status !== "Completed"
          )
        : tasks.filter((t) => t.status !== "Completed").slice(0, 15),
    [tasks, formClientId]
  );

  const handleCreateCustomReminder = () => {
    if (formTitle.trim().length < 2) {
      toast.error("Please enter a reminder title.");
      return;
    }
    addCustomReminder({
      clientId: formClientId === "none" ? undefined : formClientId,
      title: formTitle.trim(),
      notes: formNotes.trim(),
      dueDate: formDueDate,
      dueTime: formDueTime || "10:00",
      relatedPostId:
        formRelatedPostId === "none" ? undefined : formRelatedPostId,
      relatedTaskId:
        formRelatedTaskId === "none" ? undefined : formRelatedTaskId,
    });
    toast.success(`Added custom reminder "${formTitle.trim()}".`);
    setFormTitle("");
    setFormNotes("");
    setFormRelatedPostId("none");
    setFormRelatedTaskId("none");
    setCreateOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#E8E5DE] pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs text-[#686761]">
            Lead window: {preferences.notifications.reminderLeadHours ?? 48}h
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#272727]">
            Smart reminders
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hiddenCount > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                resetDismissedReminders();
                toast.success("Restored snoozed and dismissed reminders.");
              }}
              className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
            >
              <RotateCcw className="size-3.5" />
              Restore hidden ({hiddenCount})
            </Button>
          )}
          <Link href="/settings">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727]"
            >
              <Settings2 className="size-3.5" />
              Rules
            </Button>
          </Link>
          <Button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-8 gap-1.5 rounded-md bg-[#272727] px-3 text-xs font-medium text-white hover:bg-[#3B3B38]"
          >
            <Plus className="size-3.5" />
            New reminder
          </Button>
        </div>
      </header>

      {/* Compact Horizontal Summary Strip */}
      <div className="grid grid-cols-2 divide-y divide-[#E8E5DE] rounded-lg border border-[#E8E5DE] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-4 py-3">
          <p className="text-xs text-[#686761]">Active reminders</p>
          <p className="mt-1 text-xl font-semibold text-[#272727] tabular-nums">
            {smartReminders.length}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-[#686761]">Urgent</p>
          <p className="mt-1 text-xl font-semibold text-[#272727] tabular-nums">
            {urgentCount}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-[#686761]">Action needed soon</p>
          <p className="mt-1 text-xl font-semibold text-[#272727] tabular-nums">
            {warningCount}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-[#686761]">Custom</p>
          <p className="mt-1 text-xl font-semibold text-[#272727] tabular-nums">
            {customCount}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-[#E8E5DE] bg-white p-3.5 sm:grid-cols-3">
        <Select
          value={clientFilter}
          onValueChange={(v) => {
            if (typeof v === "string") setClientFilter(v);
          }}
        >
          <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
            <SelectValue placeholder="Filter by client" />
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

        <Select
          value={urgencyFilter}
          onValueChange={(v) => {
            if (typeof v === "string") setUrgencyFilter(v);
          }}
        >
          <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
            <SelectValue placeholder="Urgency" />
          </SelectTrigger>
          <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
            <SelectItem value="all">All urgency levels</SelectItem>
            <SelectItem value="urgent">Urgent only</SelectItem>
            <SelectItem value="warning">Warnings</SelectItem>
            <SelectItem value="info">Informational</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={kindFilter}
          onValueChange={(v) => {
            if (typeof v === "string") setKindFilter(v);
          }}
        >
          <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
            <SelectValue placeholder="Reminder type" />
          </SelectTrigger>
          <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
            <SelectItem value="all">All types</SelectItem>
            {(Object.keys(KIND_LABELS) as SmartReminderKind[]).map((kind) => (
              <SelectItem key={kind} value={kind}>
                {KIND_LABELS[kind]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Reminder List */}
      {filteredReminders.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#E8E5DE] bg-white px-6 py-10 text-center">
          <Bell className="mx-auto size-6 text-[#8B8982]" />
          <p className="mt-2.5 text-sm font-medium text-[#272727]">
            All caught up.
          </p>
          <p className="mt-1 text-xs text-[#686761]">
            No active reminders match your current filters.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E8E5DE] rounded-lg border border-[#E8E5DE] bg-white">
          {filteredReminders.map((item) => {
            const client = item.clientId
              ? clientMap.get(item.clientId)
              : undefined;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-medium capitalize ${URGENCY_STYLES[item.urgency]}`}
                    >
                      {item.urgency === "urgent" && (
                        <AlertTriangle className="size-2.5" />
                      )}
                      {item.urgency}
                    </span>
                    <span className="rounded border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[10px] font-medium text-[#686761]">
                      {KIND_LABELS[item.kind]}
                    </span>
                    {client && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#E8E5DE] bg-white px-2 py-0.5 text-[10px] font-medium text-[#272727]">
                        <ClientAvatar client={client} size="xs" />
                        {client.brandName}
                      </span>
                    )}
                    <span className="text-[11px] text-[#8B8982]">
                      {item.dueLabel}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-[#272727]">
                    {item.title}
                  </p>
                  <p className="text-xs leading-relaxed text-[#686761]">
                    {item.message}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <Link href={item.actionHref}>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1 rounded-md border-[#E8E5DE] bg-white text-xs font-medium text-[#272727]"
                    >
                      {item.actionLabel}
                      <ArrowUpRight className="size-3.5" />
                    </Button>
                  </Link>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      snoozeReminder(item.id, 1);
                      toast.success("Snoozed reminder for 1 hour.");
                    }}
                    className="h-8 gap-1 rounded-md border-[#E8E5DE] bg-white text-xs text-[#686761]"
                  >
                    <Clock className="size-3" />
                    1h
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      snoozeReminder(item.id, 24);
                      toast.success("Snoozed reminder for 1 day.");
                    }}
                    className="h-8 gap-1 rounded-md border-[#E8E5DE] bg-white text-xs text-[#686761]"
                  >
                    <Clock className="size-3" />
                    1d
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      completeReminder(item.id);
                      toast.success("Marked reminder complete.");
                    }}
                    className="h-8 gap-1 rounded-md border border-[#D3DEC8] bg-[#E4EBDD] px-2.5 text-xs font-medium text-[#53664D] hover:bg-[#D5E1CA]"
                  >
                    <Check className="size-3.5" />
                    Done
                  </Button>

                  {item.isCustom && item.customReminderId ? (
                    <button
                      type="button"
                      aria-label="Delete custom reminder"
                      onClick={() => setDeleteCustomId(item.customReminderId!)}
                      className="flex size-8 items-center justify-center rounded-md border border-[#E8E5DE] text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      aria-label="Dismiss reminder"
                      onClick={() => {
                        dismissReminder(item.id);
                        toast.success("Dismissed reminder.");
                      }}
                      className="flex size-8 items-center justify-center rounded-md border border-[#E8E5DE] text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Custom Reminder Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-[#272727]">
              New custom reminder
            </DialogTitle>
            <DialogDescription className="text-xs text-[#686761]">
              Schedule a follow-up optionally linked to a client, post, or task.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs font-medium">Title</Label>
              <Input
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g. Follow up with Claire on Winter reel"
                className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">Client (optional)</Label>
              <Select
                value={formClientId}
                onValueChange={(v) => {
                  if (typeof v === "string") {
                    setFormClientId(v);
                    setFormRelatedPostId("none");
                    setFormRelatedTaskId("none");
                  }
                }}
              >
                <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                  <SelectItem value="none">Workspace / general</SelectItem>
                  {activeClients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.brandName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-medium">Due date</Label>
                <Input
                  type="date"
                  value={formDueDate}
                  onChange={(e) => setFormDueDate(e.target.value)}
                  className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium">Time</Label>
                <Input
                  type="time"
                  value={formDueTime}
                  onChange={(e) => setFormDueTime(e.target.value)}
                  className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  Link post (optional)
                </Label>
                <Select
                  value={formRelatedPostId}
                  onValueChange={(v) => {
                    if (typeof v === "string") setFormRelatedPostId(v);
                  }}
                >
                  <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                    <SelectItem value="none">None</SelectItem>
                    {clientPosts.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  Link task (optional)
                </Label>
                <Select
                  value={formRelatedTaskId}
                  onValueChange={(v) => {
                    if (typeof v === "string") setFormRelatedTaskId(v);
                  }}
                >
                  <SelectTrigger className="h-8 rounded-md border-[#E8E5DE] bg-white text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                    <SelectItem value="none">None</SelectItem>
                    {clientTasks.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">Notes</Label>
              <Textarea
                rows={2}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                placeholder="Context for this reminder..."
                className="rounded-md border-[#E8E5DE] bg-white text-xs"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
              className="rounded-md border-[#E8E5DE] text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleCreateCustomReminder}
              className="rounded-md bg-[#272727] text-xs font-medium text-white hover:bg-[#3B3B38]"
            >
              Create reminder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteCustomId)}
        onOpenChange={(open) => {
          if (!open) setDeleteCustomId(null);
        }}
        title="Delete custom reminder?"
        description="Remove this custom reminder from your Smart reminders center?"
        confirmLabel="Delete reminder"
        onConfirm={() => {
          if (!deleteCustomId) return;
          deleteCustomReminder(deleteCustomId);
          toast.success("Deleted custom reminder.");
          setDeleteCustomId(null);
        }}
      />
    </div>
  );
}
