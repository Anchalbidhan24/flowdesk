import { z } from "zod";

export const platformIdSchema = z.enum([
  "instagram",
  "facebook",
  "youtube",
  "linkedin",
  "tiktok",
  "pinterest",
  "x",
]);

export const postStatusSchema = z.enum([
  "Draft",
  "Scheduled",
  "Published",
  "Failed",
]);

export const workflowStageSchema = z.enum([
  "Ideas",
  "Brief Ready",
  "Writing",
  "Designing",
  "Internal Review",
  "Client Approval",
  "Approved",
  "Scheduled",
  "Published",
  "Changes Requested",
  "Rejected",
  "Failed",
]);

export const contentFormatSchema = z.enum([
  "Reel",
  "Carousel",
  "Story",
  "Image",
  "Video",
  "Text",
]);

export const approvalStatusSchema = z.enum([
  "Not Submitted",
  "Pending Review",
  "Approved",
  "Changes Requested",
  "Rejected",
]);

export const approvalRecordSchema = z.object({
  status: approvalStatusSchema,
  submittedAt: z.string().optional(),
  decisionAt: z.string().optional(),
  reviewerName: z.string().optional(),
  feedback: z.string().optional(),
});

export const connectionStatusSchema = z.enum([
  "Demo Connected",
  "Needs Attention",
  "Disconnected",
]);

export const pastelVariantSchema = z.enum([
  "pastel-dream",
  "rose-petal",
  "mint-breeze",
  "sky-whisper",
]);

export const clientStatusSchema = z.enum([
  "Lead",
  "Onboarding",
  "Active",
  "Paused",
  "Completed",
]);

export const campaignStatusSchema = z.enum([
  "Planning",
  "Active",
  "Paused",
  "Completed",
]);

export const taskPrioritySchema = z.enum(["Low", "Medium", "High", "Urgent"]);
export const taskStatusSchema = z.enum([
  "To Do",
  "In Progress",
  "Waiting",
  "Completed",
]);

export const clientFormSchema = z.object({
  brandName: z
    .string()
    .trim()
    .min(2, "Brand name must be at least 2 characters.")
    .max(80),
  logoText: z.string().trim().min(1).max(4),
  brandColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Select a hex color."),
  logoImageUrl: z.string().trim().optional(),
  industry: z.string().trim().min(2, "Industry is required.").max(60),
  contactName: z.string().trim().min(2, "Contact name is required.").max(60),
  email: z
    .string()
    .trim()
    .email("Enter a valid email.")
    .or(z.literal(""))
    .optional(),
  phone: z.string().trim().max(30).optional(),
  website: z.string().trim().max(120).optional(),
  status: clientStatusSchema,
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid date required."),
  contractEndDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .or(z.literal(""))
    .optional(),
  servicesProvidedInput: z.string().max(300),
  monthlyContentTarget: z.coerce
    .number()
    .int()
    .min(1, "Target must be at least 1 post.")
    .max(300),
  internalNotes: z.string().max(1000),
  brandDescription: z.string().max(500),
});

export type ClientFormValues = z.infer<typeof clientFormSchema>;

export const accountFormSchema = z.object({
  clientId: z.string().min(1, "Select a client."),
  platform: platformIdSchema,
  accountName: z
    .string()
    .trim()
    .min(2, "Account name must be at least 2 characters.")
    .max(60),
  handle: z
    .string()
    .trim()
    .min(2, "Handle must be at least 2 characters.")
    .max(50),
  connectionStatus: connectionStatusSchema,
  followersCount: z.coerce
    .number()
    .int()
    .min(0, "Followers cannot be negative.")
    .max(100000000),
  category: z.string().trim().min(2, "Category is required.").max(40),
  bio: z.string().trim().max(240),
});

export type AccountFormValues = z.infer<typeof accountFormSchema>;

export const postFormSchema = z.object({
  clientId: z.string().min(1, "Please select a client for this post."),
  campaignId: z.string().optional(),
  title: z
    .string()
    .trim()
    .min(2, "Post title is required (at least 2 characters).")
    .max(100),
  caption: z
    .string()
    .trim()
    .min(1, "Please write a caption before saving or scheduling.")
    .max(63206),
  hashtagsInput: z.string().max(600),
  platforms: z
    .array(platformIdSchema)
    .min(1, "Select at least one target platform."),
  scheduledDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date (YYYY-MM-DD)."),
  scheduledTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Select a valid time (HH:MM)."),
  contentPillar: z.string().max(60).optional(),
  contentFormat: contentFormatSchema.optional(),
  workflowStage: workflowStageSchema.optional(),
  priority: taskPrioritySchema.optional(),
  dueDate: z.string().optional(),
  assignee: z.string().max(60).optional(),
  notes: z.string().max(500).optional(),
});

