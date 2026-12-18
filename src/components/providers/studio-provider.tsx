"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import type {
  ActivityEntry,
  AiGenerationRecord,
  AnalyticsRecord,
  AnalyticsSummary,
  ApprovalStatus,
  BrandKit,
  Campaign,
  Client,
  ClientNote,
  ContentTemplate,
  CustomReminder,
  MediaAsset,
  PipelineFilterPreset,
  Post,
  ReminderStateMap,
  SocialAccount,
  StudioExportBundle,
  StudioNotification,
  Task,
  UserPreferences,
  WorkflowStage,
} from "@/types/socialpilot";
import {
  buildSimulatedAnalytics,
  buildSimulatedAnalyticsForClient,
  createInitialPreferences,
} from "@/lib/seed-data";
import {
  ALL_SUPPORTED_MEDIA_TYPES,
  MAX_MEDIA_SIZE_BYTES,
  toMediaAssetWithUrl,
  type MediaAssetWithUrl,
  type MediaUploadOptions,
} from "@/lib/storage/media-db";
import { createId } from "@/lib/formatters";
import { studioExportBundleSchema } from "@/lib/schemas";
import { publisherService } from "@/lib/integrations/publisher";
import {
  assertClientCompatibleCampaign,
  assertValidClientId,
  filterCompatibleMediaIds,
  LEGACY_CLIENT_ID,
} from "@/lib/data-access";
import {
  buildWorkflowTransition,
  deriveContentFormat,
  deriveWorkflowStage,
} from "@/lib/pipeline-workflow";
import {
  computeSmartReminders,
  type SmartReminderItem,
} from "@/lib/reminders";

interface WorkspaceResponse {
  clients: Client[];
  brandKits: BrandKit[];
  campaigns: Campaign[];
  posts: Post[];
  accounts: SocialAccount[];
  tasks: Task[];
  clientNotes: ClientNote[];
  templates: ContentTemplate[];
  customReminders: CustomReminder[];
  pipelinePresets: PipelineFilterPreset[];
  reminderState: ReminderStateMap;
  notifications: StudioNotification[];
  activities: ActivityEntry[];
  aiHistory: AiGenerationRecord[];
  preferences: UserPreferences;
  mediaAssets: MediaAsset[];
}

interface StudioContextValue {
  isHydrated: boolean;
  isMediaLoading: boolean;
  databaseError: string | null;

  // Core state
  clients: Client[];
  brandKits: BrandKit[];
  campaigns: Campaign[];
  tasks: Task[];
  clientNotes: ClientNote[];
  templates: ContentTemplate[];
  customReminders: CustomReminder[];
  pipelinePresets: PipelineFilterPreset[];
  reminderState: ReminderStateMap;
  smartReminders: SmartReminderItem[];
  accounts: SocialAccount[];
  posts: Post[];
  mediaAssets: MediaAssetWithUrl[];
  preferences: UserPreferences;
  notifications: StudioNotification[];
  activities: ActivityEntry[];
  aiHistory: AiGenerationRecord[];

  // Scope & Search
  selectedClientId: string;
  setSelectedClientId: (clientId: string) => void;
  globalSearch: string;
  setGlobalSearch: (value: string) => void;

  // Analytics
  analytics: AnalyticsSummary;
  getClientAnalytics: (clientId: string) => AnalyticsRecord | null;

  // Clients & Brand Kits CRUD
  addClient: (
    data: Omit<Client, "id" | "createdAt" | "updatedAt" | "archived" | "isDemo">,
    brandKitOverrides?: Partial<BrandKit>
  ) => Client;
  updateClient: (id: string, patch: Partial<Client>) => void;
  archiveClient: (id: string) => void;
  restoreClient: (id: string) => void;
  deleteClient: (id: string) => Promise<void>;
  upsertBrandKit: (clientId: string, patch: Partial<BrandKit>) => void;

  // Accounts CRUD
  addAccount: (
    data: Omit<SocialAccount, "id" | "createdAt" | "updatedAt" | "isDemo" | "lastActivity">
  ) => SocialAccount;
  updateAccount: (id: string, patch: Partial<SocialAccount>) => void;
  deleteAccount: (id: string) => void;

  // Posts CRUD & Approvals
  createPost: (data: Omit<Post, "id" | "createdAt" | "updatedAt">) => Post;
  updatePost: (id: string, patch: Partial<Post>) => void;
  duplicatePost: (
    id: string,
    targetClientId: string,
    overrides?: Partial<Post>
  ) => Post | null;
  deletePost: (id: string) => void;
  demoPublishPost: (id: string) => Promise<boolean>;
  submitPostForApproval: (id: string, reviewerName?: string) => void;
  recordApprovalDecision: (
    id: string,
    decision: Exclude<ApprovalStatus, "Not Submitted" | "Pending Review">,
    reviewerName?: string,
    feedback?: string
  ) => void;
  movePostWorkflowStage: (
    id: string,
    targetStage: WorkflowStage
  ) => { ok: boolean; reason?: string };

  // Templates & Pipeline Presets
  addTemplate: (
    data: Omit<ContentTemplate, "id" | "createdAt" | "updatedAt" | "archived">
  ) => ContentTemplate;
  updateTemplate: (id: string, patch: Partial<ContentTemplate>) => void;
  duplicateTemplate: (id: string) => ContentTemplate | null;
  archiveTemplate: (id: string) => void;
  restoreTemplate: (id: string) => void;
  deleteTemplate: (id: string) => void;
  addPipelinePreset: (preset: Omit<PipelineFilterPreset, "id">) => PipelineFilterPreset;
  deletePipelinePreset: (id: string) => void;

  // Smart & Custom Reminders
  addCustomReminder: (
    data: Omit<CustomReminder, "id" | "createdAt" | "updatedAt" | "status">
  ) => CustomReminder;
  updateCustomReminder: (id: string, patch: Partial<CustomReminder>) => void;
  deleteCustomReminder: (id: string) => void;
  snoozeReminder: (id: string, hours: number) => void;
  dismissReminder: (id: string) => void;
  completeReminder: (id: string) => void;
  resetDismissedReminders: () => void;

  // Campaigns CRUD
  addCampaign: (
    data: Omit<Campaign, "id" | "createdAt" | "updatedAt">
  ) => Campaign;
  updateCampaign: (id: string, patch: Partial<Campaign>) => void;
  deleteCampaign: (id: string) => void;

