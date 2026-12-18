export type UserRole = "Super Admin" | "Team Member" | "Client";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  authProvider?: "local" | "firebase";
  firebaseLinked?: boolean;
  assignedClientIds: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export const SESSION_COOKIE_NAME = "flowdesk_session";
export const SESSION_DURATION_SHORT_SEC = 60 * 60 * 12; // 12 hours
export const SESSION_DURATION_REMEMBER_SEC = 60 * 60 * 24 * 30; // 30 days
export const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000; // 15 minutes

export const PUBLIC_PAGE_PATHS = [
  "/login",
  "/forgot-password",
  "/reset-password",
] as const;

export const PUBLIC_API_PATHS = [
  "/api/auth/login",
  "/api/auth/logout",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/auth/session",
] as const;

export function getDefaultRouteForRole(role: UserRole): string {
  return role === "Client" ? "/portal" : "/";
}

export function isPathPermittedForRole(pathname: string, role: UserRole): boolean {
  if (role === "Client") {
    return (
      pathname === "/portal" ||
      pathname.startsWith("/portal/") ||
      pathname === "/account" ||
      pathname.startsWith("/account/")
    );
  }

  if (pathname === "/portal" || pathname.startsWith("/portal/")) {
    return role === "Super Admin";
  }

  return true;
}
