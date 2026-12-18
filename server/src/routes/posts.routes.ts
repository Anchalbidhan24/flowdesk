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
import { PostModel } from "../models/Content.js";
import { ActivityModel, NotificationModel } from "../models/MediaAndLogs.js";
import { sanitizePostForRole } from "../utils/sanitize.js";
import { createId } from "../utils/id.js";

const router = Router();
router.use(requireAuth);

const WORKFLOW_STAGES = [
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
] as const;

const postSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{4,64}$/).optional(),
  clientId: z.string().min(1),
  campaignId: z.string().optional(),
  title: z.string().trim().min(1, "Post title is required.").max(180),
  caption: z.string().default(""),
  hashtags: z.array(z.string()).default([]),
  platforms: z.array(z.string()).min(1, "Select at least one platform."),
  mediaIds: z.array(z.string()).default([]),
  scheduledDate: z.string().default(""),
  scheduledTime: z.string().default("10:00"),
  contentPillar: z.string().optional(),
  contentFormat: z
    .enum(["Reel", "Carousel", "Story", "Image", "Video", "Text"])
    .default("Image"),
  workflowStage: z.enum(WORKFLOW_STAGES).optional(),
  priority: z.enum(["Low", "Medium", "High", "Urgent"]).default("Medium"),
  dueDate: z.string().optional(),
  assignee: z.string().optional(),
  status: z.enum(["Draft", "Scheduled", "Published", "Failed"]).default("Draft"),
  notes: z.string().optional(),
  publishOutcomeNote: z.string().optional(),
  approval: z
    .object({
      status: z
        .enum([
          "Not Submitted",
          "Pending Review",
          "Approved",
          "Changes Requested",
          "Rejected",
        ])
        .default("Not Submitted"),
      submittedAt: z.string().optional(),
      decisionAt: z.string().optional(),
      reviewerName: z.string().optional(),
      feedback: z.string().optional(),
    })
    .optional(),
});

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const user = req.auth!.user;
    const requestedClientId =
      typeof req.query.clientId === "string" && req.query.clientId !== "all"
        ? req.query.clientId
        : undefined;

    const filter = getClientQueryFilter(user, requestedClientId);
    const posts = await PostModel.find(filter).sort({ scheduledDate: 1 }).lean();
    res.json({
      posts: posts.map((p) => sanitizePostForRole(p, user.role)),
    });
  })
);

router.post(
  "/",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(postSchema, req.body);
    assertClientAccess(req.auth!.user, data.clientId);

    const client = await ClientModel.findOne({ id: data.clientId }).lean();
    if (!client) throw new AppError(404, "Target client workspace not found.");

    const approval = data.approval ?? { status: "Not Submitted" as const };
    if (data.status === "Scheduled" && approval.status !== "Approved") {
      throw new AppError(
        400,
        "Posts must be Approved before scheduling."
      );
    }
    if (data.status === "Published") {
      throw new AppError(
        400,
        "Cannot create an already published post directly without demo publish workflow."
      );
    }

    const now = new Date().toISOString();
    const postDoc = await PostModel.create({
      id: data.id || createId("post"),
      ...data,
      approval,
      workflowStage:
        data.workflowStage ??
        (data.status === "Scheduled" ? "Scheduled" : "Writing"),
      createdAt: now,
      updatedAt: now,
    });

    await ActivityModel.create({
      id: createId("act"),
      clientId: data.clientId,
      clientName: client.brandName,
      type: data.status === "Scheduled" ? "post_scheduled" : "post_created",
      title: `${data.status === "Scheduled" ? "Scheduled" : "Created"} "${data.title}"`,
      description: `Platforms: ${data.platforms.join(", ")}`,
      timestamp: now,
      platform: data.platforms[0],
    });

    res.status(201).json({ post: postDoc.toJSON() });
  })
);

router.patch(
  "/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await PostModel.findOne({ id: req.params.id });
    if (!existing) throw new AppError(404, "Post not found.");
    assertClientAccess(req.auth!.user, existing.clientId);

    const updates = parseWithSchema(postSchema.partial(), req.body);
    if (updates.clientId && updates.clientId !== existing.clientId) {
      assertClientAccess(req.auth!.user, updates.clientId);
    }

    const nextApprovalStatus =
      updates.approval?.status ?? existing.approval?.status ?? "Not Submitted";
    if (
      (updates.status === "Scheduled" || updates.workflowStage === "Scheduled") &&
      nextApprovalStatus !== "Approved"
    ) {
      throw new AppError(
        400,
        "Obtain client approval before marking content as Scheduled."
      );
    }

    Object.assign(existing, updates, { updatedAt: new Date().toISOString() });
    await existing.save();

    res.json({ post: existing.toJSON() });
  })
);

