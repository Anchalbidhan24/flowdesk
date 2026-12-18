export type PlatformId =
  | "instagram"
  | "facebook"
  | "youtube"
  | "linkedin"
  | "tiktok"
  | "pinterest"
  | "x";

export type PostStatus = "Draft" | "Scheduled" | "Published" | "Failed";

export type WorkflowStage =
  | "Ideas"
  | "Brief Ready"
  | "Writing"
  | "Designing"
  | "Internal Review"
  | "Client Approval"
  | "Approved"
  | "Scheduled"
  | "Published"
  | "Changes Requested"
  | "Rejected"
  | "Failed";

export type ContentFormat =
  | "Reel"
  | "Carousel"
  | "Story"
  | "Image"
  | "Video"
  | "Text";

export type ApprovalStatus =
  | "Not Submitted"
  | "Pending Review"
  | "Approved"
  | "Changes Requested"
  | "Rejected";

export interface ApprovalRecord {
  status: ApprovalStatus;
  submittedAt?: string;
  decisionAt?: string;
  reviewerName?: string;
  feedback?: string;
}

export type ConnectionStatus =
  | "Demo Connected"
  | "Needs Attention"
  | "Disconnected";

export type PastelVariant =
  | "pastel-dream"
  | "rose-petal"
  | "mint-breeze"
  | "sky-whisper";

export type ClientStatus =
  | "Lead"
  | "Onboarding"
  | "Active"
  | "Paused"
  | "Completed";