export type PostFormValues = z.infer<typeof postFormSchema>;

export const taskFormSchema = z.object({
  clientId: z.string().min(1, "Select a client."),
  title: z.string().trim().min(2, "Task title is required.").max(120),
  description: z.string().trim().max(600),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Select a due date."),
  priority: taskPrioritySchema,
  status: taskStatusSchema,
  category: z.string().trim().min(2, "Category is required.").max(50),
  relatedCampaignId: z.string().optional(),
  relatedPostId: z.string().optional(),
  internalNotes: z.string().max(500),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;

export const campaignFormSchema = z.object({
  clientId: z.string().min(1, "Select a client."),
  name: z.string().trim().min(2, "Campaign name is required.").max(100),
  objective: z.string().trim().min(2, "Objective is required.").max(140),
  description: z.string().trim().max(600),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  platforms: z.array(platformIdSchema).min(1, "Select at least one platform."),
  targetAudience: z.string().trim().max(240),
  status: campaignStatusSchema,
  contentTarget: z.coerce.number().int().min(1).max(200),
  notes: z.string().max(600),
});

export type CampaignFormValues = z.infer<typeof campaignFormSchema>;

export const profileSettingsSchema = z.object({
  displayName: z.string().trim().min(2).max(50),
  email: z.string().trim().email(),
  role: z.string().trim().min(2).max(50),
  studioName: z.string().trim().min(2).max(60),
  bio: z.string().trim().max(200),
});

export type ProfileSettingsFormValues = z.infer<typeof profileSettingsSchema>;

export const aiPromptSchema = z.object({
  clientId: z.string().optional(),
  mode: z.enum([
    "caption",
    "hashtags",
    "reel-ideas",
    "calendar-ideas",
    "hooks",
    "cta",
    "campaign-concepts",
  ]),
  tone: z.enum(["Professional", "Friendly", "Funny", "Educational", "Emotional"]),
  language: z.enum(["English", "Hindi", "Hinglish"]),
  platform: platformIdSchema,
  prompt: z.string().trim().min(3).max(500),
});

export type AiPromptFormValues = z.infer<typeof aiPromptSchema>;

// Stored entity schemas (including tolerant defaults for legacy v1 records!)
export const clientSchema = z.object({
  id: z.string().min(1),
  brandName: z.string().min(1),
  logoText: z.string().default("CB"),
  brandColor: z.string().default("#A78BFA"),
  logoImageUrl: z.string().optional(),
  industry: z.string().default("General"),
  contactName: z.string().default(""),
  email: z.string().optional(),
  phone: z.string().optional(),
  website: z.string().optional(),
  status: clientStatusSchema.default("Active"),
  startDate: z.string().default("2026-01-01"),
  contractEndDate: z.string().optional(),
  servicesProvided: z.array(z.string()).default([]),
  monthlyContentTarget: z.number().default(12),
  internalNotes: z.string().default(""),
  brandDescription: z.string().default(""),
  archived: z.boolean().default(false),
  isDemo: z.boolean().default(true),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const brandKitSchema = z.object({
  id: z.string().min(1),
  clientId: z.string().min(1),
  brandVoice: z.string().default("Warm, clear, and authentic"),
  preferredLanguage: z.enum(["English", "Hindi", "Hinglish"]).default("English"),
  targetAudience: z.string().default(""),
  industry: z.string().default(""),
  brandColors: z.array(z.string()).default(["#A78BFA", "#FFE8EF", "#DDF5E8"]),
  typographyPreferences: z.string().default("Clean modern sans-serif"),
  productsOrServices: z.string().default(""),
  keySellingPoints: z.string().default(""),
  contentPillars: z.array(z.string()).default([]),
  preferredCta: z.string().default(""),
  restrictedWords: z.array(z.string()).default([]),
  hashtagPreferences: z.array(z.string()).default([]),
  brandGuidelines: z.string().default(""),
  updatedAt: z.string(),
});

export const campaignSchema = z.object({
  id: z.string().min(1),
  clientId: z.string().min(1),
  name: z.string().min(1),
  objective: z.string().default(""),
  description: z.string().default(""),
  startDate: z.string(),
  endDate: z.string(),
  platforms: z.array(platformIdSchema).default(["instagram"]),
  targetAudience: z.string().default(""),
  status: campaignStatusSchema.default("Planning"),
  contentTarget: z.number().default(8),
  notes: z.string().default(""),
  isDemo: z.boolean().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const taskSchema = z.object({
  id: z.string().min(1),
  clientId: z.string().min(1),
  title: z.string().min(1),
  description: z.string().default(""),
  dueDate: z.string(),
  priority: taskPrioritySchema.default("Medium"),
  status: taskStatusSchema.default("To Do"),
  category: z.string().default("Content"),
  relatedPostId: z.string().optional(),
  relatedCampaignId: z.string().optional(),
  internalNotes: z.string().default(""),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const clientNoteSchema = z.object({
  id: z.string().min(1),
  clientId: z.string().min(1),
  title: z.string().min(1),
  content: z.string(),
  category: z.enum(["Internal", "Meeting Summary", "Strategy"]).default("Internal"),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const socialAccountSchema = z.object({
  id: z.string().min(1),
  clientId: z.string().optional().default("client_legacy_unassigned"),
  platform: platformIdSchema,
  accountName: z.string().min(1),
  handle: z.string().min(1),
  connectionStatus: connectionStatusSchema,
  isDemo: z.boolean(),
  lastActivity: z.string(),
  followersCount: z.number().nonnegative(),
  bio: z.string(),
  category: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  integrationNote: z.string().optional(),
  legacyUnassigned: z.boolean().optional(),
});

export const postSchema = z.object({
  id: z.string().min(1),
  clientId: z.string().optional().default("client_legacy_unassigned"),
  campaignId: z.string().optional(),
  title: z.string().min(1),
  caption: z.string(),
  hashtags: z.array(z.string()),
  platforms: z.array(platformIdSchema).min(1),
  mediaIds: z.array(z.string()),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  scheduledTime: z.string().regex(/^\d{2}:\d{2}$/),
  contentPillar: z.string().optional(),
  contentFormat: contentFormatSchema.optional(),
  workflowStage: workflowStageSchema.optional(),
  priority: taskPrioritySchema.optional(),
  dueDate: z.string().optional(),
  assignee: z.string().optional(),
  status: postStatusSchema,
  approval: approvalRecordSchema
    .optional()
    .default({ status: "Not Submitted" }),
  createdAt: z.string(),
  updatedAt: z.string(),
  notes: z.string().optional(),
  publishOutcomeNote: z.string().optional(),
  legacyUnassigned: z.boolean().optional(),
});

export const userPreferencesSchema = z.object({
  profile: profileSettingsSchema,
  appearance: z.object({
    pastelVariant: pastelVariantSchema,
    sidebarCollapsed: z.boolean(),
    compactCards: z.boolean(),
    showDemoBadges: z.boolean(),
  }),
  posting: z.object({
    defaultPlatforms: z.array(platformIdSchema),
    defaultScheduleTime: z.string().regex(/^\d{2}:\d{2}$/),
    defaultHashtags: z.array(z.string()),
    autoAppendHashtags: z.boolean(),
  }),
  notifications: z.object({
    scheduleReminders: z.boolean(),
    queueAlerts: z.boolean(),
    weeklySummary: z.boolean(),
    reminderLeadHours: z.number().optional(),
    overdueTaskAlerts: z.boolean().optional(),
    approvalStallAlerts: z.boolean().optional(),
  }),
});

export const templateCategorySchema = z.enum([
  "Social Media Post",
  "Caption",
  "Reel Script",
  "Carousel Outline",
  "Campaign Plan",
  "Monthly Content Calendar",
  "Task Checklist",
  "Content Workflow",
  "Client Onboarding",
]);

export const contentTemplateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: templateCategorySchema,
  description: z.string().default(""),
  scope: z.enum(["workspace", "client"]),
  clientId: z.string().optional(),
  platforms: z.array(platformIdSchema).default([]),
  tags: z.array(z.string()).default([]),
  archived: z.boolean().default(false),
  isDemo: z.boolean().optional(),
  scriptArchetype: z.string().optional(),
  hook: z.string().optional(),
  problem: z.string().optional(),
  mainContent: z.string().optional(),
  benefits: z.string().optional(),
  proofPoints: z.string().optional(),
  cta: z.string().optional(),
  captionStructure: z.string().optional(),
  hashtagSuggestions: z.array(z.string()).optional(),
  mediaRequirements: z.string().optional(),
  contentPillar: z.string().optional(),
  postingNotes: z.string().optional(),
  calendarEntries: z
    .array(
      z.object({
        dayOffset: z.number(),
        title: z.string(),
        platform: platformIdSchema,
        format: contentFormatSchema,
        pillar: z.string(),
        hook: z.string(),
        cta: z.string(),
      })
    )
    .optional(),
  checklistTasks: z
    .array(
      z.object({
        title: z.string(),
        dayOffset: z.number(),
        priority: taskPrioritySchema,
        category: z.string(),
        description: z.string(),
      })
    )
    .optional(),
  campaignBlueprint: z
    .object({
      objective: z.string(),
      durationDays: z.number(),
      contentTarget: z.number(),
      targetAudience: z.string(),
      notes: z.string(),
    })
    .optional(),
  workflowStages: z.array(workflowStageSchema).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const customReminderSchema = z.object({
  id: z.string().min(1),
  clientId: z.string().optional(),
  title: z.string().min(1),
  notes: z.string().default(""),
  dueDate: z.string(),
  dueTime: z.string(),
  relatedPostId: z.string().optional(),
  relatedTaskId: z.string().optional(),
  status: z.enum(["active", "snoozed", "completed", "dismissed"]).default("active"),
  snoozedUntil: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const pipelinePresetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  clientId: z.string(),
  platform: z.union([platformIdSchema, z.literal("all")]),
  format: z.union([contentFormatSchema, z.literal("all")]),
  stage: z.union([workflowStageSchema, z.literal("all")]),
  onlyOverdue: z.boolean(),
});

export const reminderStateMapSchema = z.object({
  snoozedUntil: z.record(z.string()).default({}),
  dismissedIds: z.array(z.string()).default([]),
  completedIds: z.array(z.string()).default([]),
});

export const studioNotificationSchema = z.object({
  id: z.string().min(1),
  clientId: z.string().optional(),
  title: z.string(),
  message: z.string(),
  timestamp: z.string(),
  read: z.boolean(),
  category: z.enum(["schedule", "system", "media", "ai", "approval", "task"]),
  actionHref: z.string().optional(),
});

export const activityEntrySchema = z.object({
  id: z.string().min(1),
  clientId: z.string().optional(),
  clientName: z.string().optional(),
  type: z.enum([
    "post_created",
    "post_scheduled",
    "post_published_demo",
    "post_updated",
    "post_deleted",
    "account_added",
    "media_uploaded",
    "ai_generated",
    "client_created",
    "client_updated",
    "approval_updated",
    "task_updated",
    "campaign_updated",
  ]),
  title: z.string(),
  description: z.string(),
  timestamp: z.string(),
  platform: platformIdSchema.optional(),
});

export const aiGenerationRecordSchema = z.object({
  id: z.string().min(1),
  clientId: z.string().optional(),
  mode: z.enum([
    "caption",
    "hashtags",
    "reel-ideas",
    "calendar-ideas",
    "hooks",
    "cta",
    "campaign-concepts",
  ]),
  tone: z.enum(["Professional", "Friendly", "Funny", "Educational", "Emotional"]),
  language: z.enum(["English", "Hindi", "Hinglish"]),
  platform: platformIdSchema,
  prompt: z.string(),
  outputs: z.array(z.string()),
  createdAt: z.string(),
  isDemo: z.boolean().default(true),
});

export const studioExportBundleSchema = z.object({
  schemaVersion: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  exportedAt: z.string(),
  appName: z.enum(["Flowdesk", "Cloudberry", "SocialPilot Studio"]),
  clients: z.array(clientSchema).optional(),
  brandKits: z.array(brandKitSchema).optional(),
  campaigns: z.array(campaignSchema).optional(),
  tasks: z.array(taskSchema).optional(),
  clientNotes: z.array(clientNoteSchema).optional(),
  templates: z.array(contentTemplateSchema).optional(),
  customReminders: z.array(customReminderSchema).optional(),
  accounts: z.array(socialAccountSchema),
  posts: z.array(postSchema),
  preferences: userPreferencesSchema,
  notifications: z.array(studioNotificationSchema).default([]),
  activities: z.array(activityEntrySchema).default([]),
  aiHistory: z.array(aiGenerationRecordSchema).default([]),
});