router.post(
  "/:id/transition",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await PostModel.findOne({ id: req.params.id });
    if (!existing) throw new AppError(404, "Post not found.");
    assertClientAccess(req.auth!.user, existing.clientId);

    const body = parseWithSchema(
      z.object({ targetStage: z.enum(WORKFLOW_STAGES) }),
      req.body
    );

    if (body.targetStage === "Published") {
      throw new AppError(
        400,
        "Cannot mark Published by moving Kanban column alone; use Demo Publish handoff."
      );
    }

    if (
      body.targetStage === "Scheduled" &&
      existing.approval?.status !== "Approved"
    ) {
      throw new AppError(
        400,
        "Content must reach Approved status before moving to Scheduled."
      );
    }

    const now = new Date().toISOString();
    const prevStatus = existing.status;
    let nextStatus = existing.status;
    const nextApproval = {
      status: existing.approval?.status ?? "Not Submitted",
      submittedAt: existing.approval?.submittedAt ?? undefined,
      decisionAt: existing.approval?.decisionAt ?? undefined,
      reviewerName: existing.approval?.reviewerName ?? undefined,
      feedback: existing.approval?.feedback ?? undefined,
    };

    if (body.targetStage === "Client Approval") {
      nextApproval.status = "Pending Review";
      nextApproval.submittedAt = now;
      nextStatus = "Draft";
    } else if (body.targetStage === "Approved") {
      nextApproval.status = "Approved";
      nextApproval.decisionAt = now;
      nextStatus = prevStatus === "Scheduled" ? "Scheduled" : "Draft";
    } else if (body.targetStage === "Changes Requested") {
      nextApproval.status = "Changes Requested";
      nextApproval.decisionAt = now;
      nextStatus = "Draft";
    } else if (body.targetStage === "Rejected") {
      nextApproval.status = "Rejected";
      nextApproval.decisionAt = now;
      nextStatus = "Draft";
    } else if (body.targetStage === "Scheduled") {
      nextStatus = "Scheduled";
    } else if (body.targetStage === "Failed") {
      nextStatus = "Failed";
    } else if (
      ["Ideas", "Brief Ready", "Writing", "Designing", "Internal Review"].includes(
        body.targetStage
      )
    ) {
      nextStatus = "Draft";
    }

    existing.workflowStage = body.targetStage;
    existing.status = nextStatus;
    existing.approval = nextApproval;
    existing.updatedAt = now;
    await existing.save();

    res.json({ post: existing.toJSON() });
  })
);

router.post(
  "/:id/submit-approval",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await PostModel.findOne({ id: req.params.id });
    if (!existing) throw new AppError(404, "Post not found.");
    assertClientAccess(req.auth!.user, existing.clientId);

    const body = parseWithSchema(
      z.object({ reviewerName: z.string().optional() }),
      req.body ?? {}
    );
    const client = await ClientModel.findOne({ id: existing.clientId }).lean();
    const now = new Date().toISOString();

    existing.workflowStage = "Client Approval";
    existing.status = "Draft";
    existing.approval = {
      status: "Pending Review",
      submittedAt: now,
      reviewerName: body.reviewerName ?? client?.contactName,
      feedback: existing.approval?.feedback,
    };
    existing.updatedAt = now;
    await existing.save();

    await Promise.all([
      ActivityModel.create({
        id: createId("act"),
        clientId: existing.clientId,
        clientName: client?.brandName,
        type: "approval_updated",
        title: `Submitted "${existing.title}" for approval`,
        description: `Awaiting ${existing.approval.reviewerName ?? "client"} review`,
        timestamp: now,
        platform: existing.platforms[0],
      }),
      NotificationModel.create({
        id: createId("notif"),
        clientId: existing.clientId,
        title: `Approval Requested: ${existing.title}`,
        message: `Ready for review in ${client?.brandName ?? "Client"} portal.`,
        timestamp: now,
        read: false,
        category: "approval",
        actionHref: `/clients/${existing.clientId}`,
      }),
    ]);

    res.json({ post: existing.toJSON() });
  })
);

