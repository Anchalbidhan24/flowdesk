import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { connectDatabase, getDatabaseStatus } from "./config/db.js";
import { isFirebaseAdminConfigured } from "./config/firebase.js";
import { AppError, errorHandler } from "./middleware/error.js";
import { ensureDemoWorkspaceSeeded } from "./seed/seed-database.js";
import authRoutes from "./routes/auth.routes.js";
import usersRoutes from "./routes/users.routes.js";
import workspaceRoutes from "./routes/workspace.routes.js";
import clientsRoutes from "./routes/clients.routes.js";
import postsRoutes from "./routes/posts.routes.js";
import operationsRoutes from "./routes/operations.routes.js";
import mediaRoutes from "./routes/media.routes.js";
import analyticsAiRoutes from "./routes/analytics-ai.routes.js";
import integrationsRoutes from "./routes/integrations.routes.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "same-site" },
    })
  );
  app.use(
    cors({
      origin(origin, callback) {
        const normalized = origin ? origin.trim().replace(/\/+$/, "") : "";
        if (!normalized || env.corsOrigins.includes(normalized)) {
          callback(null, true);
          return;
        }
        callback(
          new AppError(
            403,
            `Origin ${origin} is not allowed by CORS_ORIGIN.`,
            "CORS_BLOCKED"
          )
        );
      },
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: "4mb" }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  });

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get("/api/v1/health", (_req, res) => {
    res.json({
      ok: true,
      service: "flowdesk-express-api",
      database: getDatabaseStatus(),
      cloudinary: {
        configured: env.cloudinary.configured,
      },
      gemini: {
        configured: Boolean(env.geminiApiKey),
      },
      firebase: {
        configured: isFirebaseAdminConfigured(),
      },
      smtp: {
        configured: env.smtp.configured,
      },
    });
  });

  app.use("/api/v1/auth", authLimiter, authRoutes);
  app.use("/api/v1/users", apiLimiter, usersRoutes);
  app.use("/api/v1/workspace", apiLimiter, workspaceRoutes);
  app.use("/api/v1/clients", apiLimiter, clientsRoutes);
  app.use("/api/v1/posts", apiLimiter, postsRoutes);
  app.use("/api/v1/media", apiLimiter, mediaRoutes);
  app.use("/api/v1/integrations", apiLimiter, integrationsRoutes);
  app.use("/api/v1", apiLimiter, operationsRoutes);
  app.use("/api/v1", apiLimiter, analyticsAiRoutes);

  app.use(errorHandler);
  return app;
}

const isMain =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop() ?? "");

if (isMain || process.env.START_EXPRESS_SERVER === "true") {
  const app = createApp();
  connectDatabase().then(async (connected) => {
    if (connected) {
      console.log("[flowdesk-server] Connected to MongoDB.");
      await ensureDemoWorkspaceSeeded();
      console.log("[flowdesk-server] Verified initial demo accounts & workspace seed.");
    } else {
      console.warn(
        "[flowdesk-server] Starting Express without active MongoDB connection (set MONGODB_URI in server/.env)."
      );
    }
    app.listen(env.port, () => {
      console.log(
        `[flowdesk-server] Listening cleanly on http://127.0.0.1:${env.port}`
      );
    });
  });
}
