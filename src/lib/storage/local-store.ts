import { z } from "zod";
import {
  activityEntrySchema,
  aiGenerationRecordSchema,
  brandKitSchema,
  campaignSchema,
  clientNoteSchema,
  clientSchema,
  contentTemplateSchema,
  customReminderSchema,
  pipelinePresetSchema,
  postSchema,
  reminderStateMapSchema,
  socialAccountSchema,
  studioNotificationSchema,
  taskSchema,
  userPreferencesSchema,
} from "@/lib/schemas";
import {
  createInitialAccounts,
  createInitialActivities,
  createInitialAiHistory,
  createInitialBrandKits,
  createInitialCampaigns,
  createInitialClientNotes,
  createInitialClients,
  createInitialCustomReminders,
  createInitialNotifications,
  createInitialPipelinePresets,
  createInitialPosts,
  createInitialPreferences,
  createInitialTasks,
  createInitialTemplates,
} from "@/lib/seed-data";
import { LEGACY_CLIENT_ID } from "@/lib/data-access";
import {
  deriveContentFormat,
  deriveWorkflowStage,
} from "@/lib/pipeline-workflow";
import type {
  ActivityEntry,
  AiGenerationRecord,
  BrandKit,
  Campaign,
  Client,
  ClientNote,
  ContentTemplate,
  CustomReminder,
  PipelineFilterPreset,
  Post,
  ReminderStateMap,
  SocialAccount,
  StudioNotification,
  Task,
  UserPreferences,
} from "@/types/socialpilot";

const STORAGE_KEYS = {
  initialized: "socialpilot_studio_initialized_v1",
  multiClientMigrated: "cloudberry_multiclient_v2",
  pipelineUpgradeMigrated: "cloudberry_pipeline_v3",
  clients: "cloudberry_clients_v1",
  brandKits: "cloudberry_brand_kits_v1",
  campaigns: "cloudberry_campaigns_v1",
  tasks: "cloudberry_tasks_v1",
  clientNotes: "cloudberry_client_notes_v1",
  templates: "cloudberry_templates_v1",
  customReminders: "cloudberry_custom_reminders_v1",
  pipelinePresets: "cloudberry_pipeline_presets_v1",
  reminderState: "cloudberry_reminder_state_v1",
  accounts: "socialpilot_studio_accounts_v1",
  posts: "socialpilot_studio_posts_v1",
  preferences: "socialpilot_studio_preferences_v1",
  notifications: "socialpilot_studio_notifications_v1",
  activities: "socialpilot_studio_activities_v1",
  aiHistory: "socialpilot_studio_ai_history_v1",
} as const;

export interface LoadedStudioState {
  clients: Client[];
  brandKits: BrandKit[];
  campaigns: Campaign[];
  tasks: Task[];
  clientNotes: ClientNote[];
  templates: ContentTemplate[];
  customReminders: CustomReminder[];
  pipelinePresets: PipelineFilterPreset[];
  reminderState: ReminderStateMap;
  accounts: SocialAccount[];
  posts: Post[];
  preferences: UserPreferences;
  notifications: StudioNotification[];
  activities: ActivityEntry[];
  aiHistory: AiGenerationRecord[];
  recoveredCorruptKeys: string[];
  migratedLegacyCount: number;
}

function safeReadAndParse<T>(
  key: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  fallback: () => T,
  recoveredKeys: string[]
): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback();
    const json = JSON.parse(raw);
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      recoveredKeys.push(key);
      return fallback();
    }
    return parsed.data;
  } catch {
    recoveredKeys.push(key);
    return fallback();
  }
}

export function safeWriteLocalStorage(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`Unable to persist ${key} to localStorage:`, err);
  }
}

function buildFreshState(): LoadedStudioState {
  return {
    clients: createInitialClients(),
    brandKits: createInitialBrandKits(),
    campaigns: createInitialCampaigns(),
    tasks: createInitialTasks(),
    clientNotes: createInitialClientNotes(),
    templates: createInitialTemplates(),
    customReminders: createInitialCustomReminders(),
    pipelinePresets: createInitialPipelinePresets(),
    reminderState: { snoozedUntil: {}, dismissedIds: [], completedIds: [] },
    accounts: createInitialAccounts(),
    posts: createInitialPosts(),
    preferences: createInitialPreferences(),
    notifications: createInitialNotifications(),
    activities: createInitialActivities(),
    aiHistory: createInitialAiHistory(),
    recoveredCorruptKeys: [],
    migratedLegacyCount: 0,
  };
}

