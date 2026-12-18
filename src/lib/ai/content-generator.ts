import type {
  AiGenerationMode,
  AiLanguage,
  AiTone,
  BrandKit,
  Client,
  PlatformId,
} from "@/types/socialpilot";
import { PLATFORM_MAP } from "@/lib/platforms";

export interface AiGenerationRequest {
  client?: Client;
  brandKit?: BrandKit;
  mode: AiGenerationMode;
  tone: AiTone;
  language: AiLanguage;
  platform: PlatformId;
  prompt: string;
}

export interface AiGenerationResult {
  isDemo: boolean;
  providerLabel: string;
  outputs: string[];
  brandApplied: boolean;
  restrictedHits: string[];
  fallbackReason?: string;
}

export interface AiContentProvider {
  readonly isConfigured: boolean;
  generate(request: AiGenerationRequest): Promise<AiGenerationResult>;
}

const TONE_OPENERS: Record<AiLanguage, Record<AiTone, string[]>> = {
  English: {
    Professional: [
      "A closer look at how we approach",
      "Three practical takeaways from building",
      "Here is the repeatable system behind",
    ],
    Friendly: [
      "Okay, let's talk honestly about",
      "Sharing a warm behind-the-scenes peek at",
      "Here's something our community has been loving:",
    ],
    Funny: [
      "Me pretending I have everything organized before",
      "Plot twist: nobody talks about this part of",
      "POV: you promised yourself 15 minutes for",
    ],
    Educational: [
      "Save this quick breakdown on",
      "Most people overlook step #2 when working on",
      "A clear, no-fluff guide to improving",
    ],
    Emotional: [
      "The quiet craft behind",
      "If you needed a gentle reminder today while exploring",
      "Every thoughtful detail matters when creating",
    ],
  },
  Hindi: {
    Professional: [
      "आइए समझते हैं कि बेहतर परिणाम के लिए कैसे काम करें:",
      "एक व्यावहारिक दृष्टिकोण जो आपकी मदद करेगा:",
      "सफल रणनीति के 3 मुख्य बिंदु:",
    ],
    Friendly: [
      "चलिए आज दिल से बात करते हैं इस विषय पर:",
      "हमारी टीम की तरफ से एक छोटा सा अनुभव साझा कर रहे हैं:",
      "आज कुछ नया और उपयोगी लेकर आए हैं:",
    ],
    Funny: [
      "जब आप सोचें कि काम 5 मिनट में हो जाएगा, लेकिन विषय हो:",
      "ईमानदारी से बताइए, किस-किस के साथ ऐसा हुआ है:",
      "असली कहानी तो कैमरे के पीछे चलती है:",
    ],
    Educational: [
      "इस पोस्ट को सेव कर लें — आज सीखते हैं:",
      "अक्सर लोग यह जरूरी स्टेप भूल जाते हैं:",
      "सरल शब्दों में पूरा तरीका समझिए:",
    ],
    Emotional: [
      "हर बड़ी शुरुआत छोटे कदमों से ही होती है:",
      "अगर आप आज खुद पर संदेह कर रहे हैं, तो यह आपके लिए है:",
      "धैर्य और निरंतरता का सुंदर सफर:",
    ],
  },
  Hinglish: {
    Professional: [
      "Ek clean aur repeatable framework jo kaam aata hai for",
      "3 practical lessons jo humne seekhe while building",
      "Real results tab aate hain jab aap focus karein on",
    ],
    Friendly: [
      "Chalo aaj ek real aur honest baat share karte hain about",
      "Thoda sa behind-the-scenes vibe from our studio on",
      "Hey everyone! Aaj ka mini-guide hai specifically for",
    ],
    Funny: [
      "Main: aaj jaldi kaam khatam karunga. Also me 2 hours later:",
      "Sach batao, kisne ye mistake kam se kam 3 baar ki hai with",
      "Expectation vs Reality jab baat aati hai",
    ],
    Educational: [
      "Ye post save kar lo future ke liye — quick breakdown of",
      "90% log ye chhota sa step miss kar dete hain in",
      "Step-by-step samajhte hain how to level up",
    ],
    Emotional: [
      "Slow progress bhi progress hoti hai — especially with",
      "Har chhota effort count hota hai jab aap dil se banate ho",
      "Ek gentle reminder aaj ke liye while exploring",
    ],
  },
};

