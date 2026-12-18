import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/error.js";
import { parseWithSchema } from "../middleware/validate.js";
import {
  BrandKitModel,
  ClientModel,
  ClientNoteModel,
} from "../models/Client.js";
import {
  CampaignModel,
  PostModel,
  SocialAccountModel,
} from "../models/Content.js";
import {
  ContentTemplateModel,
  CustomReminderModel,
  PipelinePresetModel,
  ReminderStateModel,
  TaskModel,
} from "../models/Operations.js";
import {
  ActivityModel,
  AiGenerationModel,
  MediaAssetModel,
  NotificationModel,
  UserPreferencesModel,
} from "../models/MediaAndLogs.js";
import {
  ensureDemoWorkspaceSeeded,
  getDefaultPreferencesForUser,
  resetDemoWorkspaceData,
} from "../seed/seed-database.js";
import {
  sanitizeClientForRole,
  sanitizePostForRole,
} from "../utils/sanitize.js";

const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    await ensureDemoWorkspaceSeeded();
    const user = req.auth!.user;
    const isSuperAdmin = user.role === "Super Admin";
    const isClient = user.role === "Client";

    const clientIdScope = isSuperAdmin
      ? {}
      : { id: { $in: user.assignedClientIds } };
    const ownedScope = isSuperAdmin
      ? {}
      : { clientId: { $in: user.assignedClientIds } };

    const [
      clients,
      brandKits,
      campaigns,
      posts,
      accounts,
      tasks,
      clientNotes,
      templates,
      customReminders,
      pipelinePresets,
      reminderStateDoc,
      notifications,
      activities,
      aiHistory,
      prefsDoc,
      mediaAssets,
    ] = await Promise.all([
      ClientModel.find(clientIdScope).sort({ brandName: 1 }).lean(),
      BrandKitModel.find(ownedScope).lean(),
      CampaignModel.find(ownedScope).sort({ startDate: 1 }).lean(),
      PostModel.find(ownedScope).sort({ scheduledDate: 1 }).lean(),
      SocialAccountModel.find(ownedScope).lean(),
      isClient ? Promise.resolve([]) : TaskModel.find(ownedScope).sort({ dueDate: 1 }).lean(),
      isClient ? Promise.resolve([]) : ClientNoteModel.find(ownedScope).sort({ updatedAt: -1 }).lean(),
      isClient
        ? Promise.resolve([])
        : ContentTemplateModel.find(
            isSuperAdmin
              ? {}
              : {
                  $or: [
                    { scope: "workspace" },
                    { scope: "client", clientId: { $in: user.assignedClientIds } },
                  ],
                }
          ).lean(),
      isClient ? Promise.resolve([]) : CustomReminderModel.find(
        isSuperAdmin
          ? {}
          : {
              $or: [
                { clientId: { $exists: false } },
                { clientId: null },
                { clientId: { $in: user.assignedClientIds } },
              ],
            }
      ).lean(),
      isClient ? Promise.resolve([]) : PipelinePresetModel.find({}).lean(),
      ReminderStateModel.findOne({ userId: user.id }).lean(),
      NotificationModel.find(
        isSuperAdmin
          ? {}
          : {
              $or: [
                ...(isClient ? [] : [{ clientId: { $exists: false } }, { clientId: null }]),
                { clientId: { $in: user.assignedClientIds } },
              ],
            }
      )
        .sort({ timestamp: -1 })
        .limit(80)
        .lean(),
      ActivityModel.find(
        isSuperAdmin
          ? {}
          : { clientId: { $in: user.assignedClientIds } }
      )
        .sort({ timestamp: -1 })
        .limit(80)
        .lean(),
      isClient
        ? Promise.resolve([])
        : AiGenerationModel.find(
            isSuperAdmin
              ? {}
              : {
                  $or: [
                    { clientId: { $exists: false } },
                    { clientId: null },
                    { clientId: { $in: user.assignedClientIds } },
                  ],
                }
          )
            .sort({ createdAt: -1 })
            .limit(40)
            .lean(),
      UserPreferencesModel.findOne({ userId: user.id }).lean(),
      MediaAssetModel.find(
        isSuperAdmin
          ? {}
          : {
              $or: [
                ...(isClient ? [] : [{ ownershipScope: "workspace" }]),
                { ownershipScope: "client", clientId: { $in: user.assignedClientIds } },
              ],
            }
      )
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const preferences = prefsDoc
      ? {
          profile: prefsDoc.profile,
          appearance: prefsDoc.appearance,
          posting: prefsDoc.posting,
          notifications: prefsDoc.notifications,
        }
      : getDefaultPreferencesForUser(user.name, user.email, user.role);

    res.json({
      clients: clients.map((c) => sanitizeClientForRole(c, user.role)),
      brandKits,
      campaigns,
      posts: posts.map((p) => sanitizePostForRole(p, user.role)),
      accounts,
      tasks,
      clientNotes,
      templates,
      customReminders,
      pipelinePresets,
      reminderState: reminderStateDoc
        ? {
            snoozedUntil: reminderStateDoc.snoozedUntil ?? {},
            dismissedIds: reminderStateDoc.dismissedIds ?? [],
            completedIds: reminderStateDoc.completedIds ?? [],
          }
        : { snoozedUntil: {}, dismissedIds: [], completedIds: [] },
      notifications,
      activities,
      aiHistory,
      preferences,
      mediaAssets,
    });
  })
);

