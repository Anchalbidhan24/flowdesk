import mongoose from "mongoose";
import { env } from "./env.js";

let connectPromise: Promise<typeof mongoose> | null = null;
let lastDbError: string | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(env.mongodbUri);
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export function getDatabaseStatus() {
  const stateMap: Record<number, string> = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return {
    configured: isDatabaseConfigured(),
    connected: isDatabaseConnected(),
    state: stateMap[mongoose.connection.readyState] ?? "unknown",
    lastError: lastDbError,
  };
}

export async function connectDatabase(): Promise<boolean> {
  if (!env.mongodbUri) {
    lastDbError = "MONGODB_URI is not configured.";
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    lastDbError = null;
    return true;
  }

  if (!connectPromise) {
    connectPromise = mongoose
      .connect(env.mongodbUri, {
        serverSelectionTimeoutMS: 8000,
      })
      .catch((err: unknown) => {
        connectPromise = null;
        throw err;
      });
  }

  try {
    await connectPromise;
    lastDbError = null;
    return true;
  } catch (err) {
    lastDbError =
      err instanceof Error ? err.message : "Failed to connect to MongoDB Atlas.";
    console.error("[flowdesk-server] MongoDB connection error:", lastDbError);
    return false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  connectPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
