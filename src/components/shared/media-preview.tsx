"use client";

import React from "react";
import type { MediaAssetWithUrl } from "@/lib/storage/media-db";

export function MediaPreview({
  asset,
  className = "h-28 w-full object-cover",
  controls = false,
}: {
  asset: MediaAssetWithUrl;
  className?: string;
  controls?: boolean;
}) {
  if (asset.mediaType === "video") {
    return (
      <video
        src={asset.objectUrl}
        controls={controls}
        className={className}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={asset.objectUrl} alt={asset.name} className={className} />
  );
}