const importBundleSchema = z.object({
  clients: z.array(z.record(z.unknown())).optional(),
  brandKits: z.array(z.record(z.unknown())).optional(),
  campaigns: z.array(z.record(z.unknown())).optional(),
  posts: z.array(z.record(z.unknown())).optional(),
  tasks: z.array(z.record(z.unknown())).optional(),
  clientNotes: z.array(z.record(z.unknown())).optional(),
  accounts: z.array(z.record(z.unknown())).optional(),
  templates: z.array(z.record(z.unknown())).optional(),
  customReminders: z.array(z.record(z.unknown())).optional(),
  preferences: z.record(z.unknown()).optional(),
});

router.post(
  "/import",
  requireRole("Super Admin"),
  asyncHandler(async (req, res) => {
    const bundle = parseWithSchema(importBundleSchema, req.body);

    const upsertById = async (
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      Model: { bulkWrite: (ops: any[]) => Promise<unknown> },
      items?: Record<string, unknown>[]
    ) => {
      if (!items || items.length === 0) return 0;
      const ops = items
        .filter((item) => typeof item.id === "string" && item.id.trim().length > 0)
        .map((item) => ({
          updateOne: {
            filter: { id: item.id },
            update: { $set: item },
            upsert: true,
          },
        }));
      if (ops.length === 0) return 0;
      await Model.bulkWrite(ops);
      return ops.length;
    };

    const counts = {
      clients: await upsertById(ClientModel, bundle.clients),
      brandKits: await upsertById(BrandKitModel, bundle.brandKits),
      campaigns: await upsertById(CampaignModel, bundle.campaigns),
      posts: await upsertById(PostModel, bundle.posts),
      tasks: await upsertById(TaskModel, bundle.tasks),
      clientNotes: await upsertById(ClientNoteModel, bundle.clientNotes),
      accounts: await upsertById(SocialAccountModel, bundle.accounts),
      templates: await upsertById(ContentTemplateModel, bundle.templates),
      customReminders: await upsertById(
        CustomReminderModel,
        bundle.customReminders
      ),
    };

    if (bundle.preferences) {
      await UserPreferencesModel.updateOne(
        { userId: req.auth!.user.id },
        { $set: { userId: req.auth!.user.id, ...bundle.preferences } },
        { upsert: true }
      );
    }

    res.json({ ok: true, imported: counts });
  })
);

router.post(
  "/reset-demo",
  requireRole("Super Admin"),
  asyncHandler(async (req, res) => {
    await resetDemoWorkspaceData(req.auth!.user.id);
    res.json({ ok: true });
  })
);

export default router;
