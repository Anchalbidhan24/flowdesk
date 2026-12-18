import type {
  Client,
  CustomReminder,
  Post,
  ReminderStateMap,
  SocialAccount,
  Task,
  UserPreferences,
} from "@/types/socialpilot";
import { addDays, toIsoDateString } from "@/lib/formatters";
import { isTaskOverdue } from "@/lib/data-access";

export type SmartReminderKind =
  | "scheduled-soon"
  | "overdue-task"
  | "upcoming-task"
  | "pending-approval"
  | "changes-requested"
  | "account-attention"
  | "failed-post"
  | "custom";

export type SmartReminderUrgency = "urgent" | "warning" | "info";

export interface SmartReminderItem {
  id: string;
  kind: SmartReminderKind;
  urgency: SmartReminderUrgency;
  clientId?: string;
  clientName?: string;
  title: string;
  message: string;
  dueLabel: string;
  actionHref: string;
  actionLabel: string;
  isCustom: boolean;
  customReminderId?: string;
  snoozedUntil?: string;
}

export function computeSmartReminders(params: {
  clients: Client[];
  posts: Post[];
  tasks: Task[];
  accounts: SocialAccount[];
  customReminders: CustomReminder[];
  reminderState: ReminderStateMap;
  preferences: UserPreferences;
  clientScope?: string;
  now?: Date;
}): SmartReminderItem[] {
  const {
    clients,
    posts,
    tasks,
    accounts,
    customReminders,
    reminderState,
    preferences,
    clientScope = "all",
    now = new Date(),
  } = params;

  const todayStr = toIsoDateString(now);
  const leadHours = preferences.notifications.reminderLeadHours ?? 24;
  const horizonDays = Math.max(1, Math.ceil(leadHours / 24));
  const scheduleHorizonStr = addDays(todayStr, horizonDays);

  const clientMap = new Map(clients.map((c) => [c.id, c]));
  const dismissedSet = new Set(reminderState.dismissedIds);
  const completedSet = new Set(reminderState.completedIds);
  const nowMs = now.getTime();

  const items: SmartReminderItem[] = [];

  const isSuppressed = (id: string) => {
    if (dismissedSet.has(id) || completedSet.has(id)) return true;
    const snoozeIso = reminderState.snoozedUntil[id];
    if (snoozeIso && new Date(snoozeIso).getTime() > nowMs) return true;
    return false;
  };

  // 1. Upcoming Scheduled Posts
  if (preferences.notifications.scheduleReminders) {
    for (const post of posts) {
      if (post.status !== "Scheduled") continue;
      if (clientScope !== "all" && post.clientId !== clientScope) continue;
      const client = clientMap.get(post.clientId);
      if (client?.archived) continue;
      if (post.scheduledDate < todayStr || post.scheduledDate > scheduleHorizonStr) {
        continue;
      }

      const id = `rem_sched_${post.id}`;
      if (isSuppressed(id)) continue;

      items.push({
        id,
        kind: "scheduled-soon",
        urgency: post.scheduledDate === todayStr ? "warning" : "info",
        clientId: post.clientId,
        clientName: client?.brandName,
        title: `Scheduled Post: ${post.title}`,
        message: `${
          post.scheduledDate === todayStr ? "Planned for today" : `Planned for ${post.scheduledDate}`
        } at ${post.scheduledTime}. Ready for manual handoff or review.`,
        dueLabel: `${post.scheduledDate} ${post.scheduledTime}`,
        actionHref: `/create?edit=${post.id}`,
        actionLabel: "Open Post",
        isCustom: false,
      });
    }
  }

  // 2. Overdue & Upcoming Tasks
  if (preferences.notifications.overdueTaskAlerts ?? true) {
    const taskHorizon = addDays(todayStr, 2);
    for (const task of tasks) {
      if (task.status === "Completed") continue;
      if (clientScope !== "all" && task.clientId !== clientScope) continue;
      const client = clientMap.get(task.clientId);
      if (client?.archived) continue;

      const overdue = isTaskOverdue(task, todayStr);
      if (!overdue && task.dueDate > taskHorizon) continue;

      const id = `rem_task_${task.id}`;
      if (isSuppressed(id)) continue;

      items.push({
        id,
        kind: overdue ? "overdue-task" : "upcoming-task",
        urgency: overdue ? "urgent" : "warning",
        clientId: task.clientId,
        clientName: client?.brandName,
        title: overdue
          ? `Overdue Task: ${task.title}`
          : `Upcoming Deadline: ${task.title}`,
        message: `${client?.brandName ?? "Client"} • Priority: ${task.priority} • Status: ${task.status}`,
        dueLabel: task.dueDate,
        actionHref: "/tasks",
        actionLabel: "View Task",
        isCustom: false,
      });
    }
  }

  // 3. Pending Approvals & Changes Requested
  if (preferences.notifications.approvalStallAlerts ?? true) {
    for (const post of posts) {
      if (clientScope !== "all" && post.clientId !== clientScope) continue;
      const client = clientMap.get(post.clientId);
      if (client?.archived) continue;

      if (post.approval?.status === "Changes Requested") {
        const id = `rem_chg_${post.id}`;
        if (!isSuppressed(id)) {
          items.push({
            id,
            kind: "changes-requested",
            urgency: "urgent",
            clientId: post.clientId,
            clientName: client?.brandName,
            title: `Changes Requested: ${post.title}`,
            message: post.approval.feedback
              ? `Feedback: "${post.approval.feedback}"`
              : "Client requested revisions before scheduling.",
            dueLabel: post.scheduledDate,
            actionHref: `/create?edit=${post.id}`,
            actionLabel: "Revise Post",
            isCustom: false,
          });
        }
      } else if (post.approval?.status === "Pending Review") {
        const id = `rem_app_${post.id}`;
        if (!isSuppressed(id)) {
          items.push({
            id,
            kind: "pending-approval",
            urgency: "warning",
            clientId: post.clientId,
            clientName: client?.brandName,
            title: `Awaiting Client Approval: ${post.title}`,
            message: `Reviewer: ${
              post.approval.reviewerName ?? client?.contactName ?? "Client"
            }`,
            dueLabel: post.scheduledDate,
            actionHref: `/clients/${post.clientId}`,
            actionLabel: "Review Status",
            isCustom: false,
          });
        }
      }
    }
  }

  // 4. Queue Failures & Account Attention Alerts
  if (preferences.notifications.queueAlerts) {
    for (const post of posts) {
      if (post.status !== "Failed") continue;
      if (clientScope !== "all" && post.clientId !== clientScope) continue;
      const client = clientMap.get(post.clientId);
      if (client?.archived) continue;

      const id = `rem_fail_${post.id}`;
      if (isSuppressed(id)) continue;

      items.push({
        id,
        kind: "failed-post",
        urgency: "urgent",
        clientId: post.clientId,
        clientName: client?.brandName,
        title: `Publishing Issue: ${post.title}`,
        message:
          post.publishOutcomeNote ||
          "Marked Failed in queue — inspect account or reschedule.",
        dueLabel: post.scheduledDate,
        actionHref: "/queue",
        actionLabel: "Inspect Queue",
        isCustom: false,
      });
    }

    for (const acc of accounts) {
      if (acc.connectionStatus !== "Needs Attention") continue;
      if (clientScope !== "all" && acc.clientId !== clientScope) continue;
      const client = clientMap.get(acc.clientId);
      if (client?.archived) continue;

      const id = `rem_acc_${acc.id}`;
      if (isSuppressed(id)) continue;

      items.push({
        id,
        kind: "account-attention",
        urgency: "warning",
        clientId: acc.clientId,
        clientName: client?.brandName,
        title: `Demo Account Needs Attention: ${acc.accountName}`,
        message: `${acc.handle} (${acc.platform}) is flagged Needs Attention.`,
        dueLabel: "Action needed",
        actionHref: "/accounts",
        actionLabel: "Open Accounts",
        isCustom: false,
      });
    }
  }

  // 5. Custom User Reminders
  for (const cr of customReminders) {
    if (cr.status === "completed" || cr.status === "dismissed") continue;
    if (
      cr.status === "snoozed" &&
      cr.snoozedUntil &&
      new Date(cr.snoozedUntil).getTime() > nowMs
    ) {
      continue;
    }
    if (clientScope !== "all" && cr.clientId && cr.clientId !== clientScope) {
      continue;
    }
    const client = cr.clientId ? clientMap.get(cr.clientId) : undefined;
    const isOverdue = cr.dueDate < todayStr;
    items.push({
      id: cr.id,
      kind: "custom",
      urgency: isOverdue ? "urgent" : "info",
      clientId: cr.clientId,
      clientName: client?.brandName ?? "Workspace",
      title: cr.title,
      message: cr.notes || "Custom Flowdesk reminder",
      dueLabel: `${cr.dueDate} ${cr.dueTime}`,
      actionHref: cr.relatedPostId
        ? `/create?edit=${cr.relatedPostId}`
        : cr.clientId
        ? `/clients/${cr.clientId}`
        : "/reminders",
      actionLabel: cr.relatedPostId ? "Open Post" : "View",
      isCustom: true,
      customReminderId: cr.id,
      snoozedUntil: cr.snoozedUntil,
    });
  }

  const urgencyWeight: Record<SmartReminderUrgency, number> = {
    urgent: 0,
    warning: 1,
    info: 2,
  };

  return items.sort(
    (a, b) => urgencyWeight[a.urgency] - urgencyWeight[b.urgency]
  );
}
