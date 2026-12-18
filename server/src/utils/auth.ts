import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Response } from "express";
import { env } from "../config/env.js";
import type { UserRole } from "../models/User.js";

export const SESSION_COOKIE_NAME = "flowdesk_session";
export const SESSION_DURATION_SHORT_SEC = 60 * 60 * 12; // 12 hours
export const SESSION_DURATION_REMEMBER_SEC = 60 * 60 * 24 * 30; // 30 days
export const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000; // 15 minutes

export interface JwtSessionPayload {
  sid: string;
  sub: string;
  role: UserRole;
  exp: number;
  iat?: number;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashOpaqueToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function signSessionJwt(params: {
  sid: string;
  userId: string;
  role: UserRole;
  ttlSeconds: number;
}): { token: string; exp: number } {
  const nowSec = Math.floor(Date.now() / 1000);
  const exp = nowSec + params.ttlSeconds;
  const token = jwt.sign(
    {
      sid: params.sid,
      sub: params.userId,
      role: params.role,
    },
    env.jwtSecret,
    {
      algorithm: "HS256",
      expiresIn: params.ttlSeconds,
    }
  );
  return { token, exp };
}

export function verifySessionJwt(token: string): JwtSessionPayload | null {
  try {
    const decoded = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
    });
    if (!decoded || typeof decoded !== "object") return null;
    const sid = decoded.sid;
    const sub = decoded.sub;
    const role = decoded.role;
    const exp = decoded.exp;
    if (
      typeof sid !== "string" ||
      typeof sub !== "string" ||
      typeof exp !== "number" ||
      (role !== "Super Admin" && role !== "Team Member" && role !== "Client")
    ) {
      return null;
    }
    return { sid, sub, role, exp };
  } catch {
    return null;
  }
}

export function attachSessionCookie(
  res: Response,
  token: string,
  maxAgeSec: number
): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProd,
    path: "/",
    maxAge: maxAgeSec * 1000,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProd,
    path: "/",
  });
}
