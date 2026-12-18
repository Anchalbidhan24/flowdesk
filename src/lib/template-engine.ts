import type {
  BrandKit,
  Campaign,
  Client,
  PlatformId,
} from "@/types/socialpilot";
import { PLATFORM_MAP } from "@/lib/platforms";
import { toIsoDateString } from "@/lib/formatters";

export interface TemplateVariableSpec {
  key: string;
  label: string;
  description: string;
  required?: boolean;
}

export const SUPPORTED_TEMPLATE_VARIABLES: TemplateVariableSpec[] = [
  {
    key: "client_name",
    label: "Client Contact / Name",
    description: "Client contact or brand owner name",
  },
  {
    key: "brand_name",
    label: "Brand Name",
    description: "Selected client's brand name",
    required: true,
  },
  {
    key: "platform",
    label: "Primary Platform",
    description: "Target social channel name",
  },
  {
    key: "campaign_name",
    label: "Campaign Name",
    description: "Associated campaign name",
  },
  {
    key: "target_audience",
    label: "Target Audience",
    description: "Audience from client Brand Kit",
  },
  {
    key: "brand_tone",
    label: "Brand Tone / Voice",
    description: "Brand voice from client Brand Kit",
  },
  {
    key: "call_to_action",
    label: "Call to Action",
    description: "Preferred CTA from Brand Kit or template",
  },
  {
    key: "scheduled_date",
    label: "Target Date",
    description: "Planned publishing date (YYYY-MM-DD)",
  },
  {
    key: "hook",
    label: "Hook",
    description: "Opening scroll-stopping line",
  },
  {
    key: "problem",
    label: "Problem",
    description: "Audience pain point or tension",
  },
  {
    key: "main_content",
    label: "Main Content",
    description: "Core lesson, steps, or story",
  },
  {
    key: "benefits",
    label: "Benefits",
    description: "Key value or transformation",
  },
  {
    key: "proof_points",
    label: "Proof Points",
    description: "Social proof, example, or evidence",
  },
];

export function extractTemplateVariables(texts: (string | undefined)[]): string[] {
  const found = new Set<string>();
  const regex = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
  for (const text of texts) {
    if (!text) continue;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      found.add(match[1]);
    }
  }
  return Array.from(found);
}

export function buildDefaultVariableValues(params: {
  client?: Client;
  brandKit?: BrandKit;
  campaign?: Campaign;
  platform?: PlatformId;
  scheduledDate?: string;
  templateDefaults?: {
    hook?: string;
    problem?: string;
    mainContent?: string;
    benefits?: string;
    proofPoints?: string;
    cta?: string;
  };
}): Record<string, string> {
  const { client, brandKit, campaign, platform, scheduledDate, templateDefaults } =
    params;
  return {
    client_name: client?.contactName ?? "",
    brand_name: client?.brandName ?? "",
    platform: platform ? PLATFORM_MAP[platform].name : "",
    campaign_name: campaign?.name ?? "",
    target_audience:
      campaign?.targetAudience || brandKit?.targetAudience || "",
    brand_tone: brandKit?.brandVoice ?? "",
    call_to_action: templateDefaults?.cta || brandKit?.preferredCta || "",
    scheduled_date: scheduledDate || toIsoDateString(new Date()),
    hook: templateDefaults?.hook ?? "",
    problem: templateDefaults?.problem ?? "",
    main_content: templateDefaults?.mainContent ?? "",
    benefits: templateDefaults?.benefits ?? "",
    proof_points: templateDefaults?.proofPoints ?? "",
  };
}

/**
 * Safely replaces {{variable}} placeholders using supplied values.
 * Leaves missing variables clearly flagged and untouched (never silently inventing values).
 */
export function resolveTemplateText(
  rawText: string,
  values: Record<string, string>
): { resolved: string; missingKeys: string[] } {
  const missing = new Set<string>();
  const resolved = rawText.replace(
    /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g,
    (fullMatch, key: string) => {
      const val = values[key]?.trim();
      if (!val) {
        missing.add(key);
        return fullMatch;
      }
      return val;
    }
  );
  return { resolved, missingKeys: Array.from(missing) };
}