  // Tasks CRUD
  addTask: (data: Omit<Task, "id" | "createdAt" | "updatedAt">) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;

  // Client Notes CRUD
  addClientNote: (
    data: Omit<ClientNote, "id" | "createdAt" | "updatedAt">
  ) => ClientNote;
  updateClientNote: (id: string, patch: Partial<ClientNote>) => void;
  deleteClientNote: (id: string) => void;

  // Media CRUD (Cloudinary / Express)
  uploadMediaFiles: (
    files: File[],
    options?: MediaUploadOptions
  ) => Promise<MediaAssetWithUrl[]>;
  updateMediaAssetMetadata: (
    id: string,
    patch: Partial<
      Pick<
        MediaAsset,
        "ownershipScope" | "clientId" | "tags" | "campaignId" | "description"
      >
    >
  ) => Promise<void>;
  removeMediaAsset: (id: string) => Promise<void>;

  // Legacy migration helper
  reassignLegacyRecords: (targetClientId: string) => void;

  // Notifications & Preferences
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  updatePreferences: (
    updater: (prev: UserPreferences) => UserPreferences
  ) => void;
  recordAiGeneration: (
    record: Omit<AiGenerationRecord, "id" | "createdAt" | "isDemo"> & {
      isDemo?: boolean;
    }
  ) => AiGenerationRecord;

  // Data portability & reset
  buildExportBundle: () => StudioExportBundle;
  importExportBundle: (rawJson: string) => { ok: boolean; message: string };
  resetAllDemoData: () => Promise<void>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const { user: authUser } = useAuth();
  const [isHydrated, setIsHydrated] = useState(false);
  const [isMediaLoading, setIsMediaLoading] = useState(true);
  const [databaseError, setDatabaseError] = useState<string | null>(null);

