import type {
  BrandKit,
  Campaign,
  Client,
  ClientNote,
  MediaAsset,
  Post,
  SocialAccount,
  Task,
} from "@/types/socialpilot";
import { toIsoDateString } from "@/lib/formatters";

export const LEGACY_CLIENT_ID = "client_legacy_unassigned";

export function isClientScoped(scope: string): boolean {
  return Boolean(scope && scope !== "all");
}

export function assertValidClientId(
  clientId: string,
  clients: Client[]
): Client {
  const found = clients.find((c) => c.id === clientId);
  if (!found) {
    throw new Error(`Invalid client association (${clientId}). Select an existing client.`);
  }
  return found;
}

export function assertClientCompatibleCampaign(
  campaignId: string | undefined,
  clientId: string,
  campaigns: Campaign[]
): string | undefined {
  if (!campaignId) return undefined;
  const camp = campaigns.find((c) => c.id === campaignId);
  if (!camp || camp.clientId !== clientId) {
    throw new Error(
      "Selected campaign does not belong to the chosen client."
    );
  }
  return camp.id;
}

export function filterCompatibleMediaIds(
  mediaIds: string[],
  clientId: string,
  mediaAssets: MediaAsset[]
): string[] {
  return mediaIds.filter((id) => {
    const asset = mediaAssets.find((m) => m.id === id);
    if (!asset) return false;
    if (asset.ownershipScope === "workspace") return true;
    return asset.clientId === clientId;
  });
}

export function getPostsForScope(
  posts: Post[],
  clientScope: string
): Post[] {
  if (clientScope === "all") return posts;
  return posts.filter((p) => p.clientId === clientScope);
}

export function getAccountsForScope(
  accounts: SocialAccount[],
  clientScope: string
): SocialAccount[] {
  if (clientScope === "all") return accounts;
  return accounts.filter((a) => a.clientId === clientScope);
}

export function getCampaignsForScope(
  campaigns: Campaign[],
  clientScope: string
): Campaign[] {
  if (clientScope === "all") return campaigns;
  return campaigns.filter((c) => c.clientId === clientScope);
}

export function getTasksForScope(
  tasks: Task[],
  clientScope: string
): Task[] {
  if (clientScope === "all") return tasks;
  return tasks.filter((t) => t.clientId === clientScope);
}

export function getNotesForScope(
  notes: ClientNote[],
  clientScope: string
): ClientNote[] {
  if (clientScope === "all") return notes;
  return notes.filter((n) => n.clientId === clientScope);
}

export function getBrandKitForClient(
  brandKits: BrandKit[],
  clientId: string
): BrandKit | undefined {
  return brandKits.find((b) => b.clientId === clientId);
}

export function getMediaForScope<T extends MediaAsset>(
  assets: T[],
  scope: "all" | "workspace" | string,
  includeWorkspaceShared = true
): T[] {
  if (scope === "all") return assets;
  if (scope === "workspace") {
    return assets.filter((m) => m.ownershipScope === "workspace");
  }
  return assets.filter((m) =>
    includeWorkspaceShared
      ? m.ownershipScope === "workspace" || m.clientId === scope
      : m.ownershipScope === "client" && m.clientId === scope
  );
}

export function isTaskOverdue(task: Task, todayStr = toIsoDateString(new Date())): boolean {
  if (task.status === "Completed") return false;
  return task.dueDate < todayStr;
}

export function findRestrictedWordsInText(
  text: string,
  brandKit?: BrandKit
): string[] {
  if (!brandKit || brandKit.restrictedWords.length === 0) return [];
  const lower = text.toLowerCase();
  return brandKit.restrictedWords.filter((word) => {
    const clean = word.trim().toLowerCase();
    return clean.length > 0 && lower.includes(clean);
  });
}

export function getClientDeletionImpact(
  clientId: string,
  data: {
    accounts: SocialAccount[];
    posts: Post[];
    campaigns: Campaign[];
    tasks: Task[];
    mediaAssets: MediaAsset[];
    clientNotes: ClientNote[];
  }
) {
  return {
    accounts: data.accounts.filter((a) => a.clientId === clientId).length,
    posts: data.posts.filter((p) => p.clientId === clientId).length,
    campaigns: data.campaigns.filter((c) => c.clientId === clientId).length,
    tasks: data.tasks.filter((t) => t.clientId === clientId).length,
    mediaAssets: data.mediaAssets.filter(
      (m) => m.ownershipScope === "client" && m.clientId === clientId
    ).length,
    notes: data.clientNotes.filter((n) => n.clientId === clientId).length,
  };
}
