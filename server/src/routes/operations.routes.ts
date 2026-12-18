import { Router } from "express";
import { z } from "zod";
import {
  assertClientAccess,
  getClientQueryFilter,
  requireAuth,
  requireRole,
} from "../middleware/auth.js";
import { AppError, asyncHandler } from "../middleware/error.js";
import { parseWithSchema } from "../middleware/validate.js";
import { ClientModel } from "../models/Client.js";
import { CampaignModel, SocialAccountModel } from "../models/Content.js";
import {
  ContentTemplateModel,
  CustomReminderModel,
  PipelinePresetModel,
  ReminderStateModel,
  TaskModel,
} from "../models/Operations.js";
import {
  ActivityModel,
  NotificationModel,
  UserPreferencesModel,
} from "../models/MediaAndLogs.js";
import { getDefaultPreferencesForUser } from "../seed/seed-database.js";
import { createId } from "../utils/id.js";

const router = Router();
router.use(requireAuth);

// ----- Campaigns -----
const campaignSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{4,64}$/).optional(),
  clientId: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  objective: z.string().default(""),
  description: z.string().default(""),
  startDate: z.string().min(4),
  endDate: z.string().min(4),
  platforms: z.array(z.string()).default(["instagram"]),
  targetAudience: z.string().default(""),
  status: z.enum(["Planning", "Active", "Paused", "Completed"]).default("Planning"),
  contentTarget: z.number().int().min(1).max(200).default(8),
  notes: z.string().default(""),
});

router.get(
  "/campaigns",
  asyncHandler(async (req, res) => {
    const clientId =
      typeof req.query.clientId === "string" && req.query.clientId !== "all"
        ? req.query.clientId
        : undefined;
    const campaigns = await CampaignModel.find(
      getClientQueryFilter(req.auth!.user, clientId)
    )
      .sort({ startDate: 1 })
      .lean();
    res.json({ campaigns });
  })
);

router.post(
  "/campaigns",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(campaignSchema, req.body);
    assertClientAccess(req.auth!.user, data.clientId);
    const now = new Date().toISOString();
    const doc = await CampaignModel.create({
      id: data.id || createId("camp"),
      ...data,
      createdAt: now,
      updatedAt: now,
    });
    res.status(201).json({ campaign: doc.toJSON() });
  })
);

router.patch(
  "/campaigns/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await CampaignModel.findOne({ id: req.params.id });
    if (!existing) throw new AppError(404, "Campaign not found.");
    assertClientAccess(req.auth!.user, existing.clientId);
    const updates = parseWithSchema(campaignSchema.partial(), req.body);
    Object.assign(existing, updates, { updatedAt: new Date().toISOString() });
    await existing.save();
    res.json({ campaign: existing.toJSON() });
  })
);

router.delete(
  "/campaigns/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await CampaignModel.findOne({ id: req.params.id }).lean();
    if (!existing) throw new AppError(404, "Campaign not found.");
    assertClientAccess(req.auth!.user, existing.clientId);
    await CampaignModel.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  })
);

// ----- Tasks (Agency staff only) -----
const taskSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{4,64}$/).optional(),
  clientId: z.string().min(1),
  title: z.string().trim().min(1).max(160),
  description: z.string().default(""),
  dueDate: z.string().min(4),
  priority: z.enum(["Low", "Medium", "High", "Urgent"]).default("Medium"),
  status: z
    .enum(["To Do", "In Progress", "Waiting", "Completed"])
    .default("To Do"),
  category: z.string().default("Content Production"),
  relatedPostId: z.string().optional(),
  relatedCampaignId: z.string().optional(),
  internalNotes: z.string().default(""),
});

router.get(
  "/tasks",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const clientId =
      typeof req.query.clientId === "string" && req.query.clientId !== "all"
        ? req.query.clientId
        : undefined;
    const tasks = await TaskModel.find(
      getClientQueryFilter(req.auth!.user, clientId)
    )
      .sort({ dueDate: 1 })
      .lean();
    res.json({ tasks });
  })
);

