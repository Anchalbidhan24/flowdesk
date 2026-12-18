import { Router } from "express";
import { z } from "zod";
import {
  PasswordResetTokenModel,
  SessionModel,
  UserModel,
} from "../models/User.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { AppError, asyncHandler } from "../middleware/error.js";
import { parseWithSchema } from "../middleware/validate.js";
import {
  generateOpaqueToken,
  hashOpaqueToken,
  hashPassword,
  PASSWORD_RESET_TTL_MS,
} from "../utils/auth.js";
import { createId } from "../utils/id.js";

const router = Router();

router.use(requireAuth, requireRole("Super Admin"));

const createUserSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().email("Valid email required."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128).optional(),
  authProvider: z.enum(["local", "firebase"]).optional().default("local"),
  role: z.enum(["Super Admin", "Team Member", "Client"]),
  assignedClientIds: z.array(z.string()).default([]),
});

const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  role: z.enum(["Super Admin", "Team Member", "Client"]).optional(),
  assignedClientIds: z.array(z.string()).optional(),
  active: z.boolean().optional(),
});

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const users = await UserModel.find({}).sort({ createdAt: 1 }).lean();
    res.json({
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        authProvider: u.authProvider ?? "local",
        firebaseLinked: Boolean(u.firebaseUid),
        assignedClientIds: u.assignedClientIds ?? [],
        active: u.active,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      })),
    });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(createUserSchema, req.body);
    const email = data.email.toLowerCase();

    const existing = await UserModel.findOne({ email }).lean();
    if (existing) {
      throw new AppError(409, "An account with this email already exists.");
    }

    if (data.authProvider === "local" && !data.password) {
      throw new AppError(
        400,
        "Initial password (min 8 characters) is required for local password accounts."
      );
    }

    if (
      (data.role === "Team Member" || data.role === "Client") &&
      data.assignedClientIds.length === 0
    ) {
      throw new AppError(
        400,
        `${data.role} accounts require at least one assigned client.`
      );
    }

    const assignedClientIds =
      data.role === "Client"
        ? data.assignedClientIds.slice(0, 1)
        : data.role === "Super Admin"
        ? []
        : Array.from(new Set(data.assignedClientIds));

    const now = new Date().toISOString();
    const userDoc = await UserModel.create({
      id: createId("usr"),
      name: data.name,
      email,
      ...(data.password ? { passwordHash: await hashPassword(data.password) } : {}),
      authProvider: data.authProvider,
      role: data.role,
      assignedClientIds,
      active: true,
      createdAt: now,
      updatedAt: now,
    });

    res.status(201).json({ user: userDoc.toJSON() });
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    const data = parseWithSchema(updateUserSchema, req.body);

    const target = await UserModel.findOne({ id });
    if (!target) {
      throw new AppError(404, "User account not found.");
    }

    const nextRole = data.role ?? target.role;
    const nextActive = data.active ?? target.active;
    const nextAssigned = data.assignedClientIds ?? target.assignedClientIds;

    if (target.id === req.auth!.user.id && (!nextActive || nextRole !== "Super Admin")) {
      throw new AppError(
        400,
        "You cannot deactivate or demote your own currently signed-in Super Admin account."
      );
    }

    if (target.role === "Super Admin" && (nextRole !== "Super Admin" || !nextActive)) {
      const otherAdmins = await UserModel.countDocuments({
        id: { $ne: target.id },
        role: "Super Admin",
        active: true,
      });
      if (otherAdmins === 0) {
        throw new AppError(
          400,
          "Cannot remove or deactivate the last active Super Admin account."
        );
      }
    }

    if ((nextRole === "Team Member" || nextRole === "Client") && nextAssigned.length === 0) {
      throw new AppError(
        400,
        `${nextRole} accounts require at least one assigned client.`
      );
    }

    target.name = data.name ?? target.name;
    target.role = nextRole;
    target.active = nextActive;
    target.assignedClientIds =
      nextRole === "Client"
        ? nextAssigned.slice(0, 1)
        : nextRole === "Super Admin"
        ? []
        : Array.from(new Set(nextAssigned));
    target.updatedAt = new Date().toISOString();
    await target.save();

    if (!nextActive) {
      await SessionModel.updateMany(
        { userId: target.id, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    }

    res.json({ user: target.toJSON() });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    if (id === req.auth!.user.id) {
      throw new AppError(400, "Cannot delete your own active Super Admin account.");
    }

    const target = await UserModel.findOne({ id });
    if (!target) {
      throw new AppError(404, "User not found.");
    }

    if (target.role === "Super Admin" && target.active) {
      const otherAdmins = await UserModel.countDocuments({
        id: { $ne: target.id },
        role: "Super Admin",
        active: true,
      });
      if (otherAdmins === 0) {
        throw new AppError(400, "Cannot delete the last active Super Admin.");
      }
    }

    await UserModel.deleteOne({ id });
    await SessionModel.updateMany(
      { userId: id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    await PasswordResetTokenModel.deleteMany({ userId: id });

    res.json({ ok: true });
  })
);

router.post(
  "/:id/reset-token",
  asyncHandler(async (req, res) => {
    const target = await UserModel.findOne({ id: req.params.id }).lean();
    if (!target || !target.active) {
      throw new AppError(404, "Active user account not found.");
    }

    const rawToken = generateOpaqueToken();
    const tokenHash = hashOpaqueToken(rawToken);
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);

    await PasswordResetTokenModel.deleteMany({ userId: target.id, usedAt: null });
    await PasswordResetTokenModel.create({
      id: createId("prt"),
      userId: target.id,
      tokenHash,
      expiresAt,
      usedAt: null,
      createdByUserId: req.auth!.user.id,
    });

    res.json({
      resetUrl: `/reset-password?token=${encodeURIComponent(rawToken)}`,
      expiresAt: expiresAt.toISOString(),
      targetEmail: target.email,
    });
  })
);

export default router;
