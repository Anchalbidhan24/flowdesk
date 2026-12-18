import { Router } from "express";
import { z } from "zod";
import {
  assertClientAccess,
  requireAuth,
  requireRole,
} from "../middleware/auth.js";
import { AppError, asyncHandler } from "../middleware/error.js";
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
import { ContentTemplateModel, TaskModel } from "../models/Operations.js";
import { ActivityModel, MediaAssetModel } from "../models/MediaAndLogs.js";
import { deleteStoredMedia } from "../config/cloudinary.js";
import { sanitizeClientForRole } from "../utils/sanitize.js";
import { createId } from "../utils/id.js";

const router = Router();
router.use(requireAuth);

const clientInputSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{4,64}$/).optional(),
  brandName: z.string().trim().min(2).max(100),
  logoText: z.string().trim().min(1).max(4).optional(),
  brandColor: z.string().trim().min(4).max(20).default("#272727"),
  logoImageUrl: z.string().optional().default(""),
  industry: z.string().trim().min(2).max(80),
  contactName: z.string().trim().min(2).max(80),
  email: z.string().trim().optional().default(""),
  phone: z.string().trim().optional().default(""),
  website: z.string().trim().optional().default(""),
  status: z
    .enum(["Lead", "Onboarding", "Active", "Paused", "Completed"])
    .default("Active"),
  startDate: z.string().min(4),
  contractEndDate: z.string().optional().default(""),
  servicesProvided: z.array(z.string()).default([]),
  monthlyContentTarget: z.number().int().min(1).max(200).default(12),
  internalNotes: z.string().optional().default(""),
  brandDescription: z.string().optional().default(""),
  archived: z.boolean().optional().default(false),
  isDemo: z.boolean().optional().default(false),
});

const brandKitSchema = z.object({
  brandVoice: z.string().default(""),
  preferredLanguage: z.enum(["English", "Hindi", "Hinglish"]).default("English"),
  targetAudience: z.string().default(""),
  industry: z.string().default(""),
  brandColors: z.array(z.string()).default([]),
  typographyPreferences: z.string().default(""),
  productsOrServices: z.string().default(""),
  keySellingPoints: z.string().default(""),
  contentPillars: z.array(z.string()).default([]),
  preferredCta: z.string().default(""),
  restrictedWords: z.array(z.string()).default([]),
  hashtagPreferences: z.array(z.string()).default([]),
  brandGuidelines: z.string().default(""),
});

const noteSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{4,64}$/).optional(),
  clientId: z.string().min(1),
  title: z.string().trim().min(1).max(120),
  content: z.string().min(1),
  category: z.enum(["Internal", "Meeting Summary", "Strategy"]).default("Internal"),
});

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const user = req.auth!.user;
    const filter =
      user.role === "Super Admin" ? {} : { id: { $in: user.assignedClientIds } };
    const clients = await ClientModel.find(filter).sort({ brandName: 1 }).lean();
    res.json({
      clients: clients.map((c) => sanitizeClientForRole(c, user.role)),
    });
  })
);

router.post(
  "/",
  requireRole("Super Admin"),
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(clientInputSchema, req.body);
    const now = new Date().toISOString();
    const id = data.id || createId("client");
    const initials =
      data.logoText ||
      data.brandName
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("") ||
      "CL";

    const clientDoc = await ClientModel.create({
      id,
      ...data,
      logoText: initials,
      createdAt: now,
      updatedAt: now,
    });

    const brandKitDoc = await BrandKitModel.create({
      id: createId("bk"),
      clientId: id,
      brandVoice: "Warm, clear, and authentic",
      preferredLanguage: "English",
      targetAudience: `Core audience for ${data.brandName}`,
      industry: data.industry,
      brandColors: [data.brandColor || "#272727", "#F8F7F4"],
      typographyPreferences: "Inter sans-serif",
      productsOrServices: data.servicesProvided.join(", "),
      keySellingPoints: data.brandDescription,
      contentPillars: ["Education", "Behind the Scenes", "Community"],
      preferredCta: "Learn more via the link in bio.",
      restrictedWords: [],
      hashtagPreferences: [`#${data.brandName.replace(/[^a-zA-Z0-9]/g, "")}`],
      brandGuidelines: "",
      updatedAt: now,
    });

    await ActivityModel.create({
      id: createId("act"),
      clientId: id,
      clientName: data.brandName,
      type: "client_created",
      title: `Created client workspace "${data.brandName}"`,
      description: `${data.industry} · ${data.status}`,
      timestamp: now,
    });

    res.status(201).json({
      client: clientDoc.toJSON(),
      brandKit: brandKitDoc.toJSON(),
    });
  })
);

