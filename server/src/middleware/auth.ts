import type { NextFunction, Request, Response } from "express";
import { connectDatabase, isDatabaseConnected } from "../config/db.js";
import { SessionModel, UserModel, type UserRole } from "../models/User.js";
import {
  clearSessionCookie,
  SESSION_COOKIE_NAME,
  verifySessionJwt,
} from "../utils/auth.js";
import { AppError } from "./error.js";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  assignedClientIds: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: {
        user: AuthenticatedUser;
        sid: string;
        expiresAt: string;
      };
    }
  }
}

export async function requireDatabase(
  _req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  if (isDatabaseConnected()) {
    next();
    return;
  }
  const connected = await connectDatabase();
  if (!connected) {
    next(
      new AppError(
        503,
        "MongoDB database is not configured or unavailable. Set MONGODB_URI in server/.env.",
        "DATABASE_UNAVAILABLE"
      )
    );
    return;
  }
  next();
}

export function extractRequestToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const raw = authHeader.slice(7).trim();
    if (raw) return raw;
  }
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof cookieToken === "string" && cookieToken.trim()) {
    return cookieToken.trim();
  }
  return null;
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!isDatabaseConnected()) {
      const ok = await connectDatabase();
      if (!ok) {
        next(
          new AppError(
            503,
            "MongoDB database is not configured or unavailable.",
            "DATABASE_UNAVAILABLE"
          )
        );
        return;
      }
    }

    const token = extractRequestToken(req);
    if (!token) {
      next(new AppError(401, "Authentication required.", "UNAUTHENTICATED"));
      return;
    }

    const payload = verifySessionJwt(token);
    if (!payload) {
      clearSessionCookie(res);
      next(
        new AppError(
          401,
          "Your session has expired or is invalid. Please sign in again.",
          "SESSION_EXPIRED"
        )
      );
      return;
    }

    const sessionDoc = await SessionModel.findOne({
      sid: payload.sid,
      userId: payload.sub,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }).lean();

    if (!sessionDoc) {
      clearSessionCookie(res);
      next(
        new AppError(
          401,
          "Session has been revoked or expired. Please sign in again.",
          "SESSION_EXPIRED"
        )
      );
      return;
    }

    const userDoc = await UserModel.findOne({
      id: payload.sub,
      active: true,
    }).lean();

    if (!userDoc) {
      clearSessionCookie(res);
      next(new AppError(401, "Account is inactive or missing.", "UNAUTHENTICATED"));
      return;
    }

    req.auth = {
      user: {
        id: userDoc.id,
        name: userDoc.name,
        email: userDoc.email,
        role: userDoc.role as UserRole,
        assignedClientIds: userDoc.assignedClientIds ?? [],
        active: userDoc.active,
        createdAt: userDoc.createdAt,
        updatedAt: userDoc.updatedAt,
      },
      sid: sessionDoc.sid,
      expiresAt: new Date(sessionDoc.expiresAt).toISOString(),
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const user = req.auth?.user;
    if (!user) {
      next(new AppError(401, "Authentication required.", "UNAUTHENTICATED"));
      return;
    }
    if (!allowedRoles.includes(user.role)) {
      next(
        new AppError(
          403,
          "You do not have permission to perform this action.",
          "FORBIDDEN"
        )
      );
      return;
    }
    next();
  };
}

export function canAccessClient(
  user: AuthenticatedUser,
  clientId?: string | null
): boolean {
  if (user.role === "Super Admin") return true;
  if (!clientId) return false;
  return user.assignedClientIds.includes(clientId);
}

export function assertClientAccess(
  user: AuthenticatedUser,
  clientId?: string | null
): void {
  if (!canAccessClient(user, clientId)) {
    throw new AppError(
      403,
      "You do not have access to this client's records.",
      "FORBIDDEN_CLIENT"
    );
  }
}

export function getClientQueryFilter(
  user: AuthenticatedUser,
  requestedClientId?: string
): Record<string, unknown> {
  if (user.role === "Super Admin") {
    return requestedClientId ? { clientId: requestedClientId } : {};
  }
  if (requestedClientId) {
    if (!user.assignedClientIds.includes(requestedClientId)) {
      throw new AppError(
        403,
        "You do not have access to this client's records.",
        "FORBIDDEN_CLIENT"
      );
    }
    return { clientId: requestedClientId };
  }
  return { clientId: { $in: user.assignedClientIds } };
}