router.post(
  "/tasks",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(taskSchema, req.body);
    assertClientAccess(req.auth!.user, data.clientId);
    const now = new Date().toISOString();
    const doc = await TaskModel.create({
      id: data.id || createId("task"),
      ...data,
      createdAt: now,
      updatedAt: now,
    });
    const client = await ClientModel.findOne({ id: data.clientId }).lean();
    await ActivityModel.create({
      id: createId("act"),
      clientId: data.clientId,
      clientName: client?.brandName,
      type: "task_updated",
      title: `Task created: "${data.title}"`,
      description: `${data.priority} priority · due ${data.dueDate}`,
      timestamp: now,
    });
    res.status(201).json({ task: doc.toJSON() });
  })
);

router.patch(
  "/tasks/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await TaskModel.findOne({ id: req.params.id });
    if (!existing) throw new AppError(404, "Task not found.");
    assertClientAccess(req.auth!.user, existing.clientId);
    const updates = parseWithSchema(taskSchema.partial(), req.body);
    Object.assign(existing, updates, { updatedAt: new Date().toISOString() });
    await existing.save();
    res.json({ task: existing.toJSON() });
  })
);

router.delete(
  "/tasks/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await TaskModel.findOne({ id: req.params.id }).lean();
    if (!existing) throw new AppError(404, "Task not found.");
    assertClientAccess(req.auth!.user, existing.clientId);
    await TaskModel.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  })
);

// ----- Social Accounts -----
const accountSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{4,64}$/).optional(),
  clientId: z.string().min(1),
  platform: z.enum([
    "instagram",
    "facebook",
    "youtube",
    "linkedin",
    "tiktok",
    "pinterest",
    "x",
  ]),
  accountName: z.string().trim().min(1).max(100),
  handle: z.string().trim().min(1).max(100),
  connectionStatus: z
    .enum(["Demo Connected", "Needs Attention", "Disconnected"])
    .default("Demo Connected"),
  followersCount: z.number().int().min(0).default(0),
  bio: z.string().default(""),
  category: z.string().default(""),
  integrationNote: z.string().optional(),
});

router.get(
  "/accounts",
  asyncHandler(async (req, res) => {
    const clientId =
      typeof req.query.clientId === "string" && req.query.clientId !== "all"
        ? req.query.clientId
        : undefined;
    const accounts = await SocialAccountModel.find(
      getClientQueryFilter(req.auth!.user, clientId)
    ).lean();
    res.json({ accounts });
  })
);

router.post(
  "/accounts",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(accountSchema, req.body);
    assertClientAccess(req.auth!.user, data.clientId);
    const now = new Date().toISOString();
    const doc = await SocialAccountModel.create({
      id: data.id || createId("acc"),
      ...data,
      isDemo: true,
      lastActivity: "Just added",
      createdAt: now,
      updatedAt: now,
    });
    res.status(201).json({ account: doc.toJSON() });
  })
);

router.patch(
  "/accounts/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await SocialAccountModel.findOne({ id: req.params.id });
    if (!existing) throw new AppError(404, "Social account not found.");
    assertClientAccess(req.auth!.user, existing.clientId);
    const updates = parseWithSchema(accountSchema.partial(), req.body);
    Object.assign(existing, updates, { updatedAt: new Date().toISOString() });
    await existing.save();
    res.json({ account: existing.toJSON() });
  })
);

router.delete(
  "/accounts/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await SocialAccountModel.findOne({ id: req.params.id }).lean();
    if (!existing) throw new AppError(404, "Social account not found.");
    assertClientAccess(req.auth!.user, existing.clientId);
    await SocialAccountModel.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  })
);