router.post(
  "/:id/approval-decision",
  asyncHandler(async (req, res) => {
    const existing = await PostModel.findOne({ id: req.params.id });
    if (!existing) throw new AppError(404, "Post not found.");
    assertClientAccess(req.auth!.user, existing.clientId);

    const body = parseWithSchema(
      z.object({
        decision: z.enum(["Approved", "Changes Requested", "Rejected"]),
        reviewerName: z.string().optional(),
        feedback: z.string().optional(),
      }),
      req.body
    );

    const now = new Date().toISOString();
    const client = await ClientModel.findOne({ id: existing.clientId }).lean();

    existing.workflowStage =
      body.decision === "Approved"
        ? "Approved"
        : body.decision === "Changes Requested"
        ? "Changes Requested"
        : "Rejected";
    existing.approval = {
      status: body.decision,
      submittedAt: existing.approval?.submittedAt ?? now,
      decisionAt: now,
      reviewerName:
        body.reviewerName ?? req.auth!.user.name ?? existing.approval?.reviewerName,
      feedback: body.feedback ?? existing.approval?.feedback,
    };
    existing.updatedAt = now;
    await existing.save();

    await Promise.all([
      ActivityModel.create({
        id: createId("act"),
        clientId: existing.clientId,
        clientName: client?.brandName,
        type: "approval_updated",
        title: `${body.decision}: "${existing.title}"`,
        description:
          body.feedback || `Marked ${body.decision} by ${existing.approval.reviewerName}`,
        timestamp: now,
        platform: existing.platforms[0],
      }),
      NotificationModel.create({
        id: createId("notif"),
        clientId: existing.clientId,
        title: `${body.decision}: ${existing.title}`,
        message: body.feedback || `Decision recorded by ${existing.approval.reviewerName}`,
        timestamp: now,
        read: false,
        category: "approval",
        actionHref: `/clients/${existing.clientId}`,
      }),
    ]);

    res.json({ post: sanitizePostForRole(existing.toJSON(), req.auth!.user.role) });
  })
);

router.post(
  "/:id/duplicate",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const source = await PostModel.findOne({ id: req.params.id }).lean();
    if (!source) throw new AppError(404, "Source post not found.");
    assertClientAccess(req.auth!.user, source.clientId);

    const body = parseWithSchema(
      z.object({
        id: z.string().regex(/^[a-zA-Z0-9_-]{4,64}$/).optional(),
        targetClientId: z.string().optional(),
      }),
      req.body ?? {}
    );
    const destClientId = body.targetClientId || source.clientId;
    assertClientAccess(req.auth!.user, destClientId);

    const client = await ClientModel.findOne({ id: destClientId }).lean();
    if (!client) throw new AppError(404, "Target client workspace not found.");

    const now = new Date().toISOString();
    const copy = await PostModel.create({
      ...source,
      id: body.id || createId("post"),
      clientId: destClientId,
      campaignId:
        destClientId === source.clientId ? source.campaignId : undefined,
      mediaIds: destClientId === source.clientId ? source.mediaIds : [],
      title: `${source.title} (Copy)`,
      status: "Draft",
      workflowStage: "Writing",
      approval: { status: "Not Submitted" },
      publishOutcomeNote: undefined,
      createdAt: now,
      updatedAt: now,
    });

    res.status(201).json({ post: copy.toJSON() });
  })
);

router.post(
  "/:id/demo-publish",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await PostModel.findOne({ id: req.params.id });
    if (!existing) throw new AppError(404, "Post not found.");
    assertClientAccess(req.auth!.user, existing.clientId);

    const now = new Date().toISOString();
    existing.status = "Published";
    existing.workflowStage = "Published";
    existing.publishOutcomeNote =
      "Recorded via local Flowdesk Demo Publish handoff (no live platform OAuth configured).";
    existing.updatedAt = now;
    await existing.save();

    const client = await ClientModel.findOne({ id: existing.clientId }).lean();
    await ActivityModel.create({
      id: createId("act"),
      clientId: existing.clientId,
      clientName: client?.brandName,
      type: "post_published_demo",
      title: `Demo Published "${existing.title}"`,
      description: "Manual/demo publish record persisted in MongoDB",
      timestamp: now,
      platform: existing.platforms[0],
    });

    res.json({ post: existing.toJSON() });
  })
);

router.delete(
  "/:id",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const existing = await PostModel.findOne({ id: req.params.id }).lean();
    if (!existing) throw new AppError(404, "Post not found.");
    assertClientAccess(req.auth!.user, existing.clientId);

    await PostModel.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  })
);

export default router;