  const [clients, setClients] = useState<Client[]>([]);
  const [brandKits, setBrandKits] = useState<BrandKit[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [clientNotes, setClientNotes] = useState<ClientNote[]>([]);
  const [templates, setTemplates] = useState<ContentTemplate[]>([]);
  const [customReminders, setCustomReminders] = useState<CustomReminder[]>([]);
  const [pipelinePresets, setPipelinePresets] = useState<PipelineFilterPreset[]>([]);
  const [reminderState, setReminderState] = useState<ReminderStateMap>({
    snoozedUntil: {},
    dismissedIds: [],
    completedIds: [],
  });
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAssetWithUrl[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(
    createInitialPreferences
  );
  const [notifications, setNotifications] = useState<StudioNotification[]>([]);
  const [activities, setActivities] = useState<ActivityEntry[]>([]);
  const [aiHistory, setAiHistory] = useState<AiGenerationRecord[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>("all");
  const [globalSearch, setGlobalSearch] = useState("");

  const applyWorkspaceSnapshot = useCallback((ws: WorkspaceResponse) => {
    setClients(ws.clients ?? []);
    setBrandKits(ws.brandKits ?? []);
    setCampaigns(ws.campaigns ?? []);
    setPosts(ws.posts ?? []);
    setAccounts(ws.accounts ?? []);
    setTasks(ws.tasks ?? []);
    setClientNotes(ws.clientNotes ?? []);
    setTemplates(ws.templates ?? []);
    setCustomReminders(ws.customReminders ?? []);
    setPipelinePresets(ws.pipelinePresets ?? []);
    setReminderState(
      ws.reminderState ?? { snoozedUntil: {}, dismissedIds: [], completedIds: [] }
    );
    setNotifications(ws.notifications ?? []);
    setActivities(ws.activities ?? []);
    setAiHistory(ws.aiHistory ?? []);
    if (ws.preferences) setPreferences(ws.preferences);
    setMediaAssets((ws.mediaAssets ?? []).map(toMediaAssetWithUrl));
  }, []);

  const refreshWorkspace = useCallback(async () => {
    if (!authUser) {
      setIsHydrated(true);
      setIsMediaLoading(false);
      return;
    }

    setIsMediaLoading(true);
    try {
      const ws = await apiRequest<WorkspaceResponse>("/workspace");
      applyWorkspaceSnapshot(ws);
      setDatabaseError(null);
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Could not reach Flowdesk Express backend.";
      setDatabaseError(msg);
      if (!(err instanceof ApiClientError && err.status === 401)) {
        toast.error(msg);
      }
    } finally {
      setIsHydrated(true);
      setIsMediaLoading(false);
    }
  }, [authUser, applyWorkspaceSnapshot]);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  const assertAgencyAccess = useCallback(
    (clientId?: string) => {
      if (!authUser || authUser.role === "Client") {
        toast.error("Client portal users cannot perform agency edits.");
        return false;
      }
      if (
        clientId &&
        authUser.role !== "Super Admin" &&
        !authUser.assignedClientIds.includes(clientId)
      ) {
        toast.error("You do not have access to this client workspace.");
        return false;
      }
      return true;
    },
    [authUser]
  );

  const appendLocalActivity = useCallback(
    (entry: Omit<ActivityEntry, "id" | "timestamp">) => {
      setActivities((prev) =>
        [
          {
            ...entry,
            id: createId("act"),
            timestamp: new Date().toISOString(),
          },
          ...prev,
        ].slice(0, 80)
      );
    },
    []
  );

  // ---- Clients & Brand Kits ----
  const addClient = useCallback(
    (
      data: Omit<Client, "id" | "createdAt" | "updatedAt" | "archived" | "isDemo">,
      brandKitOverrides?: Partial<BrandKit>
    ): Client => {
      const now = new Date().toISOString();
      const id = createId("client");
      const optimistic: Client = {
        ...data,
        id,
        archived: false,
        isDemo: false,
        createdAt: now,
        updatedAt: now,
      };

      if (!authUser || authUser.role !== "Super Admin") {
        toast.error("Only Super Admins can create new client workspaces.");
        return optimistic;
      }

      setClients((prev) => [...prev, optimistic]);
      appendLocalActivity({
        clientId: id,
        clientName: data.brandName,
        type: "client_created",
        title: `Created client workspace "${data.brandName}"`,
        description: `${data.industry} · ${data.status}`,
      });

      void apiRequest<{ client: Client; brandKit: BrandKit }>("/clients", {
        method: "POST",
        body: JSON.stringify({ id, ...data }),
      })
        .then(async (res) => {
          setClients((prev) => prev.map((c) => (c.id === id ? res.client : c)));
          if (brandKitOverrides) {
            const bkRes = await apiRequest<{ brandKit: BrandKit }>(
              `/clients/${res.client.id}/brand-kit`,
              {
                method: "PUT",
                body: JSON.stringify({ ...res.brandKit, ...brandKitOverrides }),
              }
            );
            setBrandKits((prev) => [
              ...prev.filter((b) => b.clientId !== id),
              bkRes.brandKit,
            ]);
          } else {
            setBrandKits((prev) => [
              ...prev.filter((b) => b.clientId !== id),
              res.brandKit,
            ]);
          }
        })
        .catch((err: unknown) => {
          setClients((prev) => prev.filter((c) => c.id !== id));
          toast.error(
            err instanceof Error ? err.message : "Failed to save client in MongoDB."
          );
        });

      return optimistic;
    },
    [authUser, appendLocalActivity]
  );

  const updateClient = useCallback(
    (id: string, patch: Partial<Client>) => {
      if (!authUser || authUser.role !== "Super Admin") {
        toast.error("Only Super Admins can edit client details.");
        return;
      }
      const prevClient = clients.find((c) => c.id === id);
      if (!prevClient) return;

      setClients((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
        )
      );

      void apiRequest<{ client: Client }>(`/clients/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }).catch((err: unknown) => {
        setClients((prev) => prev.map((c) => (c.id === id ? prevClient : c)));
        toast.error(err instanceof Error ? err.message : "Failed to update client.");
      });
    },
    [authUser, clients]
  );

  const archiveClient = useCallback(
    (id: string) => {
      if (!authUser || authUser.role !== "Super Admin") {
        toast.error("Only Super Admins can archive clients.");
        return;
      }
      setClients((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, archived: true, updatedAt: new Date().toISOString() } : c
        )
      );
      if (selectedClientId === id) setSelectedClientId("all");

      void apiRequest(`/clients/${id}/archive`, { method: "POST" }).catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to archive client.");
        void refreshWorkspace();
      });
    },
    [authUser, selectedClientId, refreshWorkspace]
  );

  const restoreClient = useCallback(
    (id: string) => {
      if (!authUser || authUser.role !== "Super Admin") {
        toast.error("Only Super Admins can restore clients.");
        return;
      }
      setClients((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, archived: false, updatedAt: new Date().toISOString() } : c
        )
      );
      void apiRequest(`/clients/${id}/restore`, { method: "POST" }).catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to restore client.");
        void refreshWorkspace();
      });
    },
    [authUser, refreshWorkspace]
  );

  const deleteClient = useCallback(
    async (id: string) => {
      if (!authUser || authUser.role !== "Super Admin") {
        toast.error("Only Super Admins can delete client workspaces.");
        return;
      }
      await apiRequest(`/clients/${id}`, { method: "DELETE" });
      setClients((prev) => prev.filter((c) => c.id !== id));
      setBrandKits((prev) => prev.filter((b) => b.clientId !== id));
      setPosts((prev) => prev.filter((p) => p.clientId !== id));
      setCampaigns((prev) => prev.filter((c) => c.clientId !== id));
      setTasks((prev) => prev.filter((t) => t.clientId !== id));
      setClientNotes((prev) => prev.filter((n) => n.clientId !== id));
      setAccounts((prev) => prev.filter((a) => a.clientId !== id));
      setTemplates((prev) =>
        prev.filter((t) => !(t.scope === "client" && t.clientId === id))
      );
      setMediaAssets((prev) =>
        prev.filter((m) => !(m.ownershipScope === "client" && m.clientId === id))
      );
      if (selectedClientId === id) setSelectedClientId("all");
    },
    [authUser, selectedClientId]
  );

  const upsertBrandKit = useCallback(
    (clientId: string, patch: Partial<BrandKit>) => {
      if (!assertAgencyAccess(clientId)) return;
      const current = brandKits.find((b) => b.clientId === clientId);
      const next: BrandKit = {
        id: current?.id ?? createId("bk"),
        clientId,
        brandVoice: "",
        preferredLanguage: "English",
        targetAudience: "",
        industry: "",
        brandColors: ["#272727", "#F8F7F4"],
        typographyPreferences: "",
        productsOrServices: "",
        keySellingPoints: "",
        contentPillars: [],
        preferredCta: "",
        restrictedWords: [],
        hashtagPreferences: [],
        brandGuidelines: "",
        ...current,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      setBrandKits((prev) => [...prev.filter((b) => b.clientId !== clientId), next]);
      void apiRequest(`/clients/${clientId}/brand-kit`, {
        method: "PUT",
        body: JSON.stringify(next),
      }).catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to save Brand Kit.");
      });
    },
    [assertAgencyAccess, brandKits]
  );

  // ---- Accounts ----
  const addAccount = useCallback(
    (
      data: Omit<SocialAccount, "id" | "createdAt" | "updatedAt" | "isDemo" | "lastActivity">
    ): SocialAccount => {
      const now = new Date().toISOString();
      const id = createId("acc");
      const acc: SocialAccount = {
        ...data,
        id,
        isDemo: true,
        lastActivity: "Just added",
        createdAt: now,
        updatedAt: now,
      };
      if (!assertAgencyAccess(data.clientId)) return acc;

      setAccounts((prev) => [acc, ...prev]);
      void apiRequest<{ account: SocialAccount }>("/accounts", {
        method: "POST",
        body: JSON.stringify({ id, ...data }),
      }).catch((err) => {
        setAccounts((prev) => prev.filter((a) => a.id !== id));
        toast.error(err instanceof Error ? err.message : "Failed to save social account.");
      });
      return acc;
    },
    [assertAgencyAccess]
  );

  const updateAccount = useCallback(
    (id: string, patch: Partial<SocialAccount>) => {
      const target = accounts.find((a) => a.id === id);
      if (!target || !assertAgencyAccess(target.clientId)) return;
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === id ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a
        )
      );
      void apiRequest(`/accounts/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }).catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to update account.");
        void refreshWorkspace();
      });
    },
    [accounts, assertAgencyAccess, refreshWorkspace]
  );

