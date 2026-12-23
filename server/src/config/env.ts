import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

const serverDir = path.resolve(import.meta.dirname, "..", "..");
const rootDir = path.resolve(serverDir, "..");

const serverEnvPath = path.join(serverDir, ".env");
if (fs.existsSync(serverEnvPath)) {
  dotenv.config({ path: serverEnvPath });
}

const rootEnvLocalPath = path.join(rootDir, ".env.local");
if (fs.existsSync(rootEnvLocalPath)) {
  dotenv.config({ path: rootEnvLocalPath, override: false });
}

const ephemeralJwtSecret = crypto.randomBytes(32).toString("hex");
let warnedMissingJwt = false;

function normalizePrivateKey(raw?: string): string {
  let key = (raw || "").trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim();
  }
  return key.replace(/\\n/g, "\n").replace(/\r\n/g, "\n");
}

function resolveJwtSecret(): string {
  const configured =
    process.env.JWT_SECRET?.trim() || process.env.AUTH_SECRET?.trim();
  if (configured) return configured;
  if (!warnedMissingJwt) {
    warnedMissingJwt = true;
    console.warn(
      "[flowdesk-server] JWT_SECRET not set in server/.env; using an ephemeral process secret."
    );
  }
  return ephemeralJwtSecret;
}

export const env = {
  port: Number(process.env.PORT || process.env.EXPRESS_PORT || 5000),
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  corsOrigins: (process.env.CORS_ORIGIN || "http://localhost:3000,http://127.0.0.1:3000")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean),
  mongodbUri: process.env.MONGODB_URI?.trim() || "",
  get jwtSecret() {
    return resolveJwtSecret();
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || "",
    apiKey: process.env.CLOUDINARY_API_KEY?.trim() || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET?.trim() || "",
    get configured() {
      return Boolean(this.cloudName && this.apiKey && this.apiSecret);
    },
  },
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() || "",
  geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
  smtp: {
    host: process.env.SMTP_HOST?.trim() || "",
    from: process.env.SMTP_FROM?.trim() || "",
    get configured() {
      return Boolean(this.host && this.from);
    },
  },
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID?.trim() || "",
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL?.trim() || "",
    privateKey: normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY),
    serviceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim() || "",
    get configured() {
      return Boolean(
        this.serviceAccountJson ||
          (this.projectId && this.clientEmail && this.privateKey)
      );
    },
  },
  uploadDir: path.join(serverDir, "uploads"),
};