export interface Client {
  id: string;
  brandName: string;
  logoText: string;
  brandColor: string;
  logoImageUrl?: string;
  industry: string;
  contactName: string;
  email?: string;
  phone?: string;
  website?: string;
  status: ClientStatus;
  startDate: string; // YYYY-MM-DD
  contractEndDate?: string; // YYYY-MM-DD
  servicesProvided: string[];
  monthlyContentTarget: number;
  internalNotes: string;
  brandDescription: string;
  archived: boolean;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BrandKit {
  id: string;
  clientId: string;
  brandVoice: string;
  preferredLanguage: AiLanguage;
  targetAudience: string;
  industry: string;
  brandColors: string[];
  typographyPreferences: string;
  productsOrServices: string;
  keySellingPoints: string;
  contentPillars: string[];
  preferredCta: string;
  restrictedWords: string[];
  hashtagPreferences: string[];
  brandGuidelines: string;
  updatedAt: string;
}

export type CampaignStatus = "Planning" | "Active" | "Paused" | "Completed";

export interface Campaign {
  id: string;
  clientId: string;
  name: string;
  objective: string;
  description: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  platforms: PlatformId[];
  targetAudience: string;
  status: CampaignStatus;
  contentTarget: number;
  notes: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TaskPriority = "Low" | "Medium" | "High" | "Urgent";
export type TaskStatus = "To Do" | "In Progress" | "Waiting" | "Completed";

export interface Task {
  id: string;
  clientId: string;
  title: string;
  description: string;
  dueDate: string; // YYYY-MM-DD
  priority: TaskPriority;
  status: TaskStatus;
  category: string;
  relatedPostId?: string;
  relatedCampaignId?: string;
  internalNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientNote {
  id: string;
  clientId: string;
  title: string;
  content: string;
  category: "Internal" | "Meeting Summary" | "Strategy";
  createdAt: string;
  updatedAt: string;
}

export interface SocialAccount {
  id: string;
  clientId: string;
  platform: PlatformId;
  accountName: string;
  handle: string;
  connectionStatus: ConnectionStatus;
  isDemo: boolean;
  lastActivity: string;
  followersCount: number;
  bio: string;
  category: string;
  createdAt: string;
  updatedAt: string;
  integrationNote?: string;
  legacyUnassigned?: boolean;
}

export interface Post {
  id: string;
  clientId: string;
  campaignId?: string;
  title: string;
  caption: string;
  hashtags: string[];
  platforms: PlatformId[];
  mediaIds: string[];
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  contentPillar?: string;
  contentFormat?: ContentFormat;
  workflowStage?: WorkflowStage;
  priority?: TaskPriority;
  dueDate?: string; // YYYY-MM-DD
  assignee?: string;
  status: PostStatus;
  approval: ApprovalRecord;
  createdAt: string;
  updatedAt: string;
  notes?: string;
  publishOutcomeNote?: string;
  legacyUnassigned?: boolean;
}

export type MediaOwnershipScope = "workspace" | "client";

export interface MediaAsset {
  id: string;
  name: string;
  mimeType: string;
  mediaType: "image" | "video";
  sizeBytes: number;
  width?: number;
  height?: number;
  durationSeconds?: number;
  createdAt: string;
  isSamplePlaceholder: boolean;
  placeholderLabel?: string;
  placeholderColor?: string;
  ownershipScope: MediaOwnershipScope;
  clientId?: string;
  tags: string[];
  campaignId?: string;
  description: string;
  storageProvider?: "cloudinary" | "local-fallback" | "placeholder";
  url?: string;
  publicId?: string;
}

export interface DailyAnalyticsPoint {
  date: string;
  label: string;
  engagement: number;
  reach: number;
  impressions: number;
  followers: number;
  likes: number;
  comments: number;
  shares: number;
  clicks: number;
}

export interface PlatformAnalyticsItem {
  platform: PlatformId;
  engagement: number;
  reach: number;
  impressions: number;
  followers: number;
  growthPct: number;
  engagementRate: number;
}

export interface TopPerformingPost {
  id: string;
  clientId?: string;
  title: string;
  platform: PlatformId;
  publishedAt: string;
  likes: number;
  comments: number;
  shares: number;
  clicks: number;
  reach: number;
  engagementRate: number;
}

export interface AnalyticsRecord {
  clientId: string;
  isSimulated: true;
  disclaimer: string;
  totalEngagement: number;
  engagementRate: number;
  followerGrowthPct: number;
  totalFollowers: number;
  totalReach: number;
  totalImpressions: number;
  dailySeries: DailyAnalyticsPoint[];
  platformBreakdown: PlatformAnalyticsItem[];
  topPosts: TopPerformingPost[];
}

export interface AnalyticsSummary {
  isSimulated: true;
  disclaimer: string;
  totalEngagement: number;
  engagementRate: number;
  followerGrowthPct: number;
  totalFollowers: number;
  totalReach: number;
  totalImpressions: number;
  dailySeries: DailyAnalyticsPoint[];
  platformBreakdown: PlatformAnalyticsItem[];
  topPosts: TopPerformingPost[];
}

export interface ActivityEntry {
  id: string;
  clientId?: string;
  clientName?: string;
  type:
    | "post_created"
    | "post_scheduled"
    | "post_published_demo"
    | "post_updated"
    | "post_deleted"
    | "account_added"
    | "media_uploaded"
    | "ai_generated"
    | "client_created"
    | "client_updated"
    | "approval_updated"
    | "task_updated"
    | "campaign_updated";
  title: string;
  description: string;
  timestamp: string;
  platform?: PlatformId;
}

export interface StudioNotification {
  id: string;
  clientId?: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  category: "schedule" | "system" | "media" | "ai" | "approval" | "task";
  actionHref?: string;
}

export interface UserPreferences {
  profile: {
    displayName: string;
    email: string;
    role: string;
    studioName: string;
    bio: string;
  };
  appearance: {
    pastelVariant: PastelVariant;
    sidebarCollapsed: boolean;
    compactCards: boolean;
    showDemoBadges: boolean;
  };
  posting: {
    defaultPlatforms: PlatformId[];
    defaultScheduleTime: string;
    defaultHashtags: string[];
    autoAppendHashtags: boolean;
  };
  notifications: {
    scheduleReminders: boolean;
    queueAlerts: boolean;
    weeklySummary: boolean;
    reminderLeadHours?: number;
    overdueTaskAlerts?: boolean;
    approvalStallAlerts?: boolean;
  };
}

export type TemplateCategory =
  | "Social Media Post"
  | "Caption"
  | "Reel Script"
  | "Carousel Outline"
  | "Campaign Plan"
  | "Monthly Content Calendar"
  | "Task Checklist"
  | "Content Workflow"
  | "Client Onboarding";

export type TemplateScope = "workspace" | "client";

export interface CalendarBlueprintEntry {
  dayOffset: number;
  title: string;
  platform: PlatformId;
  format: ContentFormat;
  pillar: string;
  hook: string;
  cta: string;
}

export interface TaskChecklistBlueprintEntry {
  title: string;
  dayOffset: number;
  priority: TaskPriority;
  category: string;
  description: string;
}

export interface ContentTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  scope: TemplateScope;
  clientId?: string;
  platforms: PlatformId[];
  tags: string[];
  archived: boolean;
  isDemo?: boolean;