  const deleteAccount = useCallback(
    (id: string) => {
      const target = accounts.find((a) => a.id === id);
      if (!target || !assertAgencyAccess(target.clientId)) return;
      setAccounts((prev) => prev.filter((a) => a.id !== id));
      void apiRequest(`/accounts/${id}`, { method: "DELETE" }).catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to delete account.");
        void refreshWorkspace();
      });
    },
    [accounts, assertAgencyAccess, refreshWorkspace]
  );

  // ---- Posts & Approvals ----
  const createPost = useCallback(
    (data: Omit<Post, "id" | "createdAt" | "updatedAt">): Post => {
      const now = new Date().toISOString();
      const id = createId("post");
      const basePost: Post = {
        ...data,
        id,
        createdAt: now,
        updatedAt: now,
      };
      const post: Post = {
        ...basePost,
        contentFormat: data.contentFormat ?? deriveContentFormat(basePost),
        workflowStage: data.workflowStage ?? deriveWorkflowStage(basePost),
      };

      if (!assertAgencyAccess(data.clientId)) return post;
      assertValidClientId(data.clientId, clients);
      const validCampaign = assertClientCompatibleCampaign(
        data.campaignId,
        data.clientId,
        campaigns
      );
      const safeMediaIds = filterCompatibleMediaIds(
        data.mediaIds,
        data.clientId,
        mediaAssets
      );

      const finalPost: Post = {
        ...post,
        campaignId: validCampaign,
        mediaIds: safeMediaIds,
      };

      setPosts((prev) => [finalPost, ...prev]);
      appendLocalActivity({
        clientId: data.clientId,
        clientName: clients.find((c) => c.id === data.clientId)?.brandName,
        type: finalPost.status === "Scheduled" ? "post_scheduled" : "post_created",
        title: `${finalPost.status === "Scheduled" ? "Scheduled" : "Created"} "${finalPost.title}"`,
        description: `Platforms: ${finalPost.platforms.join(", ")}`,
        platform: finalPost.platforms[0],
      });

      void apiRequest<{ post: Post }>("/posts", {
        method: "POST",
        body: JSON.stringify(finalPost),
      }).catch((err) => {
        setPosts((prev) => prev.filter((p) => p.id !== id));
        toast.error(err instanceof Error ? err.message : "Failed to create post in MongoDB.");
      });

      return finalPost;
    },
    [assertAgencyAccess, clients, campaigns, mediaAssets, appendLocalActivity]
  );

  const updatePost = useCallback(
    (id: string, patch: Partial<Post>) => {
      const existing = posts.find((p) => p.id === id);
      if (!existing || !assertAgencyAccess(existing.clientId)) return;

      setPosts((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
        )
      );

      void apiRequest<{ post: Post }>(`/posts/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      })
        .then((res) => {
          setPosts((prev) => prev.map((p) => (p.id === id ? res.post : p)));
        })
        .catch((err) => {
          setPosts((prev) => prev.map((p) => (p.id === id ? existing : p)));
          toast.error(err instanceof Error ? err.message : "Failed to update post.");
        });
    },
    [posts, assertAgencyAccess]
  );

  const duplicatePost = useCallback(
    (
      id: string,
      targetClientId: string,
      overrides?: Partial<Post>
    ): Post | null => {
      const source = posts.find((p) => p.id === id);
      if (!source || !assertAgencyAccess(targetClientId)) return null;
      const now = new Date().toISOString();
      const newId = createId("post");
      const copy: Post = {
        ...source,
        ...overrides,
        id: newId,
        clientId: targetClientId,
        campaignId:
          targetClientId === source.clientId ? source.campaignId : undefined,
        mediaIds: targetClientId === source.clientId ? source.mediaIds : [],
        title: overrides?.title ?? `${source.title} (Copy)`,
        status: "Draft",
        workflowStage: "Writing",
        approval: { status: "Not Submitted" },
        publishOutcomeNote: undefined,
        createdAt: now,
        updatedAt: now,
      };
      setPosts((prev) => [copy, ...prev]);

      void apiRequest<{ post: Post }>(`/posts/${id}/duplicate`, {
        method: "POST",
        body: JSON.stringify({ id: newId, targetClientId }),
      }).catch((err) => {
        setPosts((prev) => prev.filter((p) => p.id !== newId));
        toast.error(err instanceof Error ? err.message : "Failed to duplicate post.");
      });
      return copy;
    },
    [posts, assertAgencyAccess]
  );

  const deletePost = useCallback(
    (id: string) => {
      const existing = posts.find((p) => p.id === id);
      if (!existing || !assertAgencyAccess(existing.clientId)) return;
      setPosts((prev) => prev.filter((p) => p.id !== id));

      void apiRequest(`/posts/${id}`, { method: "DELETE" }).catch((err) => {
        setPosts((prev) => [existing, ...prev]);
        toast.error(err instanceof Error ? err.message : "Failed to delete post.");
      });
    },
    [posts, assertAgencyAccess]
  );

  const demoPublishPost = useCallback(
    async (id: string): Promise<boolean> => {
      const target = posts.find((p) => p.id === id);
      if (!target || !assertAgencyAccess(target.clientId)) return false;

      const sim = await publisherService.publishPost(target);
      if (!sim.ok) return false;

      try {
        const res = await apiRequest<{ post: Post }>(`/posts/${id}/demo-publish`, {
          method: "POST",
        });
        setPosts((prev) => prev.map((p) => (p.id === id ? res.post : p)));
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Demo publish failed.");
        return false;
      }
    },
    [posts, assertAgencyAccess]
  );

  const submitPostForApproval = useCallback(
    (id: string, reviewerName?: string) => {
      const post = posts.find((p) => p.id === id);
      if (!post || !assertAgencyAccess(post.clientId)) return;

      const client = clients.find((c) => c.id === post.clientId);
      const now = new Date().toISOString();
      setPosts((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                workflowStage: "Client Approval",
                status: "Draft",
                approval: {
                  status: "Pending Review",
                  submittedAt: now,
                  reviewerName: reviewerName ?? client?.contactName,
                  feedback: p.approval.feedback,
                },
                updatedAt: now,
              }
            : p
        )
      );

      void apiRequest<{ post: Post }>(`/posts/${id}/submit-approval`, {
        method: "POST",
        body: JSON.stringify({ reviewerName }),
      })
        .then((res) => {
          setPosts((prev) => prev.map((p) => (p.id === id ? res.post : p)));
        })
        .catch((err) => {
          setPosts((prev) => prev.map((p) => (p.id === id ? post : p)));
          toast.error(err instanceof Error ? err.message : "Failed to submit approval.");
        });
    },
    [posts, clients, assertAgencyAccess]
  );

  const recordApprovalDecision = useCallback(
    (
      id: string,
      decision: Exclude<ApprovalStatus, "Not Submitted" | "Pending Review">,
      reviewerName?: string,
      feedback?: string
    ) => {
      const post = posts.find((p) => p.id === id);
      if (!post) return;
      if (
        !authUser ||
        (authUser.role !== "Super Admin" &&
          !authUser.assignedClientIds.includes(post.clientId))
      ) {
        toast.error("You do not have permission to review this client's post.");
        return;
      }

      const now = new Date().toISOString();
      const nextStage: WorkflowStage =
        decision === "Approved"
          ? "Approved"
          : decision === "Changes Requested"
          ? "Changes Requested"
          : "Rejected";

      setPosts((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                workflowStage: nextStage,
                approval: {
                  status: decision,
                  submittedAt: p.approval.submittedAt ?? now,
                  decisionAt: now,
                  reviewerName: reviewerName ?? authUser.name,
                  feedback: feedback ?? p.approval.feedback,
                },
                updatedAt: now,
              }
            : p
        )
      );

      void apiRequest<{ post: Post }>(`/posts/${id}/approval-decision`, {
        method: "POST",
        body: JSON.stringify({ decision, reviewerName, feedback }),
      })
        .then((res) => {
          setPosts((prev) => prev.map((p) => (p.id === id ? res.post : p)));
        })
        .catch((err) => {
          setPosts((prev) => prev.map((p) => (p.id === id ? post : p)));
          toast.error(
            err instanceof Error ? err.message : "Failed to save approval decision."
          );
        });
    },
    [posts, authUser]
  );

  const movePostWorkflowStage = useCallback(
    (id: string, targetStage: WorkflowStage): { ok: boolean; reason?: string } => {
      const post = posts.find((p) => p.id === id);
      if (!post) return { ok: false, reason: "Post record not found." };
      if (!assertAgencyAccess(post.clientId)) {
        return { ok: false, reason: "Unauthorized for this client." };
      }
      const res = buildWorkflowTransition(post, targetStage);
      if (!res.allowed) {
        return { ok: false, reason: res.reason };
      }

      setPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...res.patch } : p))
      );

      void apiRequest<{ post: Post }>(`/posts/${id}/transition`, {
        method: "POST",
        body: JSON.stringify({ targetStage }),
      })
        .then((srv) => {
          setPosts((prev) => prev.map((p) => (p.id === id ? srv.post : p)));
        })
        .catch((err) => {
          setPosts((prev) => prev.map((p) => (p.id === id ? post : p)));
          toast.error(err instanceof Error ? err.message : "Stage move failed.");
        });

      return { ok: true };
    },
    [posts, assertAgencyAccess]
  );

  // ---- Templates & Pipeline Presets ----
  const addTemplate = useCallback(
    (
      data: Omit<ContentTemplate, "id" | "createdAt" | "updatedAt" | "archived">
    ): ContentTemplate => {
      const now = new Date().toISOString();
      const id = createId("tpl");
      const tpl: ContentTemplate = {
        ...data,
        id,
        archived: false,
        createdAt: now,
        updatedAt: now,
      };
      if (!assertAgencyAccess(data.scope === "client" ? data.clientId : undefined)) {
        return tpl;
      }
      setTemplates((prev) => [tpl, ...prev]);
      void apiRequest<{ template: ContentTemplate }>("/templates", {
        method: "POST",
        body: JSON.stringify(tpl),
      }).catch((err) => {
        setTemplates((prev) => prev.filter((t) => t.id !== id));
        toast.error(err instanceof Error ? err.message : "Failed to save template.");
      });
      return tpl;
    },
    [assertAgencyAccess]
  );

  const updateTemplate = useCallback(
    (id: string, patch: Partial<ContentTemplate>) => {
      const existing = templates.find((t) => t.id === id);
      if (!existing) return;
      if (!assertAgencyAccess(existing.scope === "client" ? existing.clientId : undefined)) {
        return;
      }
      setTemplates((prev) =>
        prev.map((t) =>
          t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t
        )
      );
      void apiRequest(`/templates/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }).catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to update template.");
        void refreshWorkspace();
      });
    },
    [templates, assertAgencyAccess, refreshWorkspace]
  );

  const duplicateTemplate = useCallback(
    (id: string): ContentTemplate | null => {
      const src = templates.find((t) => t.id === id);
      if (!src) return null;
      return addTemplate({
        ...src,
        name: `${src.name} (Copy)`,
      });
    },
    [templates, addTemplate]
  );

  const archiveTemplate = useCallback(
    (id: string) => {
      const existing = templates.find((t) => t.id === id);
      if (!existing || !assertAgencyAccess(existing.scope === "client" ? existing.clientId : undefined)) {
        return;
      }
      setTemplates((prev) =>
        prev.map((t) => (t.id === id ? { ...t, archived: true } : t))
      );
      void apiRequest(`/templates/${id}/archive`, { method: "POST" }).catch(() =>
        void refreshWorkspace()
      );
    },
    [templates, assertAgencyAccess, refreshWorkspace]
  );

  const restoreTemplate = useCallback(
    (id: string) => {
      const existing = templates.find((t) => t.id === id);
      if (!existing || !assertAgencyAccess(existing.scope === "client" ? existing.clientId : undefined)) {
        return;
      }
      setTemplates((prev) =>
        prev.map((t) => (t.id === id ? { ...t, archived: false } : t))
      );
      void apiRequest(`/templates/${id}/restore`, { method: "POST" }).catch(() =>
        void refreshWorkspace()
      );
    },
    [templates, assertAgencyAccess, refreshWorkspace]
  );

  const deleteTemplate = useCallback(
    (id: string) => {
      const existing = templates.find((t) => t.id === id);
      if (!existing || !assertAgencyAccess(existing.scope === "client" ? existing.clientId : undefined)) {
        return;
      }
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      void apiRequest(`/templates/${id}`, { method: "DELETE" }).catch(() =>
        void refreshWorkspace()
      );
    },
    [templates, assertAgencyAccess, refreshWorkspace]
  );

  const addPipelinePreset = useCallback(
    (preset: Omit<PipelineFilterPreset, "id">): PipelineFilterPreset => {
      const id = createId("preset");
      const full: PipelineFilterPreset = { ...preset, id };
      if (!assertAgencyAccess()) return full;
      setPipelinePresets((prev) => [...prev, full]);
      void apiRequest("/pipeline-presets", {
        method: "POST",
        body: JSON.stringify(full),
      }).catch(() => void refreshWorkspace());
      return full;
    },
    [assertAgencyAccess, refreshWorkspace]
  );

  const deletePipelinePreset = useCallback(
    (id: string) => {
      if (!assertAgencyAccess()) return;
      setPipelinePresets((prev) => prev.filter((p) => p.id !== id));
      void apiRequest(`/pipeline-presets/${id}`, { method: "DELETE" }).catch(() =>
        void refreshWorkspace()
      );
    },
    [assertAgencyAccess, refreshWorkspace]
  );

  // ---- Reminders ----
  const persistReminderState = useCallback((next: ReminderStateMap) => {
    void apiRequest("/reminders/state", {
      method: "PUT",
      body: JSON.stringify(next),
    }).catch(() => {});
  }, []);

  const addCustomReminder = useCallback(
    (
      data: Omit<CustomReminder, "id" | "createdAt" | "updatedAt" | "status">
    ): CustomReminder => {
      const now = new Date().toISOString();
      const id = createId("rem");
      const rem: CustomReminder = {
        ...data,
        id,
        status: "active",
        createdAt: now,
        updatedAt: now,
      };
      if (!assertAgencyAccess(data.clientId)) return rem;
      setCustomReminders((prev) => [rem, ...prev]);
      void apiRequest("/reminders", {
        method: "POST",
        body: JSON.stringify(rem),
      }).catch((err) => {
        setCustomReminders((prev) => prev.filter((r) => r.id !== id));
        toast.error(err instanceof Error ? err.message : "Failed to add reminder.");
      });
      return rem;
    },
    [assertAgencyAccess]
  );

  const updateCustomReminder = useCallback(
    (id: string, patch: Partial<CustomReminder>) => {
      const target = customReminders.find((r) => r.id === id);
      if (!target || !assertAgencyAccess(target.clientId)) return;
      setCustomReminders((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, ...patch, updatedAt: new Date().toISOString() } : r
        )
      );
      void apiRequest(`/reminders/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }).catch(() => void refreshWorkspace());
    },
    [customReminders, assertAgencyAccess, refreshWorkspace]
  );

  const deleteCustomReminder = useCallback(
    (id: string) => {
      const target = customReminders.find((r) => r.id === id);
      if (!target || !assertAgencyAccess(target.clientId)) return;
      setCustomReminders((prev) => prev.filter((r) => r.id !== id));
      void apiRequest(`/reminders/${id}`, { method: "DELETE" }).catch(() =>
        void refreshWorkspace()
      );
    },
    [customReminders, assertAgencyAccess, refreshWorkspace]
  );

  const snoozeReminder = useCallback(
    (id: string, hours: number) => {
      const until = new Date(Date.now() + hours * 3600 * 1000).toISOString();
      setReminderState((prev) => {
        const next = {
          ...prev,
          snoozedUntil: { ...prev.snoozedUntil, [id]: until },
        };
        persistReminderState(next);
        return next;
      });
    },
    [persistReminderState]
  );

  const dismissReminder = useCallback(
    (id: string) => {
      setReminderState((prev) => {
        const next = {
          ...prev,
          dismissedIds: prev.dismissedIds.includes(id)
            ? prev.dismissedIds
            : [...prev.dismissedIds, id],
        };
        persistReminderState(next);
        return next;
      });
    },
    [persistReminderState]
  );

  const completeReminder = useCallback(
    (id: string) => {
      setReminderState((prev) => {
        const next = {
          ...prev,
          completedIds: prev.completedIds.includes(id)
            ? prev.completedIds
            : [...prev.completedIds, id],
        };
        persistReminderState(next);
        return next;
      });
    },
    [persistReminderState]
  );

  const resetDismissedReminders = useCallback(() => {
    const next = { snoozedUntil: {}, dismissedIds: [], completedIds: [] };
    setReminderState(next);
    persistReminderState(next);
  }, [persistReminderState]);

  // ---- Campaigns, Tasks, Notes ----
  const addCampaign = useCallback(
    (data: Omit<Campaign, "id" | "createdAt" | "updatedAt">): Campaign => {
      const now = new Date().toISOString();
      const id = createId("camp");
      const camp: Campaign = { ...data, id, createdAt: now, updatedAt: now };
      if (!assertAgencyAccess(data.clientId)) return camp;
      setCampaigns((prev) => [camp, ...prev]);
      void apiRequest("/campaigns", {
        method: "POST",
        body: JSON.stringify(camp),
      }).catch((err) => {
        setCampaigns((prev) => prev.filter((c) => c.id !== id));
        toast.error(err instanceof Error ? err.message : "Failed to save campaign.");
      });
      return camp;
    },
    [assertAgencyAccess]
  );

  const updateCampaign = useCallback(
    (id: string, patch: Partial<Campaign>) => {
      const target = campaigns.find((c) => c.id === id);
      if (!target || !assertAgencyAccess(target.clientId)) return;
      setCampaigns((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
        )
      );
      void apiRequest(`/campaigns/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }).catch(() => void refreshWorkspace());
    },
    [campaigns, assertAgencyAccess, refreshWorkspace]
  );

  const deleteCampaign = useCallback(
    (id: string) => {
      const target = campaigns.find((c) => c.id === id);
      if (!target || !assertAgencyAccess(target.clientId)) return;
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
      void apiRequest(`/campaigns/${id}`, { method: "DELETE" }).catch(() =>
        void refreshWorkspace()
      );
    },
    [campaigns, assertAgencyAccess, refreshWorkspace]
  );

  const addTask = useCallback(
    (data: Omit<Task, "id" | "createdAt" | "updatedAt">): Task => {
      const now = new Date().toISOString();
      const id = createId("task");
      const task: Task = { ...data, id, createdAt: now, updatedAt: now };
      if (!assertAgencyAccess(data.clientId)) return task;
      setTasks((prev) => [task, ...prev]);
      void apiRequest("/tasks", {
        method: "POST",
        body: JSON.stringify(task),
      }).catch((err) => {
        setTasks((prev) => prev.filter((t) => t.id !== id));
        toast.error(err instanceof Error ? err.message : "Failed to save task.");
      });
      return task;
    },
    [assertAgencyAccess]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      const target = tasks.find((t) => t.id === id);
      if (!target || !assertAgencyAccess(target.clientId)) return;
      setTasks((prev) =>
        prev.map((t) =>
          t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t
        )
      );
      void apiRequest(`/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }).catch(() => void refreshWorkspace());
    },
    [tasks, assertAgencyAccess, refreshWorkspace]
  );

  const deleteTask = useCallback(
    (id: string) => {
      const target = tasks.find((t) => t.id === id);
      if (!target || !assertAgencyAccess(target.clientId)) return;
      setTasks((prev) => prev.filter((t) => t.id !== id));
      void apiRequest(`/tasks/${id}`, { method: "DELETE" }).catch(() =>
        void refreshWorkspace()
      );
    },
    [tasks, assertAgencyAccess, refreshWorkspace]
  );

  const addClientNote = useCallback(
    (data: Omit<ClientNote, "id" | "createdAt" | "updatedAt">): ClientNote => {
      const now = new Date().toISOString();
      const id = createId("note");
      const note: ClientNote = { ...data, id, createdAt: now, updatedAt: now };
      if (!assertAgencyAccess(data.clientId)) return note;
      setClientNotes((prev) => [note, ...prev]);
      void apiRequest("/clients/notes", {
        method: "POST",
        body: JSON.stringify(note),
      }).catch(() => void refreshWorkspace());
      return note;
    },
    [assertAgencyAccess, refreshWorkspace]
  );

  const updateClientNote = useCallback(
    (id: string, patch: Partial<ClientNote>) => {
      const target = clientNotes.find((n) => n.id === id);
      if (!target || !assertAgencyAccess(target.clientId)) return;
      setClientNotes((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n
        )
      );
      void apiRequest(`/clients/notes/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }).catch(() => void refreshWorkspace());
    },
    [clientNotes, assertAgencyAccess, refreshWorkspace]
  );

  const deleteClientNote = useCallback(
    (id: string) => {
      const target = clientNotes.find((n) => n.id === id);
      if (!target || !assertAgencyAccess(target.clientId)) return;
      setClientNotes((prev) => prev.filter((n) => n.id !== id));
      void apiRequest(`/clients/notes/${id}`, { method: "DELETE" }).catch(() =>
        void refreshWorkspace()
      );
    },
    [clientNotes, assertAgencyAccess, refreshWorkspace]
  );

  // ---- Media (Cloudinary / Express) ----
  const uploadMediaFiles = useCallback(
    async (
      files: File[],
      options: MediaUploadOptions = { ownershipScope: "workspace" }
    ): Promise<MediaAssetWithUrl[]> => {
      if (
        !assertAgencyAccess(
          options.ownershipScope === "client" ? options.clientId : undefined
        )
      ) {
        return [];
      }

      const validFiles: File[] = [];
      for (const file of files) {
        if (!ALL_SUPPORTED_MEDIA_TYPES.includes(file.type)) {
          toast.error(`Unsupported file type "${file.name}".`);
          continue;
        }
        if (file.size > MAX_MEDIA_SIZE_BYTES) {
          toast.error(`"${file.name}" exceeds the 25 MB upload limit.`);
          continue;
        }
        validFiles.push(file);
      }
      if (validFiles.length === 0) return [];

      const form = new FormData();
      for (const f of validFiles) {
        form.append("files", f);
      }
      form.append("ownershipScope", options.ownershipScope);
      if (options.clientId) form.append("clientId", options.clientId);
      if (options.campaignId) form.append("campaignId", options.campaignId);
      if (options.description) form.append("description", options.description);
      if (options.tags?.length) form.append("tags", options.tags.join(","));

      const res = await apiRequest<{
        assets: MediaAsset[];
        storageProvider: string;
      }>("/media/upload", {
        method: "POST",
        body: form,
      });

      const uploaded = (res.assets ?? []).map(toMediaAssetWithUrl);
      setMediaAssets((prev) => [...uploaded, ...prev]);
      return uploaded;
    },
    [assertAgencyAccess]
  );

  const updateMediaAssetMetadata = useCallback(
    async (
      id: string,
      patch: Partial<
        Pick<
          MediaAsset,
          "ownershipScope" | "clientId" | "tags" | "campaignId" | "description"
        >
      >
    ) => {
      const target = mediaAssets.find((m) => m.id === id);
      if (!target || !assertAgencyAccess(target.clientId)) return;
      const res = await apiRequest<{ asset: MediaAsset }>(`/media/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setMediaAssets((prev) =>
        prev.map((m) => (m.id === id ? toMediaAssetWithUrl(res.asset) : m))
      );
    },
    [mediaAssets, assertAgencyAccess]
  );

  const removeMediaAsset = useCallback(
    async (id: string) => {
      const target = mediaAssets.find((m) => m.id === id);
      if (!target || !assertAgencyAccess(target.clientId)) return;
      await apiRequest(`/media/${id}`, { method: "DELETE" });
      setMediaAssets((prev) => prev.filter((m) => m.id !== id));
    },
    [mediaAssets, assertAgencyAccess]
  );

  const reassignLegacyRecords = useCallback(
    (targetClientId: string) => {
      if (!authUser || authUser.role !== "Super Admin") {
        toast.error("Only Super Admins can reassign legacy records.");
        return;
      }
      const legacyPosts = posts.filter((p) => p.clientId === LEGACY_CLIENT_ID);
      const legacyAccounts = accounts.filter((a) => a.clientId === LEGACY_CLIENT_ID);
      for (const p of legacyPosts) {
        updatePost(p.id, { clientId: targetClientId, legacyUnassigned: false });
      }
      for (const a of legacyAccounts) {
        updateAccount(a.id, { clientId: targetClientId, legacyUnassigned: false });
      }
      toast.success("Reassigned legacy records in MongoDB.");
    },
    [authUser, posts, accounts, updatePost, updateAccount]
  );

  // ---- Notifications, Preferences, AI ----
  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    void apiRequest(`/notifications/${id}/read`, { method: "PATCH" }).catch(
      () => {}
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    void apiRequest("/notifications/read-all", { method: "POST" }).catch(() => {});
  }, []);

  const clearNotifications = useCallback(() => {
    if (!assertAgencyAccess()) return;
    setNotifications([]);
    void apiRequest("/notifications/clear", { method: "POST" }).catch(() => {});
  }, [assertAgencyAccess]);

  const updatePreferences = useCallback(
    (updater: (prev: UserPreferences) => UserPreferences) => {
      setPreferences((prev) => {
        const next = updater(prev);
        void apiRequest("/preferences", {
          method: "PUT",
          body: JSON.stringify(next),
        }).catch(() => {});
        return next;
      });
    },
    []
  );

  const recordAiGeneration = useCallback(
    (
      record: Omit<AiGenerationRecord, "id" | "createdAt" | "isDemo"> & {
        isDemo?: boolean;
      }
    ): AiGenerationRecord => {
      const full: AiGenerationRecord = {
        ...record,
        id: createId("ai"),
        isDemo: record.isDemo ?? false,
        createdAt: new Date().toISOString(),
      };
      setAiHistory((prev) => [full, ...prev].slice(0, 40));
      return full;
    },
    []
  );

  // ---- Export / Import / Reset ----
  const buildExportBundle = useCallback((): StudioExportBundle => {
    return {
      schemaVersion: 3,
      exportedAt: new Date().toISOString(),
      appName: "Flowdesk",
      clients,
      brandKits,
      campaigns,
      tasks,
      clientNotes,
      templates,
      customReminders,
      accounts,
      posts,
      preferences,
      notifications,
      activities,
      aiHistory,
    };
  }, [
    clients,
    brandKits,
    campaigns,
    tasks,
    clientNotes,
    templates,
    customReminders,
    accounts,
    posts,
    preferences,
    notifications,
    activities,
    aiHistory,
  ]);

  const importExportBundle = useCallback(
    (rawJson: string): { ok: boolean; message: string } => {
      if (!authUser || authUser.role !== "Super Admin") {
        return {
          ok: false,
          message: "Only Super Admins can import workspace backups.",
        };
      }
      try {
        const parsed = studioExportBundleSchema.safeParse(JSON.parse(rawJson));
        if (!parsed.success) {
          return {
            ok: false,
            message: parsed.error.issues[0]?.message ?? "Invalid JSON backup schema.",
          };
        }
        void apiRequest("/workspace/import", {
          method: "POST",
          body: JSON.stringify(parsed.data),
        })
          .then(() => refreshWorkspace())
          .catch((err) => {
            toast.error(err instanceof Error ? err.message : "Import failed.");
          });
        return {
          ok: true,
          message: "Backup validated and queued for MongoDB import.",
        };
      } catch {
        return { ok: false, message: "Invalid JSON syntax." };
      }
    },
    [authUser, refreshWorkspace]
  );

  const resetAllDemoData = useCallback(async () => {
    if (!authUser || authUser.role !== "Super Admin") {
      toast.error("Only Super Admins can reset demo data.");
      return;
    }
    await apiRequest("/workspace/reset-demo", { method: "POST" });
    setSelectedClientId("all");
    await refreshWorkspace();
  }, [authUser, refreshWorkspace]);

  // ---- Derived Client-Safe Scope ----
  const safeSelectedClientId = useMemo(() => {
    if (!authUser) return "all";
    if (authUser.role === "Super Admin") return selectedClientId;
    if (authUser.role === "Client") return authUser.assignedClientIds[0] ?? "all";
    if (selectedClientId === "all") return "all";
    return authUser.assignedClientIds.includes(selectedClientId)
      ? selectedClientId
      : "all";
  }, [authUser, selectedClientId]);

  const smartReminders = useMemo(
    () =>
      authUser && authUser.role !== "Client"
        ? computeSmartReminders({
            clients,
            posts,
            tasks,
            accounts,
            customReminders,
            reminderState,
            preferences,
            clientScope: safeSelectedClientId,
          })
        : [],
    [
      authUser,
      clients,
      posts,
      tasks,
      accounts,
      customReminders,
      reminderState,
      preferences,
      safeSelectedClientId,
    ]
  );

  const analytics = useMemo(
    () => buildSimulatedAnalytics(clients, accounts, safeSelectedClientId),
    [clients, accounts, safeSelectedClientId]
  );

  const getClientAnalytics = useCallback(
    (clientId: string): AnalyticsRecord | null => {
      const client = clients.find((c) => c.id === clientId);
      if (!client) return null;
      return buildSimulatedAnalyticsForClient(client, accounts);
    },
    [clients, accounts]
  );

  const value: StudioContextValue = {
    isHydrated,
    isMediaLoading,
    databaseError,
    clients,
    brandKits,
    campaigns,
    tasks,
    clientNotes,
    templates,
    customReminders,
    pipelinePresets,
    reminderState,
    smartReminders,
    accounts,
    posts,
    mediaAssets,
    preferences,
    notifications,
    activities,
    aiHistory,
    selectedClientId: safeSelectedClientId,
    setSelectedClientId,
    globalSearch,
    setGlobalSearch,
    analytics,
    getClientAnalytics,
    addClient,
    updateClient,
    archiveClient,
    restoreClient,
    deleteClient,
    upsertBrandKit,
    addAccount,
    updateAccount,
    deleteAccount,
    createPost,
    updatePost,
    duplicatePost,
    deletePost,
    demoPublishPost,
    submitPostForApproval,
    recordApprovalDecision,
    movePostWorkflowStage,
    addTemplate,
    updateTemplate,
    duplicateTemplate,
    archiveTemplate,
    restoreTemplate,
    deleteTemplate,
    addPipelinePreset,
    deletePipelinePreset,
    addCustomReminder,
    updateCustomReminder,
    deleteCustomReminder,
    snoozeReminder,
    dismissReminder,
    completeReminder,
    resetDismissedReminders,
    addCampaign,
    updateCampaign,
    deleteCampaign,
    addTask,
    updateTask,
    deleteTask,
    addClientNote,
    updateClientNote,
    deleteClientNote,
    uploadMediaFiles,
    updateMediaAssetMetadata,
    removeMediaAsset,
    reassignLegacyRecords,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    updatePreferences,
    recordAiGeneration,
    buildExportBundle,
    importExportBundle,
    resetAllDemoData,
  };

  return (
    <StudioContext.Provider value={value}>{children}</StudioContext.Provider>
  );
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error("useStudio must be used inside StudioProvider.");
  }
  return ctx;
}
