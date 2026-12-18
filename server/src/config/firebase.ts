import {
  cert,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import { env } from "./env.js";

let firebaseApp: App | null = null;
let initError: string | null = null;

function resolveServiceAccount(): ServiceAccount | null {
  if (env.firebase.serviceAccountJson) {
    try {
      const parsed = JSON.parse(env.firebase.serviceAccountJson) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
        projectId?: string;
        clientEmail?: string;
        privateKey?: string;
      };
      const projectId = parsed.project_id ?? parsed.projectId ?? "";
      const clientEmail = parsed.client_email ?? parsed.clientEmail ?? "";
      const privateKey = (parsed.private_key ?? parsed.privateKey ?? "").replace(
        /\\n/g,
        "\n"
      );
      if (projectId && clientEmail && privateKey) {
        return { projectId, clientEmail, privateKey };
      }
      initError =
        "FIREBASE_SERVICE_ACCOUNT_JSON is missing project_id, client_email, or private_key.";
      return null;
    } catch {
      initError = "FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.";
      return null;
    }
  }

  if (
    env.firebase.projectId &&
    env.firebase.clientEmail &&
    env.firebase.privateKey
  ) {
    return {
      projectId: env.firebase.projectId,
      clientEmail: env.firebase.clientEmail,
      privateKey: env.firebase.privateKey,
    };
  }

  return null;
}

export function isFirebaseAdminConfigured(): boolean {
  return env.firebase.configured;
}

export function getFirebaseAdminApp(): App | null {
  if (firebaseApp) return firebaseApp;
  const existing = getApps().find((a) => a.name === "flowdesk-admin");
  if (existing) {
    firebaseApp = existing;
    return firebaseApp;
  }

  const sa = resolveServiceAccount();
  if (!sa) return null;

  try {
    firebaseApp = initializeApp(
      {
        credential: cert(sa),
        projectId: sa.projectId,
      },
      "flowdesk-admin"
    );
    initError = null;
    return firebaseApp;
  } catch (err) {
    initError =
      err instanceof Error ? err.message : "Failed to initialize Firebase Admin.";
    return null;
  }
}

export function getFirebaseMaskedStatus() {
  const sa = resolveServiceAccount();
  const projectId = sa?.projectId || env.firebase.projectId || "";
  const clientEmail = sa?.clientEmail || env.firebase.clientEmail || "";
  const maskedEmail = clientEmail
    ? clientEmail.replace(/^([^@]{3})[^@]*(@.*)$/, "$1***$2")
    : "";

  return {
    configured: env.firebase.configured && Boolean(sa),
    projectId: projectId || null,
    clientEmailMasked: maskedEmail || null,
    initError,
  };
}

export async function verifyFirebaseIdToken(
  idToken: string
): Promise<DecodedIdToken> {
  const app = getFirebaseAdminApp();
  if (!app) {
    throw new Error(
      initError || "Firebase Admin SDK is not configured on the server."
    );
  }
  return getAuth(app).verifyIdToken(idToken, true);
}

export async function verifyFirebaseProjectConnection(): Promise<{
  ok: boolean;
  projectId: string | null;
  userCountSampled?: number;
  checkedAt: string;
  error?: string;
}> {
  const checkedAt = new Date().toISOString();
  const app = getFirebaseAdminApp();
  const status = getFirebaseMaskedStatus();

  if (!app || !status.configured) {
    return {
      ok: false,
      projectId: status.projectId,
      checkedAt,
      error:
        status.initError ||
        "Firebase Admin SDK credentials (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) are not configured in server/.env.",
    };
  }

  try {
    const result = await getAuth(app).listUsers(1);
    return {
      ok: true,
      projectId: status.projectId,
      userCountSampled: result.users.length,
      checkedAt,
    };
  } catch (err) {
    const rawMsg =
      err instanceof Error
        ? err.message
        : "Firebase Admin SDK failed to verify Identity Toolkit access.";
    const friendlyHint = rawMsg.includes(
      "There is no configuration corresponding to the provided identifier"
    )
      ? `${rawMsg} Open Firebase Console -> Build -> Authentication -> Get started, and enable Google / Email-Password providers.`
      : rawMsg;
    return {
      ok: false,
      projectId: status.projectId,
      checkedAt,
      error: friendlyHint,
    };
  }
}