  // Social Post / Caption / Reel Script / Carousel fields
  scriptArchetype?: string;
  hook?: string;
  problem?: string;
  mainContent?: string;
  benefits?: string;
  proofPoints?: string;
  cta?: string;
  captionStructure?: string;
  hashtagSuggestions?: string[];
  mediaRequirements?: string;
  contentPillar?: string;
  postingNotes?: string;

  // Monthly Content Calendar blueprint
  calendarEntries?: CalendarBlueprintEntry[];

  // Task Checklist / Client Onboarding / Workflow blueprint
  checklistTasks?: TaskChecklistBlueprintEntry[];

  // Campaign Plan blueprint
  campaignBlueprint?: {
    objective: string;
    durationDays: number;
    contentTarget: number;
    targetAudience: string;
    notes: string;
  };

  // Content Workflow stages note
  workflowStages?: WorkflowStage[];

  createdAt: string;
  updatedAt: string;
}

export interface PipelineFilterPreset {
  id: string;
  name: string;
  clientId: string;
  platform: PlatformId | "all";
  format: ContentFormat | "all";
  stage: WorkflowStage | "all";
  onlyOverdue: boolean;
}

export interface CustomReminder {
  id: string;
  clientId?: string;
  title: string;
  notes: string;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:mm
  relatedPostId?: string;
  relatedTaskId?: string;
  status: "active" | "snoozed" | "completed" | "dismissed";
  snoozedUntil?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReminderStateMap {
  snoozedUntil: Record<string, string>;
  dismissedIds: string[];
  completedIds: string[];
}

export type AiGenerationMode =
  | "caption"
  | "hashtags"
  | "reel-ideas"
  | "calendar-ideas"
  | "hooks"
  | "cta"
  | "campaign-concepts";

export type AiTone =
  | "Professional"
  | "Friendly"
  | "Funny"
  | "Educational"
  | "Emotional";

export type AiLanguage = "English" | "Hindi" | "Hinglish";

export interface AiGenerationRecord {
  id: string;
  clientId?: string;
  mode: AiGenerationMode;
  tone: AiTone;
  language: AiLanguage;
  platform: PlatformId;
  prompt: string;
  outputs: string[];
  createdAt: string;
  isDemo: boolean;
}

export interface StudioExportBundle {
  schemaVersion: 1 | 2 | 3;
  exportedAt: string;
  appName: "Flowdesk" | "Cloudberry" | "SocialPilot Studio";
  clients?: Client[];
  brandKits?: BrandKit[];
  campaigns?: Campaign[];
  tasks?: Task[];
  clientNotes?: ClientNote[];
  templates?: ContentTemplate[];
  customReminders?: CustomReminder[];
  accounts: SocialAccount[];
  posts: Post[];
  preferences: UserPreferences;
  notifications: StudioNotification[];
  activities: ActivityEntry[];
  aiHistory: AiGenerationRecord[];
}