// ----- Templates -----
const templateSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{4,64}$/).optional(),
  name: z.string().trim().min(1).max(140),
  category: z.string().min(1),
  description: z.string().default(""),
  scope: z.enum(["workspace", "client"]).default("workspace"),
  clientId: z.string().optional(),
  platforms: z.array(z.string()).default(["instagram"]),
  tags: z.array(z.string()).default([]),
  archived: z.boolean().default(false),
  scriptArchetype: z.string().optional(),
  hook: z.string().optional(),
  problem: z.string().optional(),
  mainContent: z.string().optional(),
  benefits: z.string().optional(),
  proofPoints: z.string().optional(),
  cta: z.string().optional(),
  captionStructure: z.string().optional(),
  hashtagSuggestions: z.array(z.string()).default([]),
  mediaRequirements: z.string().optional(),
  contentPillar: z.string().optional(),
  postingNotes: z.string().optional(),
  calendarEntries: z.array(z.unknown()).optional(),
  checklistTasks: z.array(z.unknown()).optional(),
  campaignBlueprint: z.unknown().optional(),
  workflowStages: z.array(z.string()).optional(),
});

router.get(
  "/templates",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const user = req.auth!.user;
    const filter =
      user.role === "Super Admin"
        ? {}
        : {
            $or: [
              { scope: "workspace" },
              { scope: "client", clientId: { $in: user.assignedClientIds } },
            ],
          };
    const templates = await ContentTemplateModel.find(filter).lean();
    res.json({ templates });
  })
);

router.post(
  "/templates",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(templateSchema, req.body);
    if (data.scope === "client") {
      if (!data.clientId) {
        throw new AppError(400, "Client-scoped template requires clientId.");
      }
      assertClientAccess(req.auth!.user, data.clientId);
    }
    const now = new Date().toISOString();
    const doc = await ContentTemplateModel.create({
      id: data.id || createId("tpl"),
      ...data,
      clientId: data.scope === "client" ? data.clientId : undefined,
      createdAt: now,
      updatedAt: now,
    });
    res.status(201).json({ template: doc.toJSON() });
  })
);

router.patch(
  "/templates/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await ContentTemplateModel.findOne({ id: req.params.id });
    if (!existing) throw new AppError(404, "Template not found.");
    if (existing.scope === "client") {
      assertClientAccess(req.auth!.user, existing.clientId);
    }
    const updates = parseWithSchema(templateSchema.partial(), req.body);
    Object.assign(existing, updates, { updatedAt: new Date().toISOString() });
    await existing.save();
    res.json({ template: existing.toJSON() });
  })
);

router.post(
  "/templates/:id/archive",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await ContentTemplateModel.findOne({ id: req.params.id });
    if (!existing) throw new AppError(404, "Template not found.");
    if (existing.scope === "client") assertClientAccess(req.auth!.user, existing.clientId);
    existing.archived = true;
    existing.updatedAt = new Date().toISOString();
    await existing.save();
    res.json({ template: existing.toJSON() });
  })
);

router.post(
  "/templates/:id/restore",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await ContentTemplateModel.findOne({ id: req.params.id });
    if (!existing) throw new AppError(404, "Template not found.");
    if (existing.scope === "client") assertClientAccess(req.auth!.user, existing.clientId);
    existing.archived = false;
    existing.updatedAt = new Date().toISOString();
    await existing.save();
    res.json({ template: existing.toJSON() });
  })
);

router.delete(
  "/templates/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await ContentTemplateModel.findOne({ id: req.params.id }).lean();
    if (!existing) throw new AppError(404, "Template not found.");
    if (existing.scope === "client") assertClientAccess(req.auth!.user, existing.clientId);
    await ContentTemplateModel.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  })
);

// ----- Custom Reminders & Reminder State -----
const reminderSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{4,64}$/).optional(),
  clientId: z.string().optional(),
  title: z.string().trim().min(1).max(160),
  notes: z.string().default(""),
  dueDate: z.string().min(4),
  dueTime: z.string().default("09:00"),
  relatedPostId: z.string().optional(),
  relatedTaskId: z.string().optional(),
  status: z
    .enum(["active", "snoozed", "completed", "dismissed"])
    .default("active"),
  snoozedUntil: z.string().optional(),
});