const CTA_LIBRARY: Record<AiLanguage, string[]> = {
  English: [
    "Save this for later and share your favorite takeaway below.",
    "Which part resonates most right now? Drop a quick comment.",
    "Bookmark this guide and send it to someone who needs it today.",
  ],
  Hindi: [
    "इस पोस्ट को सेव करें और कमेंट में अपनी राय जरूर बताएं।",
    "यह जानकारी किसी दोस्त या टीम के साथ साझा करें।",
    "आप अगला टॉपिक क्या देखना चाहेंगे? नीचे लिखें।",
  ],
  Hinglish: [
    "Is post ko save karo aur comment mein batao aapka favourite point kaunsa tha!",
    "Kisi friend ke saath share karo jisko ye idea helpful lage.",
    "Agla topic kya cover karein? Neeche comment mein drop karo.",
  ],
};

function slugHashtag(topic: string): string[] {
  const words = topic
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 4);
  return words.map((w) => `#${w}`);
}

/**
 * Demo template-based AI content generator with client Brand Kit awareness.
 * Replace or extend with a server-side Route Handler (e.g. POST /api/ai/generate)
 * that reads process.env.OPENAI_API_KEY / GEMINI_API_KEY on the server only.
 */
class DemoTemplateAiProvider implements AiContentProvider {
  readonly isConfigured = false;

  async generate(req: AiGenerationRequest): Promise<AiGenerationResult> {
    await new Promise((resolve) => setTimeout(resolve, 380));

    const topic = req.prompt.trim();
    const platform = PLATFORM_MAP[req.platform];
    const openers = TONE_OPENERS[req.language][req.tone];
    const ctas = CTA_LIBRARY[req.language];
    const topicTags = slugHashtag(topic);
    const brandName = req.client?.brandName;
    const brandKit = req.brandKit;
    const brandCta = brandKit?.preferredCta || ctas[0];
    const pillar = brandKit?.contentPillars[0];
    const brandTags = brandKit?.hashtagPreferences ?? [];

    const restrictedHits =
      brandKit?.restrictedWords.filter((w) =>
        topic.toLowerCase().includes(w.toLowerCase())
      ) ?? [];

    let outputs: string[] = [];

    switch (req.mode) {
      case "caption": {
        outputs = openers.map((opener, idx) => {
          const cta = idx === 0 && brandKit?.preferredCta ? brandCta : ctas[idx % ctas.length];
          const brandLine = brandName
            ? `\n• Crafted in ${brandName}'s voice (${brandKit?.brandVoice || req.tone})${
                brandKit?.keySellingPoints ? `\n• Highlight: ${brandKit.keySellingPoints}` : ""
              }`
            : "\n• Keep the core message clear and visual\n• Focus on one actionable takeaway";
          const full =
            req.platform === "x"
              ? `${opener} ${topic}${brandName ? ` with ${brandName}` : ""}.\n\n${cta}`
              : `${opener} ${topic}.${brandLine}${
                  brandKit?.targetAudience ? `\n• Tailored for: ${brandKit.targetAudience}` : ""
                }\n\n${cta}`;
          return full.slice(0, platform.charLimit);
        });
        break;
      }

      case "hashtags": {
        const merged = Array.from(
          new Set([
            ...brandTags,
            ...topicTags,
            `#${platform.id}`,
            "#flowdesk",
            "#contentstrategy",
          ])
        );
        outputs = [
          `${brandName ? `${brandName} Brand Set` : "Primary Niche Set"} (${platform.hashtagRecommendation}):\n${merged
            .slice(0, 8)
            .join(" ")}`,
          `Discovery & Audience Set:\n${Array.from(
            new Set([
              ...topicTags,
              ...brandTags.slice(0, 2),
              "#communityfirst",
              "#behindthescenes",
              "#dailyinspiration",
            ])
          )
            .slice(0, 8)
            .join(" ")}`,
          `Minimalist High-Signal Set:\n${Array.from(
            new Set([...brandTags.slice(0, 2), ...topicTags.slice(0, 2)])
          ).join(" ")}`,
        ];
        break;
      }

      case "reel-ideas": {
        outputs = [
          `1. "${brandName ? `${brandName} ` : ""}30-Second Story" (${req.tone} • ${req.language}):\nHook: "${openers[0]} ${topic}"\nVisual: Crisp 3-cut showcase${
            brandKit?.productsOrServices ? ` featuring ${brandKit.productsOrServices}` : ""
          }.\nCTA: ${brandCta}`,
          `2. "Myth vs. Truth" Split-Screen:\nHook: Highlight a common misconception about ${topic}, then show ${
            brandName || "your brand"
          }'s calm, trustworthy approach.`,
          `3. "Day-in-the-Life / Process":\nShow raw prep turning into the finished result in 4 quick clips${
            pillar ? ` (Pillar: ${pillar})` : ""
          }.`,
        ];
        break;
      }

      case "calendar-ideas": {
        outputs = [
          `Week 1 — Educational Carousel: Break down "${topic}" for ${
            brandKit?.targetAudience || platform.name + " followers"
          }.`,
          `Week 2 — Proof & Story: Spotlight ${
            brandKit?.productsOrServices || topic
          } with a real customer/community insight.`,
          `Week 3 — Interactive Prompt: Ask a light, save-worthy question around ${topic}.`,
          `Week 4 — Behind the Scenes: Share the craft and values behind ${
            brandName || "the studio"
          }.`,
        ];
        break;
      }

      case "hooks": {
        outputs = [
          `${openers[0]} ${topic} — here's what actually makes the difference.`,
          `Stop scrolling if you care about ${topic}${
            brandKit?.targetAudience ? ` (${brandKit.targetAudience})` : ""
          }.`,
          `The calm 3-step ritual ${brandName || "we"} use for ${topic}:`,
          `${openers[1]} ${topic} (honest notes, zero fluff).`,
        ];
        break;
      }

      case "cta": {
        outputs = [
          ...(brandKit?.preferredCta
            ? [`Brand Kit Preferred CTA (${brandName}):\n${brandKit.preferredCta}`]
            : []),
          ...ctas.map(
            (cta, i) => `Option ${i + 1} (${req.tone} • ${platform.name}):\n${cta}`
          ),
        ];
        break;
      }

      case "campaign-concepts": {
        outputs = [
          `Concept A — "${brandName ? `${brandName} ` : ""}${topic} Spotlight" (2-Week Sprint):\nObjective: Drive saves & high-intent clicks via 3 carousels + 2 short reels.\nCore Angle: ${
            brandKit?.keySellingPoints || "Clarity, trust, and consistent visual storytelling"
          }.`,
          `Concept B — Community Storytelling Series:\nObjective: Warm engagement & DMs across ${platform.name}.\nFormat: Weekly Q&A + customer highlight + checklist download.\nCTA: ${brandCta}`,
        ];
        break;
      }
    }

    return {
      isDemo: true,
      providerLabel: brandName
        ? `Demo Template Generator (Customized for ${brandName} Brand Kit — No external AI key)`
        : "Demo Template Generator (No external AI API key configured)",
      outputs,
      brandApplied: Boolean(brandName),
      restrictedHits,
    };
  }
}

