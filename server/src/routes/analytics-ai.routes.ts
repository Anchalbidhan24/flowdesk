import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import {
  assertClientAccess,
  requireAuth,
  requireRole,
} from "../middleware/auth.js";
import { AppError, asyncHandler } from "../middleware/error.js";
import { parseWithSchema } from "../middleware/validate.js";
import { BrandKitModel, ClientModel } from "../models/Client.js";
import { CampaignModel, PostModel, SocialAccountModel } from "../models/Content.js";
import { TaskModel } from "../models/Operations.js";
import { ActivityModel, AiGenerationModel } from "../models/MediaAndLogs.js";
import { createId } from "../utils/id.js";

const router = Router();
router.use(requireAuth);

router.get(
  "/analytics/overview",
  asyncHandler(async (req, res) => {
    const user = req.auth!.user;
    const isSuperAdmin = user.role === "Super Admin";
    const clientIdParam =
      typeof req.query.clientId === "string" && req.query.clientId !== "all"
        ? req.query.clientId
        : undefined;

    if (clientIdParam) {
      assertClientAccess(user, clientIdParam);
    }

    const clientFilter = clientIdParam
      ? { clientId: clientIdParam }
      : isSuperAdmin
      ? {}
      : { clientId: { $in: user.assignedClientIds } };

    const clientDocFilter = clientIdParam
      ? { id: clientIdParam }
      : isSuperAdmin
      ? { archived: false }
      : { id: { $in: user.assignedClientIds }, archived: false };

    const [clientsCount, posts, tasks, campaigns, accounts] = await Promise.all([
      ClientModel.countDocuments(clientDocFilter),
      PostModel.find(clientFilter).lean(),
      user.role === "Client" ? Promise.resolve([]) : TaskModel.find(clientFilter).lean(),
      CampaignModel.find(clientFilter).lean(),
      SocialAccountModel.find(clientFilter).lean(),
    ]);

    const today = new Date().toISOString().slice(0, 10);

    res.json({
      scope: clientIdParam ?? (isSuperAdmin ? "all-clients" : "assigned-clients"),
      isSimulatedEngagement: true,
      realMetrics: {
        activeClients: clientsCount,
        totalPosts: posts.length,
        draftPosts: posts.filter((p) => p.status === "Draft").length,
        scheduledPosts: posts.filter((p) => p.status === "Scheduled").length,
        publishedPosts: posts.filter((p) => p.status === "Published").length,
        pendingApprovals: posts.filter(
          (p) => p.approval?.status === "Pending Review"
        ).length,
        openTasks: tasks.filter((t) => t.status !== "Completed").length,
        overdueTasks: tasks.filter(
          (t) => t.status !== "Completed" && t.dueDate < today
        ).length,
        completedTasks: tasks.filter((t) => t.status === "Completed").length,
        activeCampaigns: campaigns.filter((c) => c.status === "Active").length,
        connectedDemoAccounts: accounts.length,
      },
    });
  })
);

const aiRequestSchema = z.object({
  mode: z.enum([
    "caption",
    "hashtags",
    "reel-ideas",
    "calendar-ideas",
    "hooks",
    "cta",
    "campaign-concepts",
  ]),
  tone: z.enum([
    "Professional",
    "Friendly",
    "Funny",
    "Educational",
    "Emotional",
  ]),
  language: z.enum(["English", "Hindi", "Hinglish"]),
  platform: z.enum([
    "instagram",
    "facebook",
    "youtube",
    "linkedin",
    "tiktok",
    "pinterest",
    "x",
  ]),
  prompt: z.string().min(2).max(2000),
  clientId: z.string().optional(),
  clientName: z.string().optional(),
});

function buildTemplateAiFallback(input: {
  mode: string;
  tone: string;
  language: string;
  platform: string;
  prompt: string;
  clientName?: string;
}): string[] {
  const brand = input.clientName || "your brand";
  return [
    `[Demo Template · ${input.platform} · ${input.tone}/${input.language}] ${brand}: ${input.prompt} — Lead with one clear outcome and invite a quiet save or comment.`,
    `[Demo Template · ${input.mode}] Angle 2 for ${brand}: Share behind-the-scenes proof around "${input.prompt}" with a direct link-in-bio next step.`,
    `[Demo Template · ${input.mode}] Angle 3 for ${brand}: Answer the top audience question about "${input.prompt}" in 3 concise lines.`,
  ];
}

