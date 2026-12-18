"use client";

import React from "react";
import {
  Camera,
  Share2,
  PlaySquare,
  Briefcase,
  Music2,
  Bookmark,
  AtSign,
  FlaskConical,
} from "lucide-react";
import { cn } from "cn";
import type {
  ApprovalStatus,
  CampaignStatus,
  Client,
  ClientStatus,
  ConnectionStatus,
  PlatformId,
  PostStatus,
  TaskPriority,
  TaskStatus,
} from "@/types/socialpilot";
import {
  APPROVAL_STYLES,
  CAMPAIGN_STATUS_STYLES,
  CLIENT_STATUS_STYLES,
  CONNECTION_STYLES,
  PLATFORM_MAP,
  STATUS_STYLES,
  TASK_PRIORITY_STYLES,
  TASK_STATUS_STYLES,
} from "@/lib/platforms";

export function PlatformIcon({
  platform,
  className = "size-4",
}: {
  platform: PlatformId;
  className?: string;
}) {
  switch (platform) {
    case "instagram":
      return <Camera className={className} />;
    case "facebook":
      return <Share2 className={className} />;
    case "youtube":
      return <PlaySquare className={className} />;
    case "linkedin":
      return <Briefcase className={className} />;
    case "tiktok":
      return <Music2 className={className} />;
    case "pinterest":
      return <Bookmark className={className} />;
    case "x":
      return <AtSign className={className} />;
  }
}

export function PlatformBadge({
  platform,
  compact = false,
  className,
}: {
  platform: PlatformId;
  compact?: boolean;
  className?: string;
}) {
  const meta = PLATFORM_MAP[platform];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] px-2 py-0.5 text-xs font-medium text-[#272727]",
        compact && "px-1.5 py-0.5 text-[11px]",
        className
      )}
    >
      <PlatformIcon platform={platform} className={compact ? "size-3" : "size-3.5"} />
      <span>{compact ? meta.shortName : meta.name}</span>
    </span>
  );
}

export function StatusBadge({
  status,
  className,
}: {
  status: PostStatus;
  className?: string;
}) {
  const s = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium",
        className
      )}
      style={{
        backgroundColor: s.bg,
        color: s.text,
        borderColor: s.border,
      }}
    >
      <span
        className="size-1.5 rounded-full"
        style={{ backgroundColor: s.dot }}
      />
      <span>{status}</span>
    </span>
  );
}

export function ApprovalBadge({
  status,
  className,
}: {
  status: ApprovalStatus;
  className?: string;
}) {
  const s = APPROVAL_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium",
        className
      )}
      style={{
        backgroundColor: s.bg,
        color: s.text,
        borderColor: s.border,
      }}
    >
      {status}
    </span>
  );
}

export function ClientStatusBadge({
  status,
  className,
}: {
  status: ClientStatus;
  className?: string;
}) {
  const s = CLIENT_STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium",
        className
      )}
      style={{
        backgroundColor: s.bg,
        color: s.text,
        borderColor: s.border,
      }}
    >
      {status}
    </span>
  );
}

export function CampaignStatusBadge({
  status,
  className,
}: {
  status: CampaignStatus;
  className?: string;
}) {
  const s = CAMPAIGN_STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium",
        className
      )}
      style={{
        backgroundColor: s.bg,
        color: s.text,
        borderColor: s.border,
      }}
    >
      {status}
    </span>
  );
}

export function TaskPriorityBadge({
  priority,
  className,
}: {
  priority: TaskPriority;
  className?: string;
}) {
  const s = TASK_PRIORITY_STYLES[priority];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium",
        className
      )}
      style={{
        backgroundColor: s.bg,
        color: s.text,
        borderColor: s.border,
      }}
    >
      {priority}
    </span>
  );
}

export function TaskStatusBadge({
  status,
  className,
}: {
  status: TaskStatus;
  className?: string;
}) {
  const s = TASK_STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium",
        className
      )}
      style={{
        backgroundColor: s.bg,
        color: s.text,
        borderColor: s.border,
      }}
    >
      {status}
    </span>
  );
}

export function ConnectionStatusBadge({
  status,
  className,
}: {
  status: ConnectionStatus;
  className?: string;
}) {
  const s = CONNECTION_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium",
        className
      )}
      style={{
        backgroundColor: s.bg,
        color: s.text,
        borderColor: s.border,
      }}
    >
      {status}
    </span>
  );
}

export function ClientAvatar({
  client,
  size = "md",
  className,
}: {
  client?: Pick<Client, "brandName" | "logoText" | "brandColor" | "logoImageUrl">;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClass =
    size === "xs"
      ? "size-5 text-[9px] rounded"
      : size === "sm"
      ? "size-7 text-[11px] rounded-md"
      : size === "lg"
      ? "size-11 text-sm rounded-lg"
      : "size-8 text-xs rounded-md";

  if (!client) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center border border-[#E8E5DE] bg-[#F3F1EC] font-semibold text-[#272727]",
          sizeClass,
          className
        )}
      >
        CB
      </span>
    );
  }

  if (client.logoImageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={client.logoImageUrl}
        alt={client.brandName}
        className={cn("shrink-0 object-cover border border-[#E8E5DE]", sizeClass, className)}
      />
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center border border-[#E8E5DE] bg-[#F3F1EC] font-semibold text-[#272727]",
        sizeClass,
        className
      )}
    >
      {client.logoText || client.brandName.slice(0, 2).toUpperCase()}
    </span>
  );
}

export function DemoBadge({
  label = "Simulated Data",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-[#E6DAC5] bg-[#F1E8D9] px-2 py-0.5 text-[11px] font-medium text-[#806746]",
        className
      )}
    >
      <FlaskConical className="size-3 text-[#806746]" />
      <span>{label}</span>
    </span>
  );
}
