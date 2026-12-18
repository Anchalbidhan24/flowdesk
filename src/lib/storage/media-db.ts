import type { MediaAsset, MediaOwnershipScope } from "@/types/socialpilot";
import { createId } from "@/lib/formatters";

// Preserved IndexedDB name so existing uploaded media assets are never lost
const DB_NAME = "socialpilot_studio_media";
const DB_VERSION = 1;
const STORE_NAME = "assets";

export const MAX_MEDIA_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export const SUPPORTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
];

export const SUPPORTED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
];

export const ALL_SUPPORTED_MEDIA_TYPES = [
  ...SUPPORTED_IMAGE_TYPES,
  ...SUPPORTED_VIDEO_TYPES,
];

interface StoredMediaRecord extends MediaAsset {
  blob: Blob;
}

export interface MediaAssetWithUrl extends MediaAsset {
  objectUrl: string;
}

export interface MediaUploadOptions {
  ownershipScope: MediaOwnershipScope;
  clientId?: string;
  tags?: string[];
  campaignId?: string;
  description?: string;
}

export function buildSampleSvgDataUrl(asset: MediaAsset): string {
  const safeBadge = (asset.placeholderLabel || asset.name).replace(/[<>&"]/g, "");
  const safeSub = (asset.description || "Flowdesk Sample Asset").replace(/[<>&"]/g, "");
  const bgHex = asset.placeholderColor || "#F1E8D9";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" rx="24" fill="${bgHex}" /><rect x="64" y="80" width="240" height="36" rx="18" fill="#272727" fill-opacity="0.08" /><text x="184" y="103" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="600" fill="#272727">SAMPLE PREVIEW</text><text x="64" y="280" font-family="Inter, system-ui, sans-serif" font-size="30" font-weight="700" fill="#272727">${safeBadge}</text><text x="64" y="330" font-family="Inter, system-ui, sans-serif" font-size="18" font-weight="500" fill="#686761">${safeSub}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function toMediaAssetWithUrl(asset: MediaAsset): MediaAssetWithUrl {
  return {
    ...asset,
    objectUrl: asset.url && asset.url.trim() ? asset.url : buildSampleSvgDataUrl(asset),
  };
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB is not supported in this browser."));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open media IndexedDB."));
  });
}

