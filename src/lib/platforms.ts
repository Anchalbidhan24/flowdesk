import type {
  ApprovalStatus,
  CampaignStatus,
  ClientStatus,
  ConnectionStatus,
  PlatformId,
  PostStatus,
  TaskPriority,
  TaskStatus,
} from "@/types/socialpilot";

export interface PlatformMetadata {
  id: PlatformId;
  name: string;
  shortName: string;
  charLimit: number;
  hashtagRecommendation: string;
  softBg: string;
  softText: string;
  softBorder: string;
  accentHex: string;
  officialApiName: string;
  oauthRequiredNote: string;
}

export const PLATFORM_LIST: PlatformMetadata[] = [
  {
    id: "instagram",
    name: "Instagram",
    shortName: "IG",
    charLimit: 2200,
    hashtagRecommendation: "5–10 relevant hashtags",
    softBg: "#EFEEE9",
    softText: "#272727",
    softBorder: "#E8E5DE",
    accentHex: "#272727",
    officialApiName: "Meta Instagram Graph API",
    oauthRequiredNote: "Requires Instagram Business/Creator account + Meta App OAuth.",
  },
  {
    id: "facebook",
    name: "Facebook",
    shortName: "FB",
    charLimit: 63206,
    hashtagRecommendation: "1–3 focused hashtags",
    softBg: "#EFEEE9",
    softText: "#272727",
    softBorder: "#E8E5DE",
    accentHex: "#686761",
    officialApiName: "Meta Pages API",
    oauthRequiredNote: "Requires Facebook Page permissions via server-side OAuth 2.0.",
  },
  {
    id: "youtube",
    name: "YouTube",
    shortName: "YT",
    charLimit: 5000,
    hashtagRecommendation: "3–5 descriptive tags",
    softBg: "#EFEEE9",
    softText: "#272727",
    softBorder: "#E8E5DE",
    accentHex: "#53664D",
    officialApiName: "YouTube Data API v3",
    oauthRequiredNote: "Requires Google Cloud OAuth 2.0 & YouTube upload scope.",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    shortName: "IN",
    charLimit: 3000,
    hashtagRecommendation: "3–5 industry hashtags",
    softBg: "#EFEEE9",
    softText: "#272727",
    softBorder: "#E8E5DE",
    accentHex: "#786494",
    officialApiName: "LinkedIn Community Management API",
    oauthRequiredNote: "Requires LinkedIn Developer App + OAuth member/org scopes.",
  },
  {
    id: "tiktok",
    name: "TikTok",
    shortName: "TT",
    charLimit: 2200,
    hashtagRecommendation: "3–6 niche hashtags",
    softBg: "#EFEEE9",
    softText: "#272727",
    softBorder: "#E8E5DE",
    accentHex: "#806746",
    officialApiName: "TikTok Content Posting API",
    oauthRequiredNote: "Requires TikTok Developer Portal review + OAuth PKCE.",
  },
  {
    id: "pinterest",
    name: "Pinterest",
    shortName: "PIN",
    charLimit: 500,
    hashtagRecommendation: "Keywords in description",
    softBg: "#EFEEE9",
    softText: "#272727",
    softBorder: "#E8E5DE",
    accentHex: "#A65F75",
    officialApiName: "Pinterest API v5",
    oauthRequiredNote: "Requires Pinterest App OAuth with pins:write scope.",
  },
  {
    id: "x",
    name: "X",
    shortName: "X",
    charLimit: 280,
    hashtagRecommendation: "1–2 concise hashtags",
    softBg: "#EFEEE9",
    softText: "#272727",
    softBorder: "#E8E5DE",
    accentHex: "#8B8982",
    officialApiName: "X API v2",
    oauthRequiredNote: "Requires X Developer OAuth 2.0 PKCE with tweet.write scope.",
  },
];

export const PLATFORM_MAP: Record<PlatformId, PlatformMetadata> = Object.fromEntries(
  PLATFORM_LIST.map((p) => [p.id, p])
) as Record<PlatformId, PlatformMetadata>;

export const STATUS_STYLES: Record<
  PostStatus,
  { bg: string; text: string; border: string; dot: string }
