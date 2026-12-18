import type { UserRole } from "./constants";

export interface SignedSessionPayload {
  sid: string;
  uid: string;
  role: UserRole;
  exp: number; // Unix seconds
}

function getSigningSecret(): string {
  const secret =
    process.env.JWT_SECRET?.trim() || process.env.AUTH_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET / AUTH_SECRET environment variable must be configured.");
  }
  return "flowdesk-dev-fallback-secret-change-in-env-local";
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded =
    input.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (input.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSessionToken(
  payload: SignedSessionPayload
): Promise<string> {
  const encoder = new TextEncoder();
  const headerB64 = bytesToBase64Url(
    encoder.encode(JSON.stringify({ alg: "HS256", typ: "JWT" }))
  );
  const payloadB64 = bytesToBase64Url(
    encoder.encode(
      JSON.stringify({
        sid: payload.sid,
        sub: payload.uid,
        role: payload.role,
        exp: payload.exp,
      })
    )
  );
  const signingInput = `${headerB64}.${payloadB64}`;
  const key = await importHmacKey(getSigningSecret());
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(signingInput)
  );
  const sigB64 = bytesToBase64Url(new Uint8Array(sigBuf));
  return `${signingInput}.${sigB64}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SignedSessionPayload | null> {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  try {
    const encoder = new TextEncoder();
    const key = await importHmacKey(getSigningSecret());
    const sigBytes = base64UrlToBytes(sigB64);
    const sigBuffer = new ArrayBuffer(sigBytes.byteLength);
    new Uint8Array(sigBuffer).set(sigBytes);
    const signingInput = `${headerB64}.${payloadB64}`;
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBuffer,
      encoder.encode(signingInput)
    );
    if (!valid) return null;

    const payloadJson = new TextDecoder().decode(base64UrlToBytes(payloadB64));
    const parsed = JSON.parse(payloadJson) as {
      sid?: unknown;
      sub?: unknown;
      uid?: unknown;
      role?: unknown;
      exp?: unknown;
    };
    const userId = typeof parsed.sub === "string" ? parsed.sub : parsed.uid;
    if (
      typeof parsed.sid !== "string" ||
      typeof userId !== "string" ||
      (parsed.role !== "Super Admin" &&
        parsed.role !== "Team Member" &&
        parsed.role !== "Client") ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (parsed.exp <= nowSec) return null;

    return {
      sid: parsed.sid,
      uid: userId,
      role: parsed.role,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}
