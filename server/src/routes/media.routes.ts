import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import {
  deleteStoredMedia,
  uploadMediaAsset,
} from "../config/cloudinary.js";
import { env } from "../config/env.js";
import {
  assertClientAccess,
  requireAuth,
  requireRole,
} from "../middleware/auth.js";
import { AppError, asyncHandler } from "../middleware/error.js";
import { parseWithSchema } from "../middleware/validate.js";
import { ClientModel } from "../models/Client.js";
import { ActivityModel, MediaAssetModel } from "../models/MediaAndLogs.js";
import { createId } from "../utils/id.js";

const router = Router();
router.use(requireAuth);

const SUPPORTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

const SUPPORTED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB
  fileFilter(_req, file, cb) {
    if (
      SUPPORTED_IMAGE_TYPES.has(file.mimetype) ||
      SUPPORTED_VIDEO_TYPES.has(file.mimetype)
    ) {
      cb(null, true);
    } else {
      cb(
        new AppError(
          400,
          `Unsupported media file type "${file.mimetype}". Allowed: JPG, PNG, WebP, GIF, SVG, MP4, WebM, MOV.`
        )
      );
    }
  },
});

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const user = req.auth!.user;
    const isSuperAdmin = user.role === "Super Admin";
    const isClient = user.role === "Client";
    const filter = isSuperAdmin
      ? {}
      : {
          $or: [
            ...(isClient ? [] : [{ ownershipScope: "workspace" }]),
            { ownershipScope: "client", clientId: { $in: user.assignedClientIds } },
          ],
        };

    const mediaAssets = await MediaAssetModel.find(filter)
      .sort({ createdAt: -1 })
      .lean();
    res.json({ mediaAssets });
  })
);

router.post(
  "/upload",
  requireRole("Super Admin", "Team Member"),
  upload.array("files", 10),
  asyncHandler(async (req, res) => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (files.length === 0) {
      throw new AppError(400, "No media files were provided.");
    }

    const body = parseWithSchema(
      z.object({
        ownershipScope: z.enum(["workspace", "client"]).default("client"),
        clientId: z.string().optional(),
        campaignId: z.string().optional(),
        description: z.string().optional().default(""),
        tags: z.union([z.array(z.string()), z.string()]).optional(),
      }),
      req.body
    );

    if (body.ownershipScope === "client") {
      if (!body.clientId) {
        throw new AppError(400, "Client media upload requires clientId.");
      }
      assertClientAccess(req.auth!.user, body.clientId);
    }

    const parsedTags = Array.isArray(body.tags)
      ? body.tags
      : typeof body.tags === "string" && body.tags.trim()
      ? body.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    const created: Record<string, unknown>[] = [];
    const now = new Date().toISOString();

    for (const file of files) {
      const mediaType: "image" | "video" = SUPPORTED_VIDEO_TYPES.has(
        file.mimetype
      )
        ? "video"
        : "image";
      const stored = await uploadMediaAsset({
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
        mediaType,
        folderSegment:
          body.ownershipScope === "client" && body.clientId
            ? body.clientId
            : "workspace",
      });

      const doc = await MediaAssetModel.create({
        id: createId("media"),
        name: file.originalname,
        mimeType: file.mimetype,
        mediaType,
        sizeBytes: file.size,
        isSamplePlaceholder: false,
        ownershipScope: body.ownershipScope,
        clientId: body.ownershipScope === "client" ? body.clientId : undefined,
        campaignId: body.campaignId || undefined,
        tags: parsedTags,
        description: body.description || "",
        storageProvider: stored.storageProvider,
        url: stored.url,
        publicId: stored.publicId,
        localFilename: stored.localFilename,
        createdAt: now,
      });

      created.push(doc.toJSON());
    }

    const client = body.clientId
      ? await ClientModel.findOne({ id: body.clientId }).lean()
      : null;

    await ActivityModel.create({
      id: createId("act"),
      clientId: body.clientId,
      clientName: client?.brandName ?? "Workspace",
      type: "media_uploaded",
      title: `Uploaded ${created.length} media file(s)`,
      description: env.cloudinary.configured
        ? "Stored securely on Cloudinary"
        : "Stored via Express local fallback (Cloudinary keys not configured)",
      timestamp: now,
    });

    res.status(201).json({
      assets: created,
      storageProvider: env.cloudinary.configured ? "cloudinary" : "local-fallback",
    });
  })
);

router.patch(
  "/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await MediaAssetModel.findOne({ id: req.params.id });
    if (!existing) throw new AppError(404, "Media asset not found.");
    if (existing.ownershipScope === "client") {
      assertClientAccess(req.auth!.user, existing.clientId);
    }

    const updates = parseWithSchema(
      z.object({
        description: z.string().optional(),
        tags: z.array(z.string()).optional(),
        campaignId: z.string().optional(),
      }),
      req.body
    );

    Object.assign(existing, updates);
    await existing.save();
    res.json({ asset: existing.toJSON() });
  })
);

router.delete(
  "/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await MediaAssetModel.findOne({ id: req.params.id }).lean();
    if (!existing) throw new AppError(404, "Media asset not found.");
    if (existing.ownershipScope === "client") {
      assertClientAccess(req.auth!.user, existing.clientId);
    }

    await deleteStoredMedia({
      storageProvider: existing.storageProvider,
      publicId: existing.publicId ?? undefined,
      localFilename: existing.localFilename ?? undefined,
      mediaType: existing.mediaType as "image" | "video",
    });

    await MediaAssetModel.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  })
);

router.get(
  "/file/:filename",
  asyncHandler(async (req, res) => {
    const filename = path.basename(String(req.params.filename ?? ""));
    const asset = await MediaAssetModel.findOne({
      localFilename: filename,
    }).lean();

    if (!asset) {
      throw new AppError(404, "Media file not found.");
    }
    if (asset.ownershipScope === "client") {
      assertClientAccess(req.auth!.user, asset.clientId);
    } else if (req.auth!.user.role === "Client") {
      throw new AppError(403, "Clients cannot access internal workspace media.");
    }

    const fullPath = path.join(env.uploadDir, filename);
    if (!fs.existsSync(fullPath)) {
      throw new AppError(404, "Media binary missing on disk.");
    }

    res.setHeader("Content-Type", asset.mimeType || "application/octet-stream");
    res.setHeader("Cross-Origin-Resource-Policy", "same-site");
    res.sendFile(fullPath, { dotfiles: "allow" });
  })
);

export default router;
