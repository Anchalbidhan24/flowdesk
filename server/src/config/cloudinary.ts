import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { env } from "./env.js";

let configured = false;

function ensureCloudinaryConfigured() {
  if (!env.cloudinary.configured) return false;
  if (!configured) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true,
    });
    configured = true;
  }
  return true;
}

export interface StoredMediaOutput {
  storageProvider: "cloudinary" | "local-fallback";
  url: string;
  publicId?: string;
  localFilename?: string;
}

export async function uploadMediaAsset(params: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  mediaType: "image" | "video";
  folderSegment: string;
}): Promise<StoredMediaOutput> {
  if (ensureCloudinaryConfigured()) {
    const folder = `flowdesk/${params.folderSegment.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
    const result = await new Promise<{
      secure_url: string;
      public_id: string;
    }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: params.mediaType === "video" ? "video" : "image",
          use_filename: true,
          unique_filename: true,
        },
        (error, uploaded) => {
          if (error || !uploaded) {
            reject(error ?? new Error("Cloudinary upload failed."));
            return;
          }
          resolve({
            secure_url: uploaded.secure_url,
            public_id: uploaded.public_id,
          });
        }
      );
      stream.end(params.buffer);
    });

    return {
      storageProvider: "cloudinary",
      url: result.secure_url,
      publicId: result.public_id,
    };
  }

  fs.mkdirSync(env.uploadDir, { recursive: true });
  const ext = path.extname(params.originalName).replace(/[^a-zA-Z0-9.]/g, "") || ".bin";
  const filename = `${Date.now()}_${crypto.randomBytes(8).toString("hex")}${ext}`;
  const fullPath = path.join(env.uploadDir, filename);
  await fs.promises.writeFile(fullPath, params.buffer);

  return {
    storageProvider: "local-fallback",
    url: `/api/v1/media/file/${encodeURIComponent(filename)}`,
    localFilename: filename,
  };
}

export async function deleteStoredMedia(asset: {
  storageProvider?: string;
  publicId?: string;
  localFilename?: string;
  mediaType?: "image" | "video";
}): Promise<void> {
  if (asset.storageProvider === "cloudinary" && asset.publicId && ensureCloudinaryConfigured()) {
    try {
      await cloudinary.uploader.destroy(asset.publicId, {
        resource_type: asset.mediaType === "video" ? "video" : "image",
      });
    } catch (err) {
      console.warn("[flowdesk-server] Cloudinary delete warning:", err);
    }
    return;
  }

  if (asset.localFilename) {
    const safeName = path.basename(asset.localFilename);
    const fullPath = path.join(env.uploadDir, safeName);
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath).catch(() => {});
    }
  }
}