export function loadStudioState(): LoadedStudioState {
  const recoveredCorruptKeys: string[] = [];

  if (typeof window === "undefined") {
    return buildFreshState();
  }

  const isInitialized = window.localStorage.getItem(STORAGE_KEYS.initialized);
  if (!isInitialized) {
    const fresh = buildFreshState();
    saveAllStudioState(fresh);
    return fresh;
  }

  const isMultiClientInitialized = window.localStorage.getItem(
    STORAGE_KEYS.multiClientMigrated
  );
  const isPipelineUpgraded = window.localStorage.getItem(
    STORAGE_KEYS.pipelineUpgradeMigrated
  );

  let clients = safeReadAndParse(
    STORAGE_KEYS.clients,
    z.array(clientSchema),
    createInitialClients,
    recoveredCorruptKeys
  );
  const brandKits = safeReadAndParse(
    STORAGE_KEYS.brandKits,
    z.array(brandKitSchema),
    createInitialBrandKits,
    recoveredCorruptKeys
  );
  const campaigns = safeReadAndParse(
    STORAGE_KEYS.campaigns,
    z.array(campaignSchema),
    createInitialCampaigns,
    recoveredCorruptKeys
  );
  const tasks = safeReadAndParse(
    STORAGE_KEYS.tasks,
    z.array(taskSchema),
    createInitialTasks,
    recoveredCorruptKeys
  );
  const clientNotes = safeReadAndParse(
    STORAGE_KEYS.clientNotes,
    z.array(clientNoteSchema),
    createInitialClientNotes,
    recoveredCorruptKeys
  );
  const templates = safeReadAndParse(
    STORAGE_KEYS.templates,
    z.array(contentTemplateSchema),
    createInitialTemplates,
    recoveredCorruptKeys
  );
  const customReminders = safeReadAndParse(
    STORAGE_KEYS.customReminders,
    z.array(customReminderSchema),
    createInitialCustomReminders,
    recoveredCorruptKeys
  );
  const pipelinePresets = safeReadAndParse(
    STORAGE_KEYS.pipelinePresets,
    z.array(pipelinePresetSchema),
    createInitialPipelinePresets,
    recoveredCorruptKeys
  );
  const reminderState = safeReadAndParse(
    STORAGE_KEYS.reminderState,
    reminderStateMapSchema,
    () => ({ snoozedUntil: {}, dismissedIds: [], completedIds: [] }),
    recoveredCorruptKeys
  );

  let accounts = safeReadAndParse(
    STORAGE_KEYS.accounts,
    z.array(socialAccountSchema),
    createInitialAccounts,
    recoveredCorruptKeys
  );
  let posts = safeReadAndParse(
    STORAGE_KEYS.posts,
    z.array(postSchema),
    createInitialPosts,
    recoveredCorruptKeys
  );

  const rawPreferences = safeReadAndParse(
    STORAGE_KEYS.preferences,
    userPreferencesSchema,
    createInitialPreferences,
    recoveredCorruptKeys
  );

  const preferences: UserPreferences =
    rawPreferences.profile.studioName === "SocialPilot Studio" ||
    rawPreferences.profile.studioName === "Cloudberry"
      ? {
          ...rawPreferences,
          profile: {
            ...rawPreferences.profile,
            studioName: "Flowdesk",
          },
        }
      : rawPreferences;

  const notifications = safeReadAndParse(
    STORAGE_KEYS.notifications,
    z.array(studioNotificationSchema),
    createInitialNotifications,
    recoveredCorruptKeys
  );
  const activities = safeReadAndParse(
    STORAGE_KEYS.activities,
    z.array(activityEntrySchema),
    createInitialActivities,
    recoveredCorruptKeys
  );
  const aiHistory = safeReadAndParse(
    STORAGE_KEYS.aiHistory,
    z.array(aiGenerationRecordSchema),
    createInitialAiHistory,
    recoveredCorruptKeys
  );

  let migratedLegacyCount = 0;

  if (!isMultiClientInitialized) {
    const validClientIds = new Set(clients.map((c) => c.id));

    accounts = accounts.map((acc) => {
      if (!acc.clientId || !validClientIds.has(acc.clientId)) {
        migratedLegacyCount += 1;
        return {
          ...acc,
          clientId: LEGACY_CLIENT_ID,
          legacyUnassigned: true,
        };
      }
      return acc;
    });

    posts = posts.map((post) => {
      if (!post.clientId || !validClientIds.has(post.clientId)) {
        migratedLegacyCount += 1;
        return {
          ...post,
          clientId: LEGACY_CLIENT_ID,
          legacyUnassigned: true,
          approval: post.approval ?? { status: "Not Submitted" },
        };
      }
      return {
        ...post,
        approval: post.approval ?? { status: "Not Submitted" },
      };
    });

    if (
      migratedLegacyCount > 0 &&
      !clients.some((c) => c.id === LEGACY_CLIENT_ID)
    ) {
      const now = new Date().toISOString();
      clients = [
        {
          id: LEGACY_CLIENT_ID,
          brandName: "Unassigned Legacy Records",
          logoText: "LG",
          brandColor: "#A78BFA",
          industry: "Migration Review",
          contactName: preferences.profile.displayName,
          status: "Onboarding",
          startDate: now.slice(0, 10),
          servicesProvided: ["Legacy Data Migration"],
          monthlyContentTarget: 10,
          internalNotes:
            "Preserved records created before multi-client workspaces. Review and reassign them to any client.",
          brandDescription:
            "Safe holding workspace for legacy posts and accounts pending client assignment.",
          archived: false,
          isDemo: false,
          createdAt: now,
          updatedAt: now,
        },
        ...clients,
      ];
    }

    const existingAccountIds = new Set(accounts.map((a) => a.id));
    for (const seedAcc of createInitialAccounts()) {
      if (!existingAccountIds.has(seedAcc.id)) {
        accounts.push(seedAcc);
      }
    }
    const existingPostIds = new Set(posts.map((p) => p.id));
    for (const seedPost of createInitialPosts()) {
      if (!existingPostIds.has(seedPost.id)) {
        posts.push(seedPost);
      }
    }
  }

  // Non-destructive pipeline backfill for existing posts without workflowStage/contentFormat/priority
  posts = posts.map((post) => ({
    ...post,
    workflowStage: post.workflowStage ?? deriveWorkflowStage(post),
    contentFormat: post.contentFormat ?? deriveContentFormat(post),
    priority: post.priority ?? "Medium",
    dueDate: post.dueDate ?? post.scheduledDate,
  }));

  const result: LoadedStudioState = {
    clients,
    brandKits,
    campaigns,
    tasks,
    clientNotes,
    templates,
    customReminders,
    pipelinePresets,
    reminderState,
    accounts,
    posts,
    preferences,
    notifications,
    activities,
    aiHistory,
    recoveredCorruptKeys,
    migratedLegacyCount,
  };

  if (!isMultiClientInitialized || !isPipelineUpgraded) {
    saveAllStudioState(result);
  }

  return result;
}