function buildPastelSvgBlob(
  badge: string,
  label: string,
  subtitle: string,
  bgHex: string,
  accentHex: string
): Blob {
  const safeBadge = badge.replace(/[<>&"]/g, "");
  const safeLabel = label.replace(/[<>&"]/g, "");
  const safeSub = subtitle.replace(/[<>&"]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bgHex}" />
      <stop offset="100%" stop-color="#FFFFFF" />
    </linearGradient>
  </defs>
  <rect width="800" height="600" rx="32" fill="url(#g)" />
  <circle cx="650" cy="120" r="110" fill="${accentHex}" fill-opacity="0.18" />
  <circle cx="140" cy="490" r="140" fill="${accentHex}" fill-opacity="0.14" />
  <rect x="72" y="84" width="220" height="36" rx="18" fill="${accentHex}" fill-opacity="0.18" />
  <text x="182" y="107" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="600" fill="#51416B">${safeBadge}</text>
  <text x="72" y="290" font-family="Inter, system-ui, sans-serif" font-size="38" font-weight="700" fill="#35313D">${safeLabel}</text>
  <text x="72" y="340" font-family="Inter, system-ui, sans-serif" font-size="21" font-weight="500" fill="#77717F">${safeSub}</text>
  <rect x="72" y="420" width="220" height="52" rx="16" fill="${accentHex}" />
  <text x="182" y="452" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="16" font-weight="600" fill="#FFFFFF">Flowdesk</text>
</svg>`;
  return new Blob([svg], { type: "image/svg+xml" });
}

export interface SampleSeedMediaDef {
  id: string;
  name: string;
  badge: string;
  subtitle: string;
  bgHex: string;
  accentHex: string;
  createdAt: string;
  ownershipScope: MediaOwnershipScope;
  clientId?: string;
  campaignId?: string;
  tags: string[];
  description: string;
}

export const SAMPLE_MEDIA_DEFS: SampleSeedMediaDef[] = [
  {
    id: "media_skin_serum",
    name: "lumiere-ceramide-serum.svg",
    badge: "LUMIÈRE BOTANICS",
    subtitle: "Refillable Dew Serum Storyboard",
    bgHex: "#FFE8EF",
    accentHex: "#E06B98",
    createdAt: "2026-12-01T09:30:00.000Z",
    ownershipScope: "client",
    clientId: "client_skincare",
    campaignId: "camp_skin_winter",
    tags: ["serum", "winter", "carousel"],
    description: "Primary pastel carousel cover for Lumière Botanics winter launch.",
  },
  {
    id: "media_skin_texture",
    name: "lumiere-rosehip-texture.svg",
    badge: "LUMIÈRE BOTANICS",
    subtitle: "Botanical Texture Reel Cover",
    bgHex: "#F4EEFF",
    accentHex: "#9273E8",
    createdAt: "2026-12-02T10:00:00.000Z",
    ownershipScope: "client",
    clientId: "client_skincare",
    campaignId: "camp_skin_winter",
    tags: ["reel", "texture", "skincare"],
    description: "Short-form reel cover frame for barrier balm & oil serum.",
  },
  {
    id: "media_rest_brunch",
    name: "saffron-cedar-brunch.svg",
    badge: "SAFFRON & CEDAR",
    subtitle: "Sunday Courtyard Flatbread Feature",
    bgHex: "#FFF2D9",
    accentHex: "#DDA032",
    createdAt: "2026-12-02T12:15:00.000Z",
    ownershipScope: "client",
    clientId: "client_restaurant",
    campaignId: "camp_rest_brunch",
    tags: ["brunch", "menu", "hospitality"],
    description: "Weekend brunch promo graphic with reservation CTA framing.",
  },
  {
    id: "media_fit_studio",
    name: "pulse-flow-reformer.svg",
    badge: "PULSE & FLOW STUDIO",
    subtitle: "21-Day Mindful Movement Reset",
    bgHex: "#DDF5E8",
    accentHex: "#3F9E78",
    createdAt: "2026-12-03T08:45:00.000Z",
    ownershipScope: "client",
    clientId: "client_fitness",
    campaignId: "camp_fit_reset",
    tags: ["pilates", "mobility", "reset"],
    description: "Calm reformer Pilates studio launch visual.",
  },
  {
    id: "media_edu_card",
    name: "brightpath-ux-checklist.svg",
    badge: "BRIGHTPATH ACADEMY",
    subtitle: "Cohort #14 Portfolio Checklist",
    bgHex: "#E4EEFF",
    accentHex: "#5B86E5",
    createdAt: "2026-12-03T11:20:00.000Z",
    ownershipScope: "client",
    clientId: "client_education",
    campaignId: "camp_edu_cohort",
    tags: ["ux", "cohort", "linkedin"],
    description: "LinkedIn & YouTube slide cover for UX portfolio checklist.",
  },
  {
    id: "media_workspace_template",
    name: "flowdesk-grid-guide.svg",
    badge: "WORKSPACE SHARED",
    subtitle: "Shared Agency Moodboard Template",
    bgHex: "#EAE5F4",
    accentHex: "#272727",
    createdAt: "2026-12-04T09:00:00.000Z",
    ownershipScope: "workspace",
    tags: ["template", "shared", "agency"],
    description: "Reusable Flowdesk agency layout guide available across all clients.",
  },
];

function normalizeMediaRecord(raw: StoredMediaRecord): StoredMediaRecord {
  return {
    ...raw,
    ownershipScope: raw.ownershipScope ?? "workspace",
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    description: raw.description ?? "",
  };
}

export async function listMediaAssets(): Promise<MediaAssetWithUrl[]> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();

    req.onsuccess = () => {
      const records = ((req.result as StoredMediaRecord[]) || []).map(
        normalizeMediaRecord
      );
      const mapped: MediaAssetWithUrl[] = records
        .map(({ blob, ...meta }) => ({
          ...meta,
          objectUrl: URL.createObjectURL(blob),
        }))
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      resolve(mapped);
    };
    req.onerror = () =>
      reject(req.error ?? new Error("Failed to read media assets."));
  });
}

export async function seedSampleMediaIfEmpty(forceReset = false): Promise<void> {
  const db = await openMediaDb();

  if (forceReset) {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  const existingIds = await new Promise<Set<string>>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const keysReq = tx.objectStore(STORE_NAME).getAllKeys();
    keysReq.onsuccess = () =>
      resolve(new Set((keysReq.result as string[]) ?? []));
    keysReq.onerror = () => reject(keysReq.error);
  });

  // Seed missing client-scoped demo placeholders cleanly without overwriting user files
  const missingSamples = SAMPLE_MEDIA_DEFS.filter(
    (item) => forceReset || !existingIds.has(item.id)
  );
  if (missingSamples.length === 0) return;

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);

    for (const item of missingSamples) {
      const title = item.name.replace(/\.svg$/, "").replace(/-/g, " ");
      const blob = buildPastelSvgBlob(
        item.badge,
        title.charAt(0).toUpperCase() + title.slice(1),
        item.subtitle,
        item.bgHex,
        item.accentHex
      );
      const record: StoredMediaRecord = {
        id: item.id,
        name: item.name,
        mimeType: "image/svg+xml",
        mediaType: "image",
        sizeBytes: blob.size,
        width: 800,
        height: 600,
        createdAt: item.createdAt,
        isSamplePlaceholder: true,
        placeholderColor: item.bgHex,
        placeholderLabel: item.subtitle,
        ownershipScope: item.ownershipScope,
        clientId: item.clientId,
        campaignId: item.campaignId,
        tags: item.tags,
        description: item.description,
        blob,
      };
      store.put(record);
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function readImageDimensions(
  file: Blob
): Promise<{ width?: number; height?: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({});
    };
    img.src = url;
  });
}

async function readVideoMetadata(
  file: Blob
): Promise<{ width?: number; height?: number; durationSeconds?: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve({
        width: video.videoWidth || undefined,
        height: video.videoHeight || undefined,
        durationSeconds: Number.isFinite(video.duration)
          ? Math.round(video.duration)
          : undefined,
      });
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({});
    };
    video.src = url;
  });
}

export function validateMediaFile(file: File): string | null {
  if (!ALL_SUPPORTED_MEDIA_TYPES.includes(file.type)) {
    return `Unsupported file type "${file.type || file.name}". Upload JPG, PNG, WebP, GIF, SVG, MP4, WebM, or MOV.`;
  }
  if (file.size > MAX_MEDIA_SIZE_BYTES) {
    return `"${file.name}" exceeds the 25 MB local browser storage limit.`;
  }
  return null;
}

export async function saveMediaFile(
  file: File,
  options: MediaUploadOptions = { ownershipScope: "workspace" }
): Promise<MediaAssetWithUrl> {
  const error = validateMediaFile(file);
  if (error) {
    throw new Error(error);
  }

  const isVideo = SUPPORTED_VIDEO_TYPES.includes(file.type);
  const metadata: {
    width?: number;
    height?: number;
    durationSeconds?: number;
  } = isVideo
    ? await readVideoMetadata(file)
    : await readImageDimensions(file);

  const asset: MediaAsset = {
    id: createId("media"),
    name: file.name,
    mimeType: file.type,
    mediaType: isVideo ? "video" : "image",
    sizeBytes: file.size,
    width: metadata.width,
    height: metadata.height,
    durationSeconds: metadata.durationSeconds,
    createdAt: new Date().toISOString(),
    isSamplePlaceholder: false,
    ownershipScope: options.ownershipScope,
    clientId:
      options.ownershipScope === "client" ? options.clientId : undefined,
    tags: options.tags ?? [],
    campaignId: options.campaignId,
    description: options.description ?? "",
  };

  const db = await openMediaDb();
  const record: StoredMediaRecord = { ...asset, blob: file };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error("Failed to save media to IndexedDB."));
  });

  return {
    ...asset,
    objectUrl: URL.createObjectURL(file),
  };
}

export async function updateMediaMetadata(
  id: string,
  patch: Partial<
    Pick<
      MediaAsset,
      "ownershipScope" | "clientId" | "tags" | "campaignId" | "description"
    >
  >
): Promise<void> {
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const existing = getReq.result as StoredMediaRecord | undefined;
      if (!existing) {
        resolve();
        return;
      }
      store.put({
        ...existing,
        ...patch,
        clientId:
          (patch.ownershipScope ?? existing.ownershipScope) === "workspace"
            ? undefined
            : patch.clientId ?? existing.clientId,
      });
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getMediaBlob(id: string): Promise<Blob | null> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => {
      const rec = req.result as StoredMediaRecord | undefined;
      resolve(rec?.blob ?? null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteMediaAsset(id: string): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Failed to delete media."));
  });
}