router.get(
  "/ai/status",
  requireAuth,
  asyncHandler(async (_req, res) => {
    res.json({
      configured: Boolean(env.geminiApiKey),
      provider: env.geminiApiKey ? "gemini" : "demo",
      model: env.geminiApiKey ? env.geminiModel : null,
    });
  })
);

router.post(
  "/ai/generate",
  requireRole("Super Admin", "Team Member"),
  asyncHandler(async (req, res) => {
    const data = parseWithSchema(aiRequestSchema, req.body);
    if (data.clientId) {
      assertClientAccess(req.auth!.user, data.clientId);
    }

    const brandKit = data.clientId
      ? await BrandKitModel.findOne({ clientId: data.clientId }).lean()
      : null;
    const clientDoc = data.clientId
      ? await ClientModel.findOne({ id: data.clientId }).lean()
      : null;

    let outputs: string[] = [];
    let isDemo = false;
    let activeModel: string | null = env.geminiModel;
    let fallbackReason: string | undefined;

    if (env.geminiApiKey) {
      const systemInstruction = [
        `You are Flowdesk AI Content Assistant creating social media copy for ${
          clientDoc?.brandName ?? data.clientName ?? "a client"
        }.`,
        `Target platform: ${data.platform}. Tone: ${data.tone}. Language: ${data.language}. Mode: ${data.mode}.`,
        brandKit
          ? `Brand voice: ${brandKit.brandVoice}. Audience: ${brandKit.targetAudience}. Avoid words: ${(brandKit.restrictedWords ?? []).join(", ")}.`
          : "",
        `Return ONLY JSON matching {"outputs":["...","...","..."]}.`,
      ]
        .filter(Boolean)
        .join("\n");

      const candidateModels = Array.from(
        new Set([env.geminiModel, "gemini-2.5-flash"])
      );

      for (const modelName of candidateModels) {
        try {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            modelName
          )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

          const aiRes = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction }] },
              contents: [{ role: "user", parts: [{ text: data.prompt }] }],
              generationConfig: {
                temperature: 0.7,
                responseMimeType: "application/json",
              },
            }),
          });

          if (!aiRes.ok) {
            const text = await aiRes.text();
            fallbackReason = `Gemini HTTP ${aiRes.status} (${modelName}): ${text.slice(0, 120)}`;
            continue;
          }

          const payload = (await aiRes.json()) as {
            candidates?: { content?: { parts?: { text?: string }[] } }[];
          };
          const rawText =
            payload.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
          try {
            const parsed = JSON.parse(rawText) as { outputs?: unknown };
            if (Array.isArray(parsed.outputs)) {
              outputs = parsed.outputs
                .filter((x): x is string => typeof x === "string")
                .map((x) => x.trim())
                .filter(Boolean);
            }
          } catch {
            outputs = rawText
              .split(/\n{2,}/)
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 3);
          }

          if (outputs.length > 0) {
            activeModel = modelName;
            fallbackReason = undefined;
            break;
          }
        } catch (err) {
          fallbackReason =
            err instanceof Error ? err.message : "Gemini request failed.";
        }
      }
    }

    if (outputs.length === 0) {
      isDemo = true;
      activeModel = null;
      outputs = buildTemplateAiFallback({
        mode: data.mode,
        tone: data.tone,
        language: data.language,
        platform: data.platform,
        prompt: data.prompt,
        clientName: clientDoc?.brandName ?? data.clientName,
      });
    }

    const now = new Date().toISOString();
    const record = await AiGenerationModel.create({
      id: createId("ai"),
      userId: req.auth!.user.id,
      clientId: data.clientId,
      mode: data.mode,
      tone: data.tone,
      language: data.language,
      platform: data.platform,
      prompt: data.prompt,
      outputs,
      isDemo,
      createdAt: now,
    });

    await ActivityModel.create({
      id: createId("act"),
      clientId: data.clientId,
      clientName: clientDoc?.brandName ?? data.clientName,
      type: "ai_generated",
      title: `Generated ${data.mode} ideas (${data.platform})`,
      description: isDemo
        ? "Demo template fallback generated"
        : `Generated with ${activeModel}`,
      timestamp: now,
      platform: data.platform,
    });

    res.json({
      record: record.toJSON(),
      outputs,
      isDemo,
      provider: isDemo ? "demo" : "gemini",
      model: activeModel,
      ...(fallbackReason ? { fallbackReason } : {}),
    });
  })
);

export default router;