export function saveAllStudioState(
  state: Omit<LoadedStudioState, "recoveredCorruptKeys" | "migratedLegacyCount">
): void {
  safeWriteLocalStorage(STORAGE_KEYS.initialized, true);
  safeWriteLocalStorage(STORAGE_KEYS.multiClientMigrated, true);
  safeWriteLocalStorage(STORAGE_KEYS.pipelineUpgradeMigrated, true);
  safeWriteLocalStorage(STORAGE_KEYS.clients, state.clients);
  safeWriteLocalStorage(STORAGE_KEYS.brandKits, state.brandKits);
  safeWriteLocalStorage(STORAGE_KEYS.campaigns, state.campaigns);
  safeWriteLocalStorage(STORAGE_KEYS.tasks, state.tasks);
  safeWriteLocalStorage(STORAGE_KEYS.clientNotes, state.clientNotes);
  safeWriteLocalStorage(STORAGE_KEYS.templates, state.templates);
  safeWriteLocalStorage(STORAGE_KEYS.customReminders, state.customReminders);
  safeWriteLocalStorage(STORAGE_KEYS.pipelinePresets, state.pipelinePresets);
  safeWriteLocalStorage(STORAGE_KEYS.reminderState, state.reminderState);
  safeWriteLocalStorage(STORAGE_KEYS.accounts, state.accounts);
  safeWriteLocalStorage(STORAGE_KEYS.posts, state.posts);
  safeWriteLocalStorage(STORAGE_KEYS.preferences, state.preferences);
  safeWriteLocalStorage(STORAGE_KEYS.notifications, state.notifications);
  safeWriteLocalStorage(STORAGE_KEYS.activities, state.activities);
  safeWriteLocalStorage(STORAGE_KEYS.aiHistory, state.aiHistory);
}

export function resetStudioLocalState(): LoadedStudioState {
  const fresh = buildFreshState();
  saveAllStudioState(fresh);
  return fresh;
}

export { STORAGE_KEYS };
