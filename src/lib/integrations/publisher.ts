import type { PlatformId, Post } from "@/types/socialpilot";
import { PLATFORM_MAP } from "@/lib/platforms";

export interface PublishAttemptResult {
  mode: "demo-local" | "official-api";
  ok: boolean;
  summary: string;
  perPlatform: {
    platform: PlatformId;
    status: "demo-simulated" | "requires-oauth" | "published";
    message: string;
  }[];
  timestamp: string;
}

/**
 * Clean integration boundary for social publishing.
 *
 * Official publishing requires server-side Route Handlers (e.g. /api/oauth/[platform],
 * /api/publish) with OAuth 2.0 tokens stored in encrypted server-side storage or HTTP-only
 * sessions—never inside browser localStorage.
 *
 * Until official credentials are configured on the server, Flowdesk executes a
 * transparent local demo simulation or manual handoff workflow.
 */
export interface SocialPublisherService {
  isOfficialApiConfigured(platform: PlatformId): boolean;
  publishPost(post: Post): Promise<PublishAttemptResult>;
}

class LocalDemoPublisherService implements SocialPublisherService {
  isOfficialApiConfigured(): boolean {
    return false;
  }

  async publishPost(post: Post): Promise<PublishAttemptResult> {
    await new Promise((resolve) => setTimeout(resolve, 450));

    const perPlatform = post.platforms.map((platform) => {
      const meta = PLATFORM_MAP[platform];
      return {
        platform,
        status: "demo-simulated" as const,
        message: `${meta.name}: Local demo publish recorded. Configure ${meta.officialApiName} on the server for live publishing.`,
      };
    });

    return {
      mode: "demo-local",
      ok: true,
      summary:
        "Recorded as Published (Demo Mode). No external social platform API was called — use Copy Caption & Download Media to post manually.",
      perPlatform,
      timestamp: new Date().toISOString(),
    };
  }
}

export const publisherService: SocialPublisherService =
  new LocalDemoPublisherService();
