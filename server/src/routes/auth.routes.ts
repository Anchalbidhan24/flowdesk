import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import {
  isFirebaseAdminConfigured,
  verifyFirebaseIdToken,
} from "../config/firebase.js";
import {
  PasswordResetTokenModel,
  SessionModel,
  UserModel,
  type UserRole,
} from "../models/User.js";
import {
  extractRequestToken,
  requireAuth,
  requireDatabase,
} from "../middleware/auth.js";
import { AppError, asyncHandler } from "../middleware/error.js";
import { ensureAuthUsersSeeded } from "../seed/seed-database.js";
import { parseWithSchema } from "../middleware/validate.js";
import {
  attachSessionCookie,
  clearSessionCookie,
  hashOpaqueToken,
  hashPassword,
  SESSION_DURATION_REMEMBER_SEC,
  SESSION_DURATION_SHORT_SEC,
  signSessionJwt,
  verifyPassword,
  verifySessionJwt,
} from "../utils/auth.js";
import { createId } from "../utils/id.js";

const router = Router();

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
  rememberMe: z.boolean().optional().default(false),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters.")
    .max(128),
});

const resetPasswordSchema = z.object({
  token: z.string().min(16, "Reset token is invalid."),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters.")
    .max(128),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

const firebaseLoginSchema = z.object({
  idToken: z.string().min(20, "Valid Firebase ID token is required."),
  rememberMe: z.boolean().optional().default(false),
});

async function issueJwtSessionResponse(
  req: Request,
  res: Response,
  userDoc: {
    id: string;
    name: string;
    email: string;
    role: string;
    assignedClientIds?: string[];
    active: boolean;
    createdAt: string;
    updatedAt: string;
  },
  rememberMe: boolean
) {
  const ttlSeconds = rememberMe
    ? SESSION_DURATION_REMEMBER_SEC
    : SESSION_DURATION_SHORT_SEC;
  const sid = createId("sid");
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

  await SessionModel.create({
    sid,
    userId: userDoc.id,
    expiresAt,
    revokedAt: null,
    userAgent: req.get("user-agent") ?? "",
  });

  const role = userDoc.role as UserRole;
  const { token } = signSessionJwt({
    sid,
    userId: userDoc.id,
    role,
    ttlSeconds,
  });

  attachSessionCookie(res, token, ttlSeconds);

  res.json({
    user: {
      id: userDoc.id,
      name: userDoc.name,
      email: userDoc.email,
      role,
      assignedClientIds: userDoc.assignedClientIds ?? [],
      active: userDoc.active,
      createdAt: userDoc.createdAt,
      updatedAt: userDoc.updatedAt,
    },
    token,
    expiresAt: expiresAt.toISOString(),
    redirectTo: role === "Client" ? "/portal" : "/",
  });
}

router.post(
  "/login",
  requireDatabase,
  asyncHandler(async (req, res) => {
    await ensureAuthUsersSeeded();
    const data = parseWithSchema(loginSchema, req.body);
    const email = data.email.toLowerCase();

    const userDoc = await UserModel.findOne({ email }).select("+passwordHash");
    if (!userDoc) {
      throw new AppError(401, "Invalid email or password.");
    }
    if (!userDoc.active) {
      throw new AppError(
        403,
        "Your account has been deactivated. Contact a Super Admin."
      );
    }

    if (!userDoc.passwordHash) {
      throw new AppError(
        401,
        "This account uses Firebase sign-in. Continue with Google / Firebase or have a Super Admin issue a password reset link."
      );
    }

    const valid = await verifyPassword(data.password, userDoc.passwordHash);
    if (!valid) {
      throw new AppError(401, "Invalid email or password.");
    }

    await issueJwtSessionResponse(req, res, userDoc, data.rememberMe);
  })
);

router.post(
  "/firebase",
  requireDatabase,
  asyncHandler(async (req, res) => {
    await ensureAuthUsersSeeded();
    const data = parseWithSchema(firebaseLoginSchema, req.body);

    if (!isFirebaseAdminConfigured()) {
      throw new AppError(
        503,
        "Firebase Admin SDK is not configured on the Express server. Add FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY to server/.env.",
        "FIREBASE_NOT_CONFIGURED"
      );
    }

    let decoded;
    try {
      decoded = await verifyFirebaseIdToken(data.idToken);
    } catch {
      throw new AppError(
        401,
        "Firebase ID token is invalid, expired, or revoked.",
        "INVALID_FIREBASE_TOKEN"
      );
    }

    const email = decoded.email?.toLowerCase();
    const userDoc = await UserModel.findOne({
      $or: [
        { firebaseUid: decoded.uid },
        ...(email ? [{ email }] : []),
      ],
    });

    if (!userDoc) {
      throw new AppError(
        403,
        `No Flowdesk user is provisioned for ${email ?? "this Firebase account"}. Ask a Super Admin to invite this email in Settings -> Team & Access Control.`,
        "ACCOUNT_NOT_PROVISIONED"
      );
    }

    if (!userDoc.active) {
      throw new AppError(
        403,
        "Your account has been deactivated. Contact a Super Admin."
      );
    }

    if (!userDoc.firebaseUid) {
      userDoc.firebaseUid = decoded.uid;
      userDoc.updatedAt = new Date().toISOString();
      await userDoc.save();
    }

    await issueJwtSessionResponse(req, res, userDoc, data.rememberMe);
  })
);

router.post(
  "/logout",
  requireDatabase,
  asyncHandler(async (req, res) => {
    const token = extractRequestToken(req);
    if (token) {
      const payload = verifySessionJwt(token);
      if (payload?.sid) {
        await SessionModel.updateOne(
          { sid: payload.sid },
          { $set: { revokedAt: new Date() } }
        );
      }
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({
      user: req.auth!.user,
      expiresAt: req.auth!.expiresAt,
    });
  })
);

router.post(
  "/change-password",
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(changePasswordSchema, req.body);
    const userDoc = await UserModel.findOne({ id: req.auth!.user.id }).select(
      "+passwordHash"
    );
    if (!userDoc) {
      throw new AppError(404, "User account not found.");
    }
    if (!userDoc.passwordHash) {
      throw new AppError(
        400,
        "This Firebase-linked account has no local password set. Manage your password via Firebase or ask a Super Admin for a reset link."
      );
    }

    const valid = await verifyPassword(data.currentPassword, userDoc.passwordHash);
    if (!valid) {
      throw new AppError(401, "Current password is incorrect.");
    }
    if (data.currentPassword === data.newPassword) {
      throw new AppError(
        400,
        "New password must differ from your current password."
      );
    }

    userDoc.passwordHash = await hashPassword(data.newPassword);
    userDoc.updatedAt = new Date().toISOString();
    await userDoc.save();

    await SessionModel.updateMany(
      {
        userId: userDoc.id,
        sid: { $ne: req.auth!.sid },
        revokedAt: null,
      },
      { $set: { revokedAt: new Date() } }
    );

    res.json({ ok: true, message: "Password updated successfully." });
  })
);

router.post(
  "/forgot-password",
  asyncHandler(async (req, res) => {
    parseWithSchema(forgotPasswordSchema, req.body);

    if (!env.smtp.configured) {
      res.status(503).json({
        configured: false,
        code: "EMAIL_NOT_CONFIGURED",
        error:
          "Password reset emails are unavailable because no SMTP mail server is configured on the Express backend. Ask a Super Admin to generate a single-use reset link from Settings -> Team & Access Control.",
      });
      return;
    }

    res.status(501).json({
      configured: true,
      code: "EMAIL_DELIVERY_NOT_IMPLEMENTED",
      error:
        "SMTP transport variables detected, but outbound mailer dispatch is not wired yet. Use Super Admin reset links in Settings.",
    });
  })
);

router.post(
  "/reset-password",
  requireDatabase,
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(resetPasswordSchema, req.body);
    const tokenHash = hashOpaqueToken(data.token);

    const record = await PasswordResetTokenModel.findOne({
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!record) {
      throw new AppError(
        400,
        "This reset link is invalid, expired, or has already been used."
      );
    }

    const userDoc = await UserModel.findOne({ id: record.userId });
    if (!userDoc || !userDoc.active) {
      throw new AppError(400, "Associated user account is inactive.");
    }

    userDoc.passwordHash = await hashPassword(data.newPassword);
    userDoc.updatedAt = new Date().toISOString();
    await userDoc.save();

    record.usedAt = new Date();
    await record.save();

    await SessionModel.updateMany(
      { userId: userDoc.id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    res.json({
      ok: true,
      message: "Password reset successfully. Sign in with your new password.",
    });
  })
);

export default router;