> = {
  Draft: {
    bg: "#F8F7F4",
    text: "#686761",
    border: "#E8E5DE",
    dot: "#8B8982",
  },
  Scheduled: {
    bg: "#F1E8D9",
    text: "#806746",
    border: "#E6DAC5",
    dot: "#806746",
  },
  Published: {
    bg: "#E4EBDD",
    text: "#53664D",
    border: "#D3DEC8",
    dot: "#53664D",
  },
  Failed: {
    bg: "#F4E2E6",
    text: "#A65F75",
    border: "#E8CDD3",
    dot: "#A65F75",
  },
};

export const APPROVAL_STYLES: Record<
  ApprovalStatus,
  { bg: string; text: string; border: string }
> = {
  "Not Submitted": {
    bg: "#F8F7F4",
    text: "#686761",
    border: "#E8E5DE",
  },
  "Pending Review": {
    bg: "#F1E8D9",
    text: "#806746",
    border: "#E6DAC5",
  },
  Approved: {
    bg: "#E4EBDD",
    text: "#53664D",
    border: "#D3DEC8",
  },
  "Changes Requested": {
    bg: "#F4E2E6",
    text: "#A65F75",
    border: "#E8CDD3",
  },
  Rejected: {
    bg: "#F4E2E6",
    text: "#A65F75",
    border: "#E8CDD3",
  },
};

export const CLIENT_STATUS_STYLES: Record<
  ClientStatus,
  { bg: string; text: string; border: string }
> = {
  Lead: { bg: "#F1E8D9", text: "#806746", border: "#E6DAC5" },
  Onboarding: { bg: "#EAE5F4", text: "#786494", border: "#DCD3EC" },
  Active: { bg: "#E4EBDD", text: "#53664D", border: "#D3DEC8" },
  Paused: { bg: "#F8F7F4", text: "#686761", border: "#E8E5DE" },
  Completed: { bg: "#EFEEE9", text: "#686761", border: "#E8E5DE" },
};

export const CAMPAIGN_STATUS_STYLES: Record<
  CampaignStatus,
  { bg: string; text: string; border: string }
> = {
  Planning: { bg: "#F1E8D9", text: "#806746", border: "#E6DAC5" },
  Active: { bg: "#EAE5F4", text: "#786494", border: "#DCD3EC" },
  Paused: { bg: "#F8F7F4", text: "#686761", border: "#E8E5DE" },
  Completed: { bg: "#E4EBDD", text: "#53664D", border: "#D3DEC8" },
};

export const TASK_PRIORITY_STYLES: Record<
  TaskPriority,
  { bg: string; text: string; border: string }
> = {
  Low: { bg: "#F8F7F4", text: "#8B8982", border: "#E8E5DE" },
  Medium: { bg: "#F8F7F4", text: "#686761", border: "#E8E5DE" },
  High: { bg: "#FFFFFF", text: "#A65F75", border: "#E8CDD3" },
  Urgent: { bg: "#F4E2E6", text: "#A65F75", border: "#E8CDD3" },
};

export const TASK_STATUS_STYLES: Record<
  TaskStatus,
  { bg: string; text: string; border: string }
> = {
  "To Do": { bg: "#F8F7F4", text: "#686761", border: "#E8E5DE" },
  "In Progress": { bg: "#F1E8D9", text: "#806746", border: "#E6DAC5" },
  Waiting: { bg: "#F8F7F4", text: "#806746", border: "#E8E5DE" },
  Completed: { bg: "#E4EBDD", text: "#53664D", border: "#D3DEC8" },
};

export const CONNECTION_STYLES: Record<
  ConnectionStatus,
  { bg: string; text: string; border: string }
> = {
  "Demo Connected": {
    bg: "#E4EBDD",
    text: "#53664D",
    border: "#D3DEC8",
  },
  "Needs Attention": {
    bg: "#F4E2E6",
    text: "#A65F75",
    border: "#E8CDD3",
  },
  Disconnected: {
    bg: "#F8F7F4",
    text: "#686761",
    border: "#E8E5DE",
  },
};
