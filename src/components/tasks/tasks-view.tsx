"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Edit3,
  List,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import { DEFAULT_TASK_TEMPLATES } from "@/lib/seed-data";
import type { Task, TaskPriority, TaskStatus } from "@/types/socialpilot";
import { isTaskOverdue } from "@/lib/data-access";
import {
  addDays,
  formatReadableDate,
  toIsoDateString,
} from "@/lib/formatters";
import {
  ClientAvatar,
  TaskPriorityBadge,
  TaskStatusBadge,
} from "@/components/shared/platform-badge";
import { TaskFormDialog } from "@/components/tasks/task-form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function TasksView() {
  const {
    clients,
    tasks,
    campaigns,
    selectedClientId,
    addTask,
    updateTask,
    deleteTask,
  } = useStudio();

  const activeClients = useMemo(
    () => clients.filter((c) => !c.archived),
    [clients]
  );

  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [clientFilter, setClientFilter] = useState<string>(selectedClientId);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "all">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sortAsc, setSortAsc] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  useEffect(() => {
    setClientFilter(selectedClientId);
  }, [selectedClientId]);

  const todayStr = toIsoDateString(new Date());

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (clientFilter !== "all" && t.clientId !== clientFilter) return false;
        if (statusFilter !== "all" && t.status !== statusFilter) return false;
        if (priorityFilter !== "all" && t.priority !== priorityFilter) {
          return false;
        }
        if (
          q &&
          !t.title.toLowerCase().includes(q) &&
          !t.description.toLowerCase().includes(q) &&
          !t.category.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortAsc
          ? a.dueDate.localeCompare(b.dueDate)
          : b.dueDate.localeCompare(a.dueDate)
      );
  }, [tasks, clientFilter, statusFilter, priorityFilter, searchQuery, sortAsc]);

  const overdueCount = filteredTasks.filter((t) =>
    isTaskOverdue(t, todayStr)
  ).length;
  const completedCount = filteredTasks.filter(
    (t) => t.status === "Completed"
  ).length;

  const handleQuickCreateFromTemplate = (
    tpl: (typeof DEFAULT_TASK_TEMPLATES)[number]
  ) => {
    const targetClientId =
      clientFilter !== "all" ? clientFilter : activeClients[0]?.id;
    if (!targetClientId) {
      toast.error("Create a client first before adding tasks.");
      return;
    }
    const created = addTask({
      clientId: targetClientId,
      title: tpl.title,
      description: tpl.description,
      dueDate: addDays(todayStr, 3),
      priority: tpl.priority,
      status: "To Do",
      category: tpl.category,
      internalNotes: "",
    });
    const cliName =
      clients.find((c) => c.id === targetClientId)?.brandName ?? "client";
    toast.success(`Added "${created.title}" for ${cliName}.`);
  };

  // Group tasks by due date for Calendar View
  const tasksGroupedByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of filteredTasks) {
      const list = map.get(t.dueDate) ?? [];
      list.push(t);
      map.set(t.dueDate, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredTasks]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col justify-between gap-4 border-b border-[#E8E5DE] pb-5 md:flex-row md:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-[#272727]">
              {filteredTasks.length} tasks ({completedCount} completed)
            </span>
            {overdueCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#E8CDD3] bg-[#F4E2E6] px-2 py-0.5 text-[11px] font-medium text-[#A65F75]">
                <AlertTriangle className="size-3" />
                {overdueCount} overdue
              </span>
            )}
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-[#272727]">
            Tasks &amp; client deliverables
          </h2>
          <p className="text-xs text-[#686761] sm:text-sm">
            Track asset collection, caption drafting, creative reviews, and
            monthly reporting across every client.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            setEditingTask(null);
            setDialogOpen(true);
          }}
          className="h-9 gap-1.5 rounded-md bg-[#272727] px-4 text-xs font-medium text-[#FFFFFF] hover:bg-[#3B3B38] sm:text-sm"
        >
          <Plus className="size-4" />
          New task
        </Button>
      </section>

      {/* Quick Workflow Templates */}
      <section className="rounded-lg border border-[#E8E5DE] bg-[#F8F7F4] px-4 py-3">
        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[#686761]">
          <Sparkles className="size-3.5 text-[#272727]" />
          Quick workflow templates (adds to{" "}
          {clientFilter !== "all"
            ? clients.find((c) => c.id === clientFilter)?.brandName
            : activeClients[0]?.brandName ?? "first client"}
          ):
        </p>
        <div className="flex flex-wrap gap-1.5">
          {DEFAULT_TASK_TEMPLATES.map((tpl) => (
            <button
              key={tpl.title}
              type="button"
              onClick={() => handleQuickCreateFromTemplate(tpl)}
              className="rounded-md border border-[#E8E5DE] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-medium text-[#272727] transition-colors hover:bg-[#EFEEE9]"
            >
              + {tpl.title}
            </button>
          ))}
        </div>
      </section>

      {/* Filters & View Mode */}
      <section className="flex flex-col gap-3 rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8B8982]" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              className="h-9 rounded-md border-[#E8E5DE] pl-9 text-xs"
            />
          </div>

          <Select
            value={clientFilter}
            onValueChange={(v) => setClientFilter(v ?? "all")}
          >
            <SelectTrigger className="h-9 w-44 rounded-md border-[#E8E5DE] text-xs">
              <SelectValue placeholder="All clients" />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
              <SelectItem value="all">All clients</SelectItem>
              {activeClients.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.brandName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(v) =>
              setStatusFilter((v ?? "all") as TaskStatus | "all")
            }
          >
            <SelectTrigger className="h-9 w-36 rounded-md border-[#E8E5DE] text-xs">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="To Do">To Do</SelectItem>
              <SelectItem value="In Progress">In Progress</SelectItem>
              <SelectItem value="Waiting">Waiting</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={priorityFilter}
            onValueChange={(v) =>
              setPriorityFilter((v ?? "all") as TaskPriority | "all")
            }
          >
            <SelectTrigger className="h-9 w-36 rounded-md border-[#E8E5DE] text-xs">
              <SelectValue placeholder="All priorities" />
            </SelectTrigger>
            <SelectContent className="rounded-md border-[#E8E5DE] bg-[#FFFFFF]">
              <SelectItem value="all">All priorities</SelectItem>
              <SelectItem value="Urgent">Urgent</SelectItem>
              <SelectItem value="High">High</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="Low">Low</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSortAsc((s) => !s)}
            className="h-9 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs text-[#272727] hover:bg-[#EFEEE9]"
          >
            Due date: {sortAsc ? "Earliest" : "Latest"}
          </Button>
        </div>

        <div className="flex items-center gap-1 self-start rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-1 lg:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
              viewMode === "list"
                ? "bg-[#FFFFFF] text-[#272727] shadow-2xs"
                : "text-[#686761] hover:text-[#272727]"
            }`}
          >
            <List className="size-3.5" />
            List
          </button>
          <button
            type="button"
            onClick={() => setViewMode("calendar")}
            className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
              viewMode === "calendar"
                ? "bg-[#FFFFFF] text-[#272727] shadow-2xs"
                : "text-[#686761] hover:text-[#272727]"
            }`}
          >
            <CalendarDays className="size-3.5" />
            Schedule
          </button>
        </div>
      </section>

      {/* Tasks List / Calendar */}
      {filteredTasks.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#DDD9D0] bg-[#FFFFFF] p-10 text-center">
          <CheckSquare className="mx-auto size-7 text-[#8B8982]" />
          <p className="mt-3 text-sm font-semibold text-[#272727]">
            No tasks match your filters
          </p>
          <p className="mt-1 text-xs text-[#686761]">
            Clear filters or create a new client deliverable to get started.
          </p>
        </div>
      ) : viewMode === "list" ? (
        <section className="divide-y divide-[#E8E5DE] overflow-hidden rounded-lg border border-[#E8E5DE] bg-[#FFFFFF]">
          {filteredTasks.map((task) => {
            const client = clients.find((c) => c.id === task.clientId);
            const camp = task.relatedCampaignId
              ? campaigns.find((c) => c.id === task.relatedCampaignId)
              : undefined;
            const overdue = isTaskOverdue(task, todayStr);

            return (
              <div
                key={task.id}
                className={`flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-[#F8F7F4] sm:flex-row sm:items-center ${
                  overdue ? "border-l-2 border-l-[#272727] bg-[#F8F7F4]/60" : ""
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/clients/${task.clientId}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E8E5DE] bg-[#FFFFFF] px-2 py-0.5 text-xs font-medium text-[#272727] hover:bg-[#EFEEE9]"
                    >
                      <ClientAvatar client={client} size="xs" />
                      {client?.brandName}
                    </Link>
                    <TaskStatusBadge status={task.status} />
                    <TaskPriorityBadge priority={task.priority} />
                    <span className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] text-[#686761]">
                      {task.category}
                    </span>
                    {camp && (
                      <Link
                        href={`/campaigns/${camp.id}`}
                        className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-[11px] font-medium text-[#272727] hover:underline"
                      >
                        {camp.name}
                      </Link>
                    )}
                    <span
                      className={`text-xs ${
                        overdue
                          ? "font-semibold text-[#272727]"
                          : "text-[#686761]"
                      }`}
                    >
                      Due {formatReadableDate(task.dueDate)}
                      {overdue ? " · Overdue" : ""}
                    </span>
                  </div>

                  <p
                    className={`text-sm font-semibold ${
                      task.status === "Completed"
                        ? "line-through text-[#8B8982]"
                        : "text-[#272727]"
                    }`}
                  >
                    {task.title}
                  </p>
                  {task.description && (
                    <p className="text-xs text-[#686761]">{task.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const next =
                        task.status === "Completed" ? "To Do" : "Completed";
                      updateTask(task.id, { status: next });
                      toast.success(
                        next === "Completed"
                          ? `Completed "${task.title}".`
                          : `Reopened "${task.title}".`
                      );
                    }}
                    className="h-8 gap-1 rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-xs text-[#272727] hover:bg-[#EFEEE9]"
                  >
                    <CheckCircle2 className="size-3.5" />
                    {task.status === "Completed" ? "Reopen" : "Complete"}
                  </Button>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingTask(task);
                      setDialogOpen(true);
                    }}
                    className="rounded-md text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                  >
                    <Edit3 className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => setDeleteTarget(task)}
                    className="rounded-md text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </section>
      ) : (
        <section className="space-y-4">
          {tasksGroupedByDate.map(([dateStr, items]) => {
            const isPast = dateStr < todayStr;
            return (
              <div
                key={dateStr}
                className="space-y-2.5 rounded-lg border border-[#E8E5DE] bg-[#FFFFFF] p-4"
              >
                <div className="flex items-center justify-between border-b border-[#E8E5DE] pb-2">
                  <h3 className="text-sm font-semibold text-[#272727]">
                    {formatReadableDate(dateStr)}
                    {dateStr === todayStr ? " (Today)" : ""}
                  </h3>
                  {isPast && (
                    <span className="text-[11px] font-medium text-[#272727]">
                      Past due window
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {items.map((t) => {
                    const cli = clients.find((c) => c.id === t.clientId);
                    return (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-2 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <ClientAvatar client={cli} size="xs" />
                            <span className="truncate text-[11px] font-semibold text-[#686761]">
                              {cli?.brandName}
                            </span>
                            <TaskStatusBadge status={t.status} />
                          </div>
                          <p className="mt-1 truncate text-xs font-semibold text-[#272727]">
                            {t.title}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() =>
                            updateTask(t.id, {
                              status:
                                t.status === "Completed"
                                  ? "To Do"
                                  : "Completed",
                            })
                          }
                          className="rounded-md border-[#E8E5DE] bg-[#FFFFFF] text-[#272727] hover:bg-[#EFEEE9]"
                        >
                          {t.status === "Completed" ? "Undo" : "Done"}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      )}

      <TaskFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingTask={editingTask}
        defaultClientId={clientFilter !== "all" ? clientFilter : undefined}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Task?"
        description={
          deleteTarget ? `Delete task "${deleteTarget.title}"?` : ""
        }
        confirmLabel="Delete Task"
        onConfirm={() => {
          if (deleteTarget) {
            deleteTask(deleteTarget.id);
            toast.success("Task deleted.");
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