router.patch(
  "/:id",
  requireRole("Super Admin"),
  asyncHandler(async (req, res) => {
    const updates = parseWithSchema(clientInputSchema.partial(), req.body);
    const now = new Date().toISOString();
    const updated = await ClientModel.findOneAndUpdate(
      { id: req.params.id },
      { $set: { ...updates, updatedAt: now } },
      { new: true }
    );
    if (!updated) throw new AppError(404, "Client workspace not found.");

    res.json({ client: updated.toJSON() });
  })
);

router.post(
  "/:id/archive",
  requireRole("Super Admin"),
  asyncHandler(async (req, res) => {
    const updated = await ClientModel.findOneAndUpdate(
      { id: req.params.id },
      { $set: { archived: true, updatedAt: new Date().toISOString() } },
      { new: true }
    );
    if (!updated) throw new AppError(404, "Client workspace not found.");
    res.json({ client: updated.toJSON() });
  })
);

router.post(
  "/:id/restore",
  requireRole("Super Admin"),
  asyncHandler(async (req, res) => {
    const updated = await ClientModel.findOneAndUpdate(
      { id: req.params.id },
      { $set: { archived: false, updatedAt: new Date().toISOString() } },
      { new: true }
    );
    if (!updated) throw new AppError(404, "Client workspace not found.");
    res.json({ client: updated.toJSON() });
  })
);

router.delete(
  "/:id",
  requireRole("Super Admin"),
  asyncHandler(async (req, res) => {
    const clientId = req.params.id;
    const client = await ClientModel.findOne({ id: clientId }).lean();
    if (!client) throw new AppError(404, "Client workspace not found.");

    const clientMedia = await MediaAssetModel.find({
      ownershipScope: "client",
      clientId,
    }).lean();

    await Promise.all(
      clientMedia.map((m) =>
        deleteStoredMedia({
          storageProvider: m.storageProvider,
          publicId: m.publicId ?? undefined,
          localFilename: m.localFilename ?? undefined,
          mediaType: m.mediaType as "image" | "video",
        })
      )
    );

    await Promise.all([
      ClientModel.deleteOne({ id: clientId }),
      BrandKitModel.deleteMany({ clientId }),
      PostModel.deleteMany({ clientId }),
      CampaignModel.deleteMany({ clientId }),
      TaskModel.deleteMany({ clientId }),
      ClientNoteModel.deleteMany({ clientId }),
      SocialAccountModel.deleteMany({ clientId }),
      ContentTemplateModel.deleteMany({ scope: "client", clientId }),
      MediaAssetModel.deleteMany({ ownershipScope: "client", clientId }),
    ]);

    res.json({ ok: true });
  })
);

router.put(
  "/:clientId/brand-kit",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const clientId = String(req.params.clientId ?? "");
    assertClientAccess(req.auth!.user, clientId);
    const data = parseWithSchema(brandKitSchema, req.body);
    const now = new Date().toISOString();

    const doc = await BrandKitModel.findOneAndUpdate(
      { clientId },
      {
        $set: { ...data, clientId, updatedAt: now },
        $setOnInsert: { id: createId("bk") },
      },
      { upsert: true, new: true }
    );

    res.json({ brandKit: doc.toJSON() });
  })
);

router.post(
  "/notes",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(noteSchema, req.body);
    assertClientAccess(req.auth!.user, data.clientId);
    const now = new Date().toISOString();
    const note = await ClientNoteModel.create({
      id: data.id || createId("note"),
      ...data,
      createdAt: now,
      updatedAt: now,
    });
    res.status(201).json({ note: note.toJSON() });
  })
);

router.patch(
  "/notes/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await ClientNoteModel.findOne({ id: req.params.id });
    if (!existing) throw new AppError(404, "Note not found.");
    assertClientAccess(req.auth!.user, existing.clientId);

    const updates = parseWithSchema(noteSchema.partial(), req.body);
    Object.assign(existing, updates, { updatedAt: new Date().toISOString() });
    await existing.save();
    res.json({ note: existing.toJSON() });
  })
);

router.delete(
  "/notes/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await ClientNoteModel.findOne({ id: req.params.id }).lean();
    if (!existing) throw new AppError(404, "Note not found.");
    assertClientAccess(req.auth!.user, existing.clientId);
    await ClientNoteModel.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  })
);

export default router;
