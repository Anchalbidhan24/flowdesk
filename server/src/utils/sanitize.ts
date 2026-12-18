import type { UserRole } from "../models/User.js";

export function sanitizeClientForRole(
  client: Record<string, unknown>,
  role: UserRole
) {
  if (role !== "Client") return client;
  return {
    ...client,
    internalNotes: "",
  };
}

export function sanitizePostForRole(
  post: Record<string, unknown>,
  role: UserRole
) {
  if (role !== "Client") return post;
  return {
    ...post,
    notes: undefined,
    assignee: undefined,
  };
}