/**
 * Primary AI content provider: delegates to server-side Route Handler /api/ai/generate
 * (which keeps GEMINI_API_KEY strictly on the server), with transparent fallback to
 * DemoTemplateAiProvider when unconfigured or unreachable.
 */
class ServerBackedAiProvider implements AiContentProvider {
  private readonly demoFallback = new DemoTemplateAiProvider();
  readonly isConfigured = true;

  async generate(req: AiGenerationRequest): Promise<AiGenerationResult> {
    try {
      const response = await fetch("/api/v1/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          mode: req.mode,
          tone: req.tone,
          language: req.language,
          platform: req.platform,
          prompt: req.prompt,
          clientId: req.client?.id,
          clientName: req.client?.brandName,
          brandKit: req.brandKit
            ? {
                brandVoice: req.brandKit.brandVoice,
                industry: req.brandKit.industry,
                targetAudience: req.brandKit.targetAudience,
                productsOrServices: req.brandKit.productsOrServices,
                keySellingPoints: req.brandKit.keySellingPoints,
                contentPillars: req.brandKit.contentPillars,
                preferredCta: req.brandKit.preferredCta,
                restrictedWords: req.brandKit.restrictedWords,
                hashtagPreferences: req.brandKit.hashtagPreferences,
                brandGuidelines: req.brandKit.brandGuidelines,
              }
            : undefined,
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as AiGenerationResult;
        if (Array.isArray(data.outputs) && data.outputs.length > 0) {
          return data;
        }
      }

      let reason = `HTTP ${response.status}`;
      try {
        const errBody = (await response.json()) as { error?: string };
        if (errBody?.error) reason = errBody.error;
      } catch {
        // Ignore non-JSON error bodies
      }

      const fallback = await this.demoFallback.generate(req);
      return {
        ...fallback,
        fallbackReason: reason,
      };
    } catch (err) {
      const fallback = await this.demoFallback.generate(req);
      return {
        ...fallback,
        fallbackReason:
          err instanceof Error ? err.message : "Could not reach /api/ai/generate",
      };
    }
  }
}

export const aiContentProvider: AiContentProvider = new ServerBackedAiProvider();