router.post(
  "/reminders",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(reminderSchema, req.body);
    if (data.clientId) assertClientAccess(req.auth!.user, data.clientId);
    const now = new Date().toISOString();
    const doc = await CustomReminderModel.create({
      id: data.id || createId("rem"),
      ...data,
      createdAt: now,
      updatedAt: now,
    });
    res.status(201).json({ reminder: doc.toJSON() });
  })
);

router.patch(
  "/reminders/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await CustomReminderModel.findOne({ id: req.params.id });
    if (!existing) throw new AppError(404, "Reminder not found.");
    if (existing.clientId) assertClientAccess(req.auth!.user, existing.clientId);
    const updates = parseWithSchema(reminderSchema.partial(), req.body);
    Object.assign(existing, updates, { updatedAt: new Date().toISOString() });
    await existing.save();
    res.json({ reminder: existing.toJSON() });
  })
);

router.delete(
  "/reminders/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await CustomReminderModel.findOne({ id: req.params.id }).lean();
    if (!existing) throw new AppError(404, "Reminder not found.");
    if (existing.clientId) assertClientAccess(req.auth!.user, existing.clientId);
    await CustomReminderModel.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  })
);

router.put(
  "/reminders/state",
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(
      z.object({
        snoozedUntil: z.record(z.string()).default({}),
        dismissedIds: z.array(z.string()).default([]),
        completedIds: z.array(z.string()).default([]),
      }),
      req.body
    );
    const doc = await ReminderStateModel.findOneAndUpdate(
      { userId: req.auth!.user.id },
      { $set: { userId: req.auth!.user.id, ...data } },
      { upsert: true, new: true }
    );
    res.json({ reminderState: doc.toJSON() });
  })
);

// ----- Notifications -----
router.post(
  "/notifications/read-all",
  asyncHandler(async (_req, res) => {
    await NotificationModel.updateMany({}, { $set: { read: true } });
    res.json({ ok: true });
  })
);

router.patch(
  "/notifications/:id/read",
  asyncHandler(async (req, res) => {
    await NotificationModel.updateOne(
      { id: req.params.id },
      { $set: { read: true } }
    );
    res.json({ ok: true });
  })
);

router.post(
  "/notifications/clear",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (_req, res) => {
    await NotificationModel.deleteMany({});
    res.json({ ok: true });
  })
);

// ----- Pipeline Presets -----
router.post(
  "/pipeline-presets",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(
      z.object({
        id: z.string().regex(/^[a-zA-Z0-9_-]{4,64}$/).optional(),
        name: z.string().trim().min(1).max(80),
        clientId: z.string().min(1),
        platform: z.string().min(1),
        format: z.string().min(1),
        stage: z.string().min(1),
        onlyOverdue: z.boolean().default(false),
      }),
      req.body
    );
    const doc = await PipelinePresetModel.create({
      id: data.id || createId("preset"),
      ...data,
    });
    res.status(201).json({ preset: doc.toJSON() });
  })
);

router.delete(
  "/pipeline-presets/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    await PipelinePresetModel.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  })
);

// ----- Preferences -----
router.get(
  "/preferences",
  asyncHandler(async (req, res) => {
    const user = req.auth!.user;
    const doc = await UserPreferencesModel.findOne({ userId: user.id }).lean();
    res.json({
      preferences:
        doc ?? getDefaultPreferencesForUser(user.name, user.email, user.role),
    });
  })
);

router.put(
  "/preferences",
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(
      z.object({
        profile: z.record(z.unknown()),
        appearance: z.record(z.unknown()),
        posting: z.record(z.unknown()),
        notifications: z.record(z.unknown()),
      }),
      req.body
    );
    const doc = await UserPreferencesModel.findOneAndUpdate(
      { userId: req.auth!.user.id },
      { $set: { userId: req.auth!.user.id, ...data } },
      { upsert: true, new: true }
    );
    res.json({ preferences: doc.toJSON() });
  })
);

export default router;
