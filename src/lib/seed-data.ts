import type {
  ActivityEntry,
  AiGenerationRecord,
  AnalyticsRecord,
  AnalyticsSummary,
  BrandKit,
  Campaign,
  Client,
  ClientNote,
  ContentTemplate,
  CustomReminder,
  PipelineFilterPreset,
  PlatformId,
  Post,
  SocialAccount,
  StudioNotification,
  Task,
  UserPreferences,
} from "@/types/socialpilot";
import { addDays, toIsoDateString } from "@/lib/formatters";

export const DEFAULT_TASK_TEMPLATES: {
  title: string;
  category: string;
  description: string;
  priority: Task["priority"];
}[] = [
  {
    title: "Collect client assets",
    category: "Onboarding & Assets",
    description:
      "Gather high-res product photos, brand logos, fonts, and raw video clips into the client Media Library.",
    priority: "High",
  },
  {
    title: "Prepare monthly content plan",
    category: "Strategy",
    description:
      "Map content pillars, key dates, and campaign themes for the upcoming month.",
    priority: "High",
  },
  {
    title: "Draft captions",
    category: "Copywriting",
    description:
      "Write platform-tailored captions aligned with the client Brand Kit tone and restricted words list.",
    priority: "Medium",
  },
  {
    title: "Design creatives",
    category: "Design",
    description:
      "Prepare carousels, reel covers, and feed visuals matching brand colors and typography.",
    priority: "Medium",
  },
  {
    title: "Submit posts for approval",
    category: "Approvals",
    description:
      "Move finalized drafts into Pending Review and log client feedback.",
    priority: "High",
  },
  {
    title: "Schedule approved posts",
    category: "Publishing",
    description:
      "Confirm dates, times, hashtags, and media attachments in the Publishing Queue.",
    priority: "Medium",
  },
  {
    title: "Prepare monthly performance report",
    category: "Reporting",
    description:
      "Export client analytics summary, campaign results, and next-month recommendations.",
    priority: "Medium",
  },
];

export function createInitialPreferences(): UserPreferences {
  return {
    profile: {
      displayName: "Maya Lin",
      email: "maya@flowdesk.app",
      role: "Agency Founder & Lead Strategist",
      studioName: "Flowdesk",
      bio: "Managing social media strategy, approvals, and content calendars for boutique lifestyle and education brands.",
    },
    appearance: {
      pastelVariant: "pastel-dream",
      sidebarCollapsed: false,
      compactCards: false,
      showDemoBadges: true,
    },
    posting: {
      defaultPlatforms: ["instagram", "linkedin"],
      defaultScheduleTime: "10:00",
      defaultHashtags: ["#Flowdesk", "#ContentStrategy"],
      autoAppendHashtags: false,
    },
    notifications: {
      scheduleReminders: true,
      queueAlerts: true,
      weeklySummary: true,
      reminderLeadHours: 24,
      overdueTaskAlerts: true,
      approvalStallAlerts: true,
    },
  };
}

export function createInitialClients(baseDate = new Date()): Client[] {
  const now = baseDate.toISOString();
  return [
    {
      id: "client_skincare",
      brandName: "Lumière Botanics",
      logoText: "LB",
      brandColor: "#E06B98",
      industry: "Skincare & Clean Beauty",
      contactName: "Claire Moreau",
      email: "claire@lumierebotanics.demo",
      phone: "+1 (555) 234-8910",
      website: "https://lumierebotanics.example",
      status: "Active",
      startDate: "2026-08-01",
      contractEndDate: "2027-07-31",
      servicesProvided: [
        "Content Strategy",
        "Reels Production",
        "Instagram & Pinterest Management",
      ],
      monthlyContentTarget: 16,
      internalNotes:
        "Prefers airy morning-light product photography. Avoid medical/dermatological cure claims.",
      brandDescription:
        "Botanical, refillable skincare crafted with cold-pressed plant oils and sensitive-skin formulas.",
      archived: false,
      isDemo: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "client_restaurant",
      brandName: "Saffron & Cedar",
      logoText: "SC",
      brandColor: "#DDA032",
      industry: "Restaurant & Hospitality",
      contactName: "Marco Rossi",
      email: "marco@saffroncedar.demo",
      phone: "+1 (555) 391-4420",
      website: "https://saffroncedar.example",
      status: "Active",
      startDate: "2026-09-15",
      servicesProvided: [
        "Seasonal Menu Launches",
        "Short-Form Video",
        "Community Calendar",
      ],
      monthlyContentTarget: 12,
      internalNotes:
        "Shoot new menu reels Thursdays 2–4 PM before dinner service. Highlight weekend brunch reservations.",
      brandDescription:
        "Neighborhood Mediterranean bistro celebrating wood-fired flatbreads, seasonal tasting menus, and warm hospitality.",
      archived: false,
      isDemo: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "client_fitness",
      brandName: "Pulse & Flow Studio",
      logoText: "PF",
      brandColor: "#3F9E78",
      industry: "Fitness & Wellness",
      contactName: "Elena Vance",
      email: "elena@pulseflow.demo",
      phone: "+1 (555) 608-1174",
      website: "https://pulseflow.example",
      status: "Onboarding",
      startDate: "2026-11-10",
      servicesProvided: [
        "Studio Launch Campaign",
        "TikTok & IG Reels",
        "Member Spotlights",
      ],
      monthlyContentTarget: 10,
      internalNotes:
        "Onboarding new January challenge campaign. Emphasize inclusive, low-impact movement over extreme weight loss.",
      brandDescription:
        "Boutique reformer Pilates and breathwork studio built around mindful strength and sustainable daily rituals.",
      archived: false,
      isDemo: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "client_education",
      brandName: "Brightpath Academy",
      logoText: "BA",
      brandColor: "#5B86E5",
      industry: "Digital Education",
      contactName: "Aarav Patel",
      email: "aarav@brightpath.demo",
      phone: "+1 (555) 740-9022",
      website: "https://brightpath.example",
      status: "Active",
      startDate: "2026-06-01",
      contractEndDate: "2027-05-31",
      servicesProvided: [
        "LinkedIn Thought Leadership",
        "YouTube Shorts",
        "Cohort Enrollment Campaigns",
      ],
      monthlyContentTarget: 14,
      internalNotes:
        "Cohort #14 enrollment closes mid-month. Keep tone encouraging, practical, and free of hype.",
      brandDescription:
        "Cohort-based online school helping career switchers master UX research, data literacy, and product storytelling.",
      archived: false,
      isDemo: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createInitialBrandKits(baseDate = new Date()): BrandKit[] {
  const now = baseDate.toISOString();
  return [
    {
      id: "bk_skincare",
      clientId: "client_skincare",
      brandVoice: "Calm, sensory, ingredient-transparent, and softly poetic",
      preferredLanguage: "English",
      targetAudience:
        "Mindful skincare shoppers ages 24–42 seeking gentle, refillable routines",
      industry: "Skincare & Clean Beauty",
      brandColors: ["#FFE8EF", "#E06B98", "#F4EEFF", "#35313D"],
      typographyPreferences: "Editorial serif headings paired with clean Inter body",
      productsOrServices:
        "Cloud Ceramide Dew Serum, Rosehip Barrier Balm, Refillable Glass Cleansers",
      keySellingPoints:
        "Dermatologist-tested gentle botanicals, 100% refillable glass packaging, fragrance-free sensitive care",
      contentPillars: [
        "AM/PM Rituals",
        "Ingredient Spotlight",
        "Refill Sustainability",
        "Texture & ASMR",
      ],
      preferredCta: "Save this ritual and explore the refillable routine via link in bio.",
      restrictedWords: ["cure", "miracle", "anti-aging", "instant results", "100% guaranteed"],
      hashtagPreferences: [
        "#LumiereBotanics",
        "#GentleSkincare",
        "#RefillableBeauty",
        "#BarrierCare",
      ],
      brandGuidelines:
        "Lead with tactile sensory language and clear step-by-step routines. Never make clinical disease claims.",
      updatedAt: now,
    },
    {
      id: "bk_restaurant",
      clientId: "client_restaurant",
      brandVoice: "Warm, appetizing, neighborhood-friendly, and inviting",
      preferredLanguage: "English",
      targetAudience:
        "Local food lovers, weekend brunch regulars, and small private-dining groups",
      industry: "Restaurant & Hospitality",
      brandColors: ["#FFF2D9", "#DDA032", "#FFE8EF", "#35313D"],
      typographyPreferences: "Warm classic headings with crisp menu-style details",
      productsOrServices:
        "Wood-fired flatbreads, seasonal tasting plates, Sunday courtyard brunch, Chef's table",
      keySellingPoints:
        "Locally sourced seasonal produce, house-fermented sourdough, cozy candlelit courtyard",
      contentPillars: [
        "Chef's Table BTS",
        "Seasonal Dishes",
        "Weekend Brunch",
        "Wine & Mocktail Pairings",
      ],
      preferredCta: "Tap the link in bio to reserve your weekend table before Friday.",
      restrictedWords: ["cheap", "fast food", "diet meal"],
      hashtagPreferences: [
        "#SaffronAndCedar",
        "#NeighborhoodBistro",
        "#SeasonalKitchen",
        "#WeekendBrunch",
      ],
      brandGuidelines:
        "Always mention reservation windows on weekend posts and spotlight ingredients from local farms.",
      updatedAt: now,
    },
    {
      id: "bk_fitness",
      clientId: "client_fitness",
      brandVoice: "Encouraging, grounded, restorative, and community-first",
      preferredLanguage: "English",
      targetAudience:
        "Busy professionals and beginners looking for mindful strength & mobility",
      industry: "Fitness & Wellness",
      brandColors: ["#DDF5E8", "#3F9E78", "#E4EEFF", "#35313D"],
      typographyPreferences: "Airy geometric sans-serif with generous spacing",
      productsOrServices:
        "Reformer Pilates classes, Breathwork & Mobility sessions, 21-Day Mindful Reset",
      keySellingPoints:
        "Small 8-person classes, posture-first coaching, calm sunlit studio atmosphere",
      contentPillars: [
        "Form Tips",
        "Member Stories",
        "Desk Mobility",
        "Studio Schedule",
      ],
      preferredCta: "Book your intro reformer session using our studio link.",
      restrictedWords: ["burn fat fast", "no pain no gain", "guilt-free", "beach body"],
      hashtagPreferences: [
        "#PulseAndFlow",
        "#MindfulMovement",
        "#ReformerPilates",
        "#SustainableStrength",
      ],
      brandGuidelines:
        "Focus on energy, posture, and sustainable consistency. Never use shame-based fitness language.",
      updatedAt: now,
    },
    {
      id: "bk_education",
      clientId: "client_education",
      brandVoice: "Clear, practical, mentor-like, and structured",
      preferredLanguage: "Hinglish",
      targetAudience:
        "Early-to-mid career professionals upskilling in UX, Product, and Data",
      industry: "Digital Education",
      brandColors: ["#E4EEFF", "#5B86E5", "#F4EEFF", "#35313D"],
      typographyPreferences: "Structured modern sans-serif with clear bullet hierarchy",
      productsOrServices:
        "8-Week UX Research Cohort, Product Storytelling Lab, Free Career Workshops",
      keySellingPoints:
        "Live mentor feedback, real portfolio projects, peer accountability cohorts",
      contentPillars: [
        "Portfolio Tear-Downs",
        "Career Frameworks",
        "Alumni Wins",
        "Live Workshop Invites",
      ],
      preferredCta: "Comment 'SYLLABUS' or visit our bio link to join the next live workshop.",
      restrictedWords: ["get rich quick", "guaranteed job", "overnight success"],
      hashtagPreferences: [
        "#BrightpathAcademy",
        "#CohortLearning",
        "#UXCareer",
        "#SkillBuilding",
      ],
      brandGuidelines:
        "Give one actionable framework per post. Support English and Hinglish mentor posts without exaggerated job guarantees.",
      updatedAt: now,
    },
  ];
}

export function createInitialAccounts(baseDate = new Date()): SocialAccount[] {
  const now = baseDate.toISOString();
  return [
    {
      id: "acc_skin_ig",
      clientId: "client_skincare",
      platform: "instagram",
      accountName: "Lumière Botanics",
      handle: "@lumierebotanics",
      connectionStatus: "Demo Connected",
      isDemo: true,
      lastActivity: "1 hour ago",
      followersCount: 28400,
      bio: "Refillable botanical skincare for calm daily rituals.",
      category: "Skincare",
      createdAt: now,
      updatedAt: now,
      integrationNote: "Demo client profile. Official Meta OAuth not configured.",
    },
    {
      id: "acc_skin_pin",
      clientId: "client_skincare",
      platform: "pinterest",
      accountName: "Lumière Skincare Moodboards",
      handle: "@lumiereskin",
      connectionStatus: "Demo Connected",
      isDemo: true,
      lastActivity: "Yesterday",
      followersCount: 15200,
      bio: "Ingredient guides, bathroom shelfie inspiration, and routine cards.",
      category: "Beauty",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "acc_rest_ig",
      clientId: "client_restaurant",
      platform: "instagram",
      accountName: "Saffron & Cedar Bistro",
      handle: "@saffronandcedar",
      connectionStatus: "Demo Connected",
      isDemo: true,
      lastActivity: "3 hours ago",
      followersCount: 11850,
      bio: "Wood-fired Mediterranean plates & Sunday courtyard brunch.",
      category: "Hospitality",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "acc_rest_fb",
      clientId: "client_restaurant",
      platform: "facebook",
      accountName: "Saffron & Cedar Neighborhood Bistro",
      handle: "fb.com/saffronandcedar",
      connectionStatus: "Demo Connected",
      isDemo: true,
      lastActivity: "2 days ago",
      followersCount: 6420,
      bio: "Reservations, seasonal menu announcements, and private dining.",
      category: "Hospitality",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "acc_fit_tt",
      clientId: "client_fitness",
      platform: "tiktok",
      accountName: "Pulse & Flow Studio",
      handle: "@pulseandflow",
      connectionStatus: "Needs Attention",
      isDemo: true,
      lastActivity: "4 days ago",
      followersCount: 9320,
      bio: "Reformer Pilates flows, desk stretches, and calm strength.",
      category: "Wellness",
      createdAt: now,
      updatedAt: now,
      integrationNote: "Demo status alert: review onboarding handle details.",
    },
    {
      id: "acc_fit_ig",
      clientId: "client_fitness",
      platform: "instagram",
      accountName: "Pulse & Flow",
      handle: "@pulseflow.studio",
      connectionStatus: "Demo Connected",
      isDemo: true,
      lastActivity: "Yesterday",
      followersCount: 7410,
      bio: "Small-group Pilates & breathwork studio.",
      category: "Wellness",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "acc_edu_li",
      clientId: "client_education",
      platform: "linkedin",
      accountName: "Brightpath Academy",
      handle: "company/brightpath-academy",
      connectionStatus: "Demo Connected",
      isDemo: true,
      lastActivity: "4 hours ago",
      followersCount: 19600,
      bio: "Cohort-based UX, Product, and Data programs with live mentors.",
      category: "Education",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "acc_edu_yt",
      clientId: "client_education",
      platform: "youtube",
      accountName: "Brightpath Learning Lab",
      handle: "@BrightpathLab",
      connectionStatus: "Demo Connected",
      isDemo: true,
      lastActivity: "2 days ago",
      followersCount: 12300,
      bio: "Weekly portfolio reviews and UX career breakdowns.",
      category: "Education",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "acc_edu_x",
      clientId: "client_education",
      platform: "x",
      accountName: "Brightpath Notes",
      handle: "@brightpath_edu",
      connectionStatus: "Demo Connected",
      isDemo: true,
      lastActivity: "Yesterday",
      followersCount: 5480,
      bio: "Daily product & UX micro-lessons.",
      category: "Education",
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createInitialCampaigns(baseDate = new Date()): Campaign[] {
  const today = toIsoDateString(baseDate);
  const nowIso = baseDate.toISOString();
  return [
    {
      id: "camp_skin_winter",
      clientId: "client_skincare",
      name: "Winter Barrier Glow Launch",
      objective: "Drive waitlist clicks & saves for the Refillable Ceramide Serum",
      description:
        "3-week educational carousel and texture reel series highlighting cold-weather skin barrier support.",
      startDate: addDays(today, -5),
      endDate: addDays(today, 16),
      platforms: ["instagram", "pinterest"],
      targetAudience: "Sensitive skin shoppers looking for gentle winter hydration",
      status: "Active",
      contentTarget: 8,
      notes: "Ensure all visuals showcase glass refill bottle.",
      isDemo: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "camp_rest_brunch",
      clientId: "client_restaurant",
      name: "Winter Courtyard Brunch Series",
      objective: "Increase Friday–Sunday table bookings by 20% (demo target)",
      description:
        "Weekly behind-the-scenes baking clips, seasonal menu spotlights, and reservation reminders.",
      startDate: addDays(today, -3),
      endDate: addDays(today, 21),
      platforms: ["instagram", "facebook"],
      targetAudience: "Local diners and weekend brunch groups",
      status: "Active",
      contentTarget: 6,
      notes: "Tag reservation link in every Thursday post.",
      isDemo: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "camp_fit_reset",
      clientId: "client_fitness",
      name: "21-Day Mindful Movement Reset",
      objective: "Fill 40 intro reformer spots for the upcoming studio challenge",
      description:
        "Low-impact mobility reels, coach introductions, and studio tour snippets.",
      startDate: addDays(today, 3),
      endDate: addDays(today, 24),
      platforms: ["instagram", "tiktok"],
      targetAudience: "Beginners & desk workers seeking gentle strength",
      status: "Planning",
      contentTarget: 8,
      notes: "Awaiting final filming date with Elena.",
      isDemo: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "camp_edu_cohort",
      clientId: "client_education",
      name: "Cohort #14 UX Enrollment",
      objective: "Convert workshop attendees into Cohort #14 applicants",
      description:
        "Mentor case studies, Hinglish FAQ clips, and alumni portfolio spotlights.",
      startDate: addDays(today, -7),
      endDate: addDays(today, 12),
      platforms: ["linkedin", "youtube", "x"],
      targetAudience: "Career switchers & junior product designers",
      status: "Active",
      contentTarget: 10,
      notes: "Highlight early-bird deadline 3 days prior to close.",
      isDemo: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function createInitialPosts(baseDate = new Date()): Post[] {
  const today = toIsoDateString(baseDate);
  const nowIso = baseDate.toISOString();

  return [
    {
      id: "post_skin_01",
      clientId: "client_skincare",
      campaignId: "camp_skin_winter",
      title: "3-Step Winter Barrier Ritual",
      caption:
        "Cold mornings call for calm hydration, not complicated routines.\n\n1. Warm water rinse\n2. Two drops of Cloud Ceramide Dew Serum\n3. Seal with Rosehip Barrier Balm\n\nSave this ritual and explore the refillable routine via link in bio.",
      hashtags: ["#LumiereBotanics", "#BarrierCare", "#RefillableBeauty"],
      platforms: ["instagram", "pinterest"],
      mediaIds: ["media_skin_serum"],
      scheduledDate: addDays(today, 1),
      scheduledTime: "09:30",
      contentPillar: "AM/PM Rituals",
      contentFormat: "Carousel",
      workflowStage: "Scheduled",
      priority: "High",
      dueDate: today,
      assignee: "Maya Lin",
      status: "Scheduled",
      approval: {
        status: "Approved",
        submittedAt: addDays(today, -2) + "T10:00:00.000Z",
        decisionAt: addDays(today, -1) + "T14:20:00.000Z",
        reviewerName: "Claire Moreau",
        feedback: "Love the gentle pacing—ready to schedule!",
      },
      createdAt: nowIso,
      updatedAt: nowIso,
      notes: "Use soft cream carousel cover.",
    },
    {
      id: "post_skin_02",
      clientId: "client_skincare",
      campaignId: "camp_skin_winter",
      title: "Cold-Pressed Rosehip Texture Reel",
      caption:
        "Wait until you see how effortlessly our refillable glass pump dispenses two silky drops—zero synthetic fragrance, just quiet botanical comfort.",
      hashtags: ["#LumiereBotanics", "#GentleSkincare"],
      platforms: ["instagram"],
      mediaIds: ["media_skin_texture"],
      scheduledDate: addDays(today, 3),
      scheduledTime: "18:00",
      contentPillar: "Texture & ASMR",
      contentFormat: "Reel",
      workflowStage: "Client Approval",
      priority: "High",
      dueDate: addDays(today, 1),
      assignee: "Maya Lin",
      status: "Draft",
      approval: {
        status: "Pending Review",
        submittedAt: nowIso,
        reviewerName: "Claire Moreau",
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "post_skin_03",
      clientId: "client_skincare",
      campaignId: "camp_skin_winter",
      title: "Refill Pouch Launch Recap",
      caption:
        "Every glass serum bottle you refill saves 78% packaging weight. Thank you for making slow beauty part of your shelf.",
      hashtags: ["#RefillableBeauty", "#LumiereBotanics"],
      platforms: ["instagram", "pinterest"],
      mediaIds: ["media_skin_serum"],
      scheduledDate: addDays(today, -2),
      scheduledTime: "10:30",
      contentPillar: "Refill Sustainability",
      contentFormat: "Image",
      workflowStage: "Published",
      priority: "Medium",
      dueDate: addDays(today, -2),
      assignee: "Maya Lin",
      status: "Published",
      approval: {
        status: "Approved",
        submittedAt: addDays(today, -5) + "T09:00:00.000Z",
        decisionAt: addDays(today, -4) + "T11:30:00.000Z",
        reviewerName: "Claire Moreau",
      },
      createdAt: nowIso,
      updatedAt: nowIso,
      publishOutcomeNote: "Demo published in Flowdesk workspace.",
    },
    {
      id: "post_rest_01",
      clientId: "client_restaurant",
      campaignId: "camp_rest_brunch",
      title: "Sourdough Flatbread & Fig Brunch",
      caption:
        "Fresh out of the wood oven this Sunday: charred sourdough flatbread with whipped ricotta, roasted figs, and rosemary honey.\n\nTap the link in bio to reserve your weekend table before Friday.",
      hashtags: ["#SaffronAndCedar", "#WeekendBrunch", "#SeasonalKitchen"],
      platforms: ["instagram", "facebook"],
      mediaIds: ["media_rest_brunch"],
      scheduledDate: today,
      scheduledTime: "17:30",
      contentPillar: "Weekend Brunch",
      contentFormat: "Image",
      workflowStage: "Scheduled",
      priority: "High",
      dueDate: today,
      assignee: "Maya Lin",
      status: "Scheduled",
      approval: {
        status: "Approved",
        submittedAt: addDays(today, -2) + "T12:00:00.000Z",
        decisionAt: addDays(today, -1) + "T16:15:00.000Z",
        reviewerName: "Marco Rossi",
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "post_rest_02",
      clientId: "client_restaurant",
      campaignId: "camp_rest_brunch",
      title: "Chef Marco's Citrus Olive Oil Cake",
      caption:
        "Three ingredients make our winter courtyard dessert unforgettable: cold-pressed Meyer lemon, almond flour, and cardamom syrup.",
      hashtags: ["#SaffronAndCedar", "#NeighborhoodBistro"],
      platforms: ["instagram"],
      mediaIds: ["media_rest_brunch"],
      scheduledDate: addDays(today, 4),
      scheduledTime: "13:00",
      contentPillar: "Seasonal Dishes",
      contentFormat: "Image",
      workflowStage: "Changes Requested",
      priority: "Urgent",
      dueDate: addDays(today, -1),
      assignee: "Maya Lin",
      status: "Draft",
      approval: {
        status: "Changes Requested",
        submittedAt: addDays(today, -2) + "T09:30:00.000Z",
        decisionAt: addDays(today, -1) + "T10:10:00.000Z",
        reviewerName: "Marco Rossi",
        feedback: "Can we mention our gluten-free almond crust option too?",
      },
      createdAt: nowIso,
      updatedAt: nowIso,
      notes: "Update caption to include gluten-free note and resubmit.",
    },
    {
      id: "post_fit_01",
      clientId: "client_fitness",
      campaignId: "camp_fit_reset",
      title: "5-Minute Desk Shoulder Unwind",
      caption:
        "If your shoulders have been creeping toward your ears all afternoon, pause for 3 slow reformer-inspired thoracic openers right by your desk.\n\nBook your intro reformer session using our studio link.",
      hashtags: ["#PulseAndFlow", "#MindfulMovement", "#DeskMobility"],
      platforms: ["instagram", "tiktok"],
      mediaIds: ["media_fit_studio"],
      scheduledDate: addDays(today, 2),
      scheduledTime: "08:30",
      contentPillar: "Desk Mobility",
      contentFormat: "Reel",
      workflowStage: "Client Approval",
      priority: "Medium",
      dueDate: addDays(today, 1),
      assignee: "Maya Lin",
      status: "Draft",
      approval: {
        status: "Pending Review",
        submittedAt: nowIso,
        reviewerName: "Elena Vance",
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "post_fit_02",
      clientId: "client_fitness",
      campaignId: "camp_fit_reset",
      title: "Morning Reformer Teaser Clip",
      caption:
        "8 reformers, morning sun, and coaches who meet your body exactly where it is today.",
      hashtags: ["#ReformerPilates", "#PulseAndFlow"],
      platforms: ["tiktok", "instagram"],
      mediaIds: ["media_fit_studio"],
      scheduledDate: addDays(today, -3),
      scheduledTime: "19:00",
      contentPillar: "Studio Schedule",
      contentFormat: "Reel",
      workflowStage: "Failed",
      priority: "Urgent",
      dueDate: addDays(today, -3),
      assignee: "Maya Lin",
      status: "Failed",
      approval: {
        status: "Approved",
        decisionAt: addDays(today, -4) + "T12:00:00.000Z",
        reviewerName: "Elena Vance",
      },
      createdAt: nowIso,
      updatedAt: nowIso,
      publishOutcomeNote:
        "Demo failure: TikTok profile (@pulseandflow) marked 'Needs Attention'.",
    },
    {
      id: "post_edu_01",
      clientId: "client_education",
      campaignId: "camp_edu_cohort",
      title: "3 Portfolio Mistakes UX Candidates Make",
      caption:
        "Hiring managers don't need 40 screens of wireframes—they want to see how you made tough trade-offs.\n\n1. State the user problem in 2 lines\n2. Show one messy pivot you caught early\n3. Share measurable outcomes\n\nComment 'SYLLABUS' or visit our bio link to join the next live workshop.",
      hashtags: ["#BrightpathAcademy", "#UXCareer", "#CohortLearning"],
      platforms: ["linkedin", "x"],
      mediaIds: ["media_edu_card"],
      scheduledDate: addDays(today, 1),
      scheduledTime: "11:00",
      contentPillar: "Portfolio Tear-Downs",
      contentFormat: "Carousel",
      workflowStage: "Scheduled",
      priority: "High",
      dueDate: today,
      assignee: "Maya Lin",
      status: "Scheduled",
      approval: {
        status: "Approved",
        submittedAt: addDays(today, -3) + "T08:00:00.000Z",
        decisionAt: addDays(today, -2) + "T15:00:00.000Z",
        reviewerName: "Aarav Patel",
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "post_edu_02",
      clientId: "client_education",
      campaignId: "camp_edu_cohort",
      title: "Cohort #13 Alumni Story — Priya's Case Study",
      caption:
        "From self-taught Figma enthusiast to leading user interviews at a fintech team—see how structured mentor critiques helped Priya sharpen her story.",
      hashtags: ["#BrightpathAcademy", "#SkillBuilding"],
      platforms: ["linkedin", "youtube"],
      mediaIds: ["media_edu_card"],
      scheduledDate: addDays(today, -1),
      scheduledTime: "14:00",
      contentPillar: "Alumni Wins",
      contentFormat: "Video",
      workflowStage: "Published",
      priority: "Medium",
      dueDate: addDays(today, -1),
      assignee: "Maya Lin",
      status: "Published",
      approval: {
        status: "Approved",
        decisionAt: addDays(today, -3) + "T17:00:00.000Z",
        reviewerName: "Aarav Patel",
      },
      createdAt: nowIso,
      updatedAt: nowIso,
      publishOutcomeNote: "Demo published in Flowdesk workspace.",
    },
    {
      id: "post_edu_03",
      clientId: "client_education",
      campaignId: "camp_edu_cohort",
      title: "Weekend Hinglish Q&A: UX vs Product",
      caption:
        "Bahut log poochte hain UX Research aur Product Management mein kaunsa path choose karein—aaj ke live breakdown mein simple checklist share kar rahe hain.",
      hashtags: ["#BrightpathAcademy", "#CareerFrameworks"],
      platforms: ["linkedin"],
      mediaIds: ["media_edu_card"],
      scheduledDate: addDays(today, 5),
      scheduledTime: "10:30",
      contentPillar: "Career Frameworks",
      contentFormat: "Text",
      workflowStage: "Writing",
      priority: "Medium",
      dueDate: addDays(today, 3),
      assignee: "Maya Lin",
      status: "Draft",
      approval: {
        status: "Not Submitted",
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "post_skin_04",
      clientId: "client_skincare",
      campaignId: "camp_skin_winter",
      title: "Ceramide vs Hyaluronic Acid Myth Carousel",
      caption:
        "Quick science-light skincare myth check for dry winter air—why pairing humectants with ceramide barrier balms locks in soft hydration.",
      hashtags: ["#LumiereBotanics", "#IngredientSpotlight"],
      platforms: ["instagram", "pinterest"],
      mediaIds: [],
      scheduledDate: addDays(today, 6),
      scheduledTime: "11:00",
      contentPillar: "Ingredient Spotlight",
      contentFormat: "Carousel",
      workflowStage: "Designing",
      priority: "Medium",
      dueDate: addDays(today, 2),
      assignee: "Maya Lin",
      status: "Draft",
      approval: { status: "Not Submitted" },
      createdAt: nowIso,
      updatedAt: nowIso,
      notes: "Slide 1 uses berry pink pastel frame.",
    },
    {
      id: "post_rest_03",
      clientId: "client_restaurant",
      campaignId: "camp_rest_brunch",
      title: "Thursday Prep Kitchen Espresso Tonic Reel",
      caption:
        "Concept: 20-second overhead pour of rosemary syrup, blood orange slice, and double espresso over crushed ice.",
      hashtags: ["#SaffronAndCedar"],
      platforms: ["instagram"],
      mediaIds: [],
      scheduledDate: addDays(today, 8),
      scheduledTime: "15:00",
      contentPillar: "Chef's Table BTS",
      contentFormat: "Reel",
      workflowStage: "Ideas",
      priority: "Low",
      dueDate: addDays(today, 5),
      assignee: "Maya Lin",
      status: "Draft",
      approval: { status: "Not Submitted" },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "post_edu_04",
      clientId: "client_education",
      campaignId: "camp_edu_cohort",
      title: "Live UX Workshop Brief & Invite",
      caption:
        "Brief ready for Thursday workshop invite: highlight 45-minute live portfolio critique, Q&A for career switchers, and link to register.",
      hashtags: ["#BrightpathAcademy", "#UXCareer"],
      platforms: ["linkedin", "x"],
      mediaIds: ["media_edu_card"],
      scheduledDate: addDays(today, 4),
      scheduledTime: "09:00",
      contentPillar: "Live Workshop Invites",
      contentFormat: "Image",
      workflowStage: "Internal Review",
      priority: "High",
      dueDate: addDays(today, 1),
      assignee: "Maya Lin",
      status: "Draft",
      approval: { status: "Not Submitted" },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function createInitialTasks(baseDate = new Date()): Task[] {
  const today = toIsoDateString(baseDate);
  const nowIso = baseDate.toISOString();
  return [
    {
      id: "task_01",
      clientId: "client_skincare",
      title: "Finalize Winter Barrier carousel slides",
      description: "Export 5 pastel frames for Claire's final approval check.",
      dueDate: addDays(today, 1),
      priority: "High",
      status: "In Progress",
      category: "Design",
      relatedCampaignId: "camp_skin_winter",
      relatedPostId: "post_skin_02",
      internalNotes: "Include refill bottle comparison slide.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "task_02",
      clientId: "client_restaurant",
      title: "Revise Citrus Cake caption per Marco's feedback",
      description: "Add gluten-free almond crust note and resubmit for approval.",
      dueDate: addDays(today, -1), // intentionally overdue sample
      priority: "Urgent",
      status: "Waiting",
      category: "Approvals",
      relatedCampaignId: "camp_rest_brunch",
      relatedPostId: "post_rest_02",
      internalNotes: "Follow up after Thursday prep shoot.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "task_03",
      clientId: "client_fitness",
      title: "Collect studio onboarding photos & trainer bios",
      description: "Upload raw studio clips to Pulse & Flow Media Library.",
      dueDate: addDays(today, 2),
      priority: "High",
      status: "To Do",
      category: "Onboarding & Assets",
      relatedCampaignId: "camp_fit_reset",
      internalNotes: "Confirm TikTok account reconnection during check-in.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "task_04",
      clientId: "client_education",
      title: "Prepare Cohort #14 monthly performance report",
      description: "Export client CSV & summary slides for Aarav's Tuesday review.",
      dueDate: addDays(today, 4),
      priority: "Medium",
      status: "To Do",
      category: "Reporting",
      relatedCampaignId: "camp_edu_cohort",
      internalNotes: "Highlight LinkedIn carousel click-through growth.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "task_05",
      clientId: "client_skincare",
      title: "Schedule approved refill recap post",
      description: "Confirmed and demo-published in queue.",
      dueDate: addDays(today, -2),
      priority: "Medium",
      status: "Completed",
      category: "Publishing",
      relatedPostId: "post_skin_03",
      internalNotes: "",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function createInitialClientNotes(baseDate = new Date()): ClientNote[] {
  const nowIso = baseDate.toISOString();
  return [
    {
      id: "note_skin_1",
      clientId: "client_skincare",
      title: "Monthly Brand Check-In Summary",
      content:
        "Claire loved the calmer minimalist grid direction. Prioritizing refill education and morning texture reels for December.",
      category: "Meeting Summary",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "note_rest_1",
      clientId: "client_restaurant",
      title: "Kitchen Shoot Schedule Reminder",
      content:
        "Best natural window light in the dining room is 2:15 PM – 3:30 PM on Thursdays before dinner prep.",
      category: "Internal",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "note_fit_1",
      clientId: "client_fitness",
      title: "Launch Positioning Notes",
      content:
        "Keep messaging focused on posture, stress relief, and welcoming beginner classes. Avoid intense transformation language.",
      category: "Strategy",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "note_edu_1",
      clientId: "client_education",
      title: "Cohort #14 Messaging Angles",
      content:
        "Hinglish explainer posts on LinkedIn had strong saves last month. Pair each workshop invite with a concrete portfolio checklist.",
      category: "Strategy",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function createInitialNotifications(
  baseDate = new Date()
): StudioNotification[] {
  const now = baseDate.getTime();
  return [
    {
      id: "notif_1",
      clientId: "client_skincare",
      title: "Post Pending Client Review",
      message:
        'Lumière Botanics: "Cold-Pressed Rosehip Texture Reel" is awaiting Claire Moreau\'s review.',
      timestamp: new Date(now - 25 * 60 * 1000).toISOString(),
      read: false,
      category: "approval",
      actionHref: "/clients/client_skincare",
    },
    {
      id: "notif_2",
      clientId: "client_restaurant",
      title: "Changes Requested on Saffron & Cedar Post",
      message:
        'Marco Rossi requested adding the gluten-free almond crust note to "Chef Marco\'s Citrus Olive Oil Cake".',
      timestamp: new Date(now - 2 * 3600 * 1000).toISOString(),
      read: false,
      category: "approval",
      actionHref: "/create?edit=post_rest_02",
    },
    {
      id: "notif_3",
      clientId: "client_fitness",
      title: "Demo Account Needs Attention",
      message:
        "Pulse & Flow Studio TikTok (@pulseandflow) is marked 'Needs Attention' in demo workspace.",
      timestamp: new Date(now - 5 * 3600 * 1000).toISOString(),
      read: false,
      category: "system",
      actionHref: "/accounts",
    },
  ];
}

export function createInitialActivities(
  baseDate = new Date()
): ActivityEntry[] {
  const now = baseDate.getTime();
  return [
    {
      id: "act_1",
      clientId: "client_skincare",
      clientName: "Lumière Botanics",
      type: "approval_updated",
      title: "Approved 3-Step Winter Barrier Ritual",
      description: "Claire Moreau approved for Instagram & Pinterest",
      timestamp: new Date(now - 40 * 60 * 1000).toISOString(),
      platform: "instagram",
    },
    {
      id: "act_2",
      clientId: "client_restaurant",
      clientName: "Saffron & Cedar",
      type: "post_scheduled",
      title: "Scheduled Sourdough Flatbread & Fig Brunch",
      description: "Planned for today at 17:30",
      timestamp: new Date(now - 3 * 3600 * 1000).toISOString(),
      platform: "instagram",
    },
    {
      id: "act_3",
      clientId: "client_education",
      clientName: "Brightpath Academy",
      type: "post_published_demo",
      title: "Demo Published Alumni Case Study",
      description: "Recorded on LinkedIn & YouTube",
      timestamp: new Date(now - 10 * 3600 * 1000).toISOString(),
      platform: "linkedin",
    },
    {
      id: "act_4",
      clientId: "client_fitness",
      clientName: "Pulse & Flow Studio",
      type: "task_updated",
      title: "Created onboarding asset checklist",
      description: "21-Day Mindful Movement Reset planning",
      timestamp: new Date(now - 24 * 3600 * 1000).toISOString(),
      platform: "tiktok",
    },
  ];
}

export function createInitialAiHistory(): AiGenerationRecord[] {
  return [
    {
      id: "ai_sample_1",
      clientId: "client_skincare",
      mode: "caption",
      tone: "Friendly",
      language: "English",
      platform: "instagram",
      prompt: "Winter barrier hydration ritual with refillable serum",
      outputs: [
        "Sharing a warm behind-the-scenes peek at Winter barrier hydration ritual with refillable serum.\n\n• Crafted in Lumière Botanics's voice (Calm, sensory, ingredient-transparent)\n• Tailored for: Mindful skincare shoppers ages 24–42\n\nSave this ritual and explore the refillable routine via link in bio.",
      ],
      createdAt: "2026-12-04T10:00:00.000Z",
      isDemo: true,
    },
  ];
}

function buildDailySeriesForScale(
  baseDate: Date,
  scale: number,
  followerBase: number,
  phaseOffset: number
) {
  return Array.from({ length: 30 }).map((_, index) => {
    const dayOffset = index - 29;
    const d = new Date(baseDate);
    d.setDate(d.getDate() + dayOffset);
    const label = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    const wave =
      Math.sin((index + phaseOffset) * 0.45) * 140 +
      Math.cos((index + phaseOffset) * 0.25) * 70;
    const engagement = Math.max(
      60,
      Math.round((520 + index * 14 + wave) * scale)
    );
    const reach = Math.round(engagement * 11.8);
    const impressions = Math.round(reach * 1.36);
    const likes = Math.round(engagement * 0.69);
    const comments = Math.round(engagement * 0.13);
    const shares = Math.round(engagement * 0.11);
    const clicks = Math.round(engagement * 0.07);
    const followers =
      followerBase + index * Math.round(18 * scale) + Math.round(index * 4);

    return {
      date: toIsoDateString(d),
      label,
      engagement,
      reach,
      impressions,
      followers,
      likes,
      comments,
      shares,
      clicks,
    };
  });
}

export function buildSimulatedAnalyticsForClient(
  client: Client,
  accounts: SocialAccount[],
  baseDate = new Date()
): AnalyticsRecord {
  const clientAccounts = accounts.filter((a) => a.clientId === client.id);
  const followerBase = Math.max(
    1800,
    clientAccounts.reduce((sum, a) => sum + a.followersCount, 0)
  );
  const hashNum = client.id
    .split("")
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const scale = Math.max(0.45, Math.min(1.6, followerBase / 28000));
  const dailySeries = buildDailySeriesForScale(
    baseDate,
    scale,
    followerBase - 420,
    hashNum % 7
  );

  const totalEngagement = dailySeries.reduce((s, p) => s + p.engagement, 0);
  const totalReach = dailySeries.reduce((s, p) => s + p.reach, 0);
  const totalImpressions = dailySeries.reduce((s, p) => s + p.impressions, 0);

  const platforms: PlatformId[] =
    clientAccounts.length > 0
      ? Array.from(new Set(clientAccounts.map((a) => a.platform)))
      : ["instagram"];

  const platformBreakdown = platforms.map((pl, idx) => {
    const share = idx === 0 ? 0.55 : 0.45 / Math.max(1, platforms.length - 1);
    const accFollowers = clientAccounts
      .filter((a) => a.platform === pl)
      .reduce((s, a) => s + a.followersCount, 0);
    return {
      platform: pl,
      engagement: Math.round(totalEngagement * share),
      reach: Math.round(totalReach * share),
      impressions: Math.round(totalImpressions * share),
      followers: accFollowers || Math.round(followerBase * share),
      growthPct: Number((4.2 + ((hashNum + idx * 3) % 5) * 0.9).toFixed(1)),
      engagementRate: Number((3.9 + ((hashNum + idx) % 4) * 0.6).toFixed(1)),
    };
  });

  return {
    clientId: client.id,
    isSimulated: true,
    disclaimer: `Simulated demo analytics for ${client.brandName}. Connect official platform APIs on a secure backend for live metrics.`,
    totalEngagement,
    engagementRate: Number((4.1 + (hashNum % 3) * 0.6).toFixed(1)),
    followerGrowthPct: Number((4.8 + (hashNum % 4) * 0.8).toFixed(1)),
    totalFollowers: followerBase,
    totalReach,
    totalImpressions,
    dailySeries,
    platformBreakdown,
    topPosts: [
      {
        id: `top_${client.id}_1`,
        clientId: client.id,
        title: `${client.brandName} — Flagship Carousel`,
        platform: platforms[0],
        publishedAt: "2 days ago",
        likes: Math.round(980 * scale),
        comments: Math.round(84 * scale),
        shares: Math.round(145 * scale),
        clicks: Math.round(210 * scale),
        reach: Math.round(18400 * scale),
        engagementRate: 6.2,
      },
      {
        id: `top_${client.id}_2`,
        clientId: client.id,
        title: `${client.brandName} — Behind-the-Scenes Story`,
        platform: platforms[1] ?? platforms[0],
        publishedAt: "5 days ago",
        likes: Math.round(740 * scale),
        comments: Math.round(62 * scale),
        shares: Math.round(98 * scale),
        clicks: Math.round(164 * scale),
        reach: Math.round(14200 * scale),
        engagementRate: 5.4,
      },
    ],
  };
}

export function buildSimulatedAnalytics(
  clients: Client[] = createInitialClients(),
  accounts: SocialAccount[] = createInitialAccounts(),
  clientScope = "all",
  baseDate = new Date()
): AnalyticsSummary {
  const scopedClients =
    clientScope === "all"
      ? clients.filter((c) => !c.archived)
      : clients.filter((c) => c.id === clientScope);

  if (scopedClients.length === 0) {
    return {
      isSimulated: true,
      disclaimer:
        "No active clients in current scope. Simulated analytics will appear once a client is selected or added.",
      totalEngagement: 0,
      engagementRate: 0,
      followerGrowthPct: 0,
      totalFollowers: 0,
      totalReach: 0,
      totalImpressions: 0,
      dailySeries: [],
      platformBreakdown: [],
      topPosts: [],
    };
  }

  if (scopedClients.length === 1 && clientScope !== "all") {
    return buildSimulatedAnalyticsForClient(
      scopedClients[0],
      accounts,
      baseDate
    );
  }

  const perClient = scopedClients.map((c) =>
    buildSimulatedAnalyticsForClient(c, accounts, baseDate)
  );

  const dailySeries = perClient[0].dailySeries.map((pt, idx) => ({
    ...pt,
    engagement: perClient.reduce((s, r) => s + r.dailySeries[idx].engagement, 0),
    reach: perClient.reduce((s, r) => s + r.dailySeries[idx].reach, 0),
    impressions: perClient.reduce((s, r) => s + r.dailySeries[idx].impressions, 0),
    followers: perClient.reduce((s, r) => s + r.dailySeries[idx].followers, 0),
    likes: perClient.reduce((s, r) => s + r.dailySeries[idx].likes, 0),
    comments: perClient.reduce((s, r) => s + r.dailySeries[idx].comments, 0),
    shares: perClient.reduce((s, r) => s + r.dailySeries[idx].shares, 0),
    clicks: perClient.reduce((s, r) => s + r.dailySeries[idx].clicks, 0),
  }));

  const platformMap = new Map<PlatformId, AnalyticsSummary["platformBreakdown"][number]>();
  for (const rec of perClient) {
    for (const item of rec.platformBreakdown) {
      const prev = platformMap.get(item.platform);
      if (!prev) {
        platformMap.set(item.platform, { ...item });
      } else {
        platformMap.set(item.platform, {
          platform: item.platform,
          engagement: prev.engagement + item.engagement,
          reach: prev.reach + item.reach,
          impressions: prev.impressions + item.impressions,
          followers: prev.followers + item.followers,
          growthPct: Number(((prev.growthPct + item.growthPct) / 2).toFixed(1)),
          engagementRate: Number(
            ((prev.engagementRate + item.engagementRate) / 2).toFixed(1)
          ),
        });
      }
    }
  }

  return {
    isSimulated: true,
    disclaimer:
      "Simulated cross-client agency analytics for planning and reporting previews. Official platform metrics require server-side API connections.",
    totalEngagement: perClient.reduce((s, r) => s + r.totalEngagement, 0),
    engagementRate: Number(
      (
        perClient.reduce((s, r) => s + r.engagementRate, 0) / perClient.length
      ).toFixed(1)
    ),
    followerGrowthPct: Number(
      (
        perClient.reduce((s, r) => s + r.followerGrowthPct, 0) / perClient.length
      ).toFixed(1)
    ),
    totalFollowers: perClient.reduce((s, r) => s + r.totalFollowers, 0),
    totalReach: perClient.reduce((s, r) => s + r.totalReach, 0),
    totalImpressions: perClient.reduce((s, r) => s + r.totalImpressions, 0),
    dailySeries,
    platformBreakdown: Array.from(platformMap.values()),
    topPosts: perClient.flatMap((r) => r.topPosts).slice(0, 6),
  };
}

export function createInitialTemplates(baseDate = new Date()): ContentTemplate[] {
  const nowIso = baseDate.toISOString();
  return [
    {
      id: "tpl_post_launch",
      name: "Product / Feature Launch Post",
      category: "Social Media Post",
      description:
        "Versatile launch announcement with hook, core benefit bullets, and Brand Kit CTA.",
      scope: "workspace",
      platforms: ["instagram", "linkedin", "facebook"],
      tags: ["launch", "product", "conversion"],
      archived: false,
      isDemo: true,
      hook: "Introducing {{campaign_name}} for {{target_audience}}.",
      problem: "Tired of complicated workflows that slow down your daily routine?",
      mainContent:
        "At {{brand_name}}, we crafted a calmer way forward with {{benefits}}.",
      benefits: "Gentle daily consistency, clear results, zero clutter",
      proofPoints: "Loved by our community across {{platform}}",
      cta: "{{call_to_action}}",
      captionStructure:
        "{{hook}}\n\n{{problem}}\n\n{{main_content}}\n\nKey highlights:\n• {{benefits}}\n• {{proof_points}}\n\n{{call_to_action}}",
      hashtagSuggestions: ["#LaunchDay", "#BrandStory", "#NewRelease"],
      mediaRequirements: "1 hero square/vertical visual + 2 detail close-ups (1080×1350)",
      contentPillar: "Product & Launch",
      postingNotes: "Pair with link-in-bio update on {{scheduled_date}}.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tpl_reel_edu",
      name: "Educational Reel Script (3-Step Breakdown)",
      category: "Reel Script",
      scriptArchetype: "Educational reel",
      description:
        "30–45 second talking-head or b-roll reel teaching one repeatable framework.",
      scope: "workspace",
      platforms: ["instagram", "tiktok", "youtube"],
      tags: ["reel", "educational", "tutorial"],
      archived: false,
      isDemo: true,
      hook: "Stop doing {{problem}} if you want better results with {{brand_name}}.",
      problem: "guessing what works every week",
      mainContent:
        "Step 1: Audit your baseline.\nStep 2: Apply {{benefits}}.\nStep 3: Review weekly metrics.",
      benefits: "clarity, repeatable habits, and calm consistency",
      proofPoints: "Tested across our {{target_audience}} community",
      cta: "{{call_to_action}}",
      captionStructure:
        "Hook (0–3s): {{hook}}\n\nBody (3–25s):\n{{main_content}}\n\nProof (25–32s): {{proof_points}}\n\nCTA (32–40s): {{call_to_action}}",
      hashtagSuggestions: ["#HowTo", "#QuickTips", "#CreatorEducation"],
      mediaRequirements: "Vertical 9:16 video clip with crisp burned-in captions",
      contentPillar: "Education",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tpl_carousel_myth",
      name: "Myth vs. Fact Carousel Outline",
      category: "Carousel Outline",
      scriptArchetype: "Myth versus fact",
      description:
        "6-slide swipeable carousel debunking common industry misconceptions.",
      scope: "workspace",
      platforms: ["instagram", "linkedin", "pinterest"],
      tags: ["carousel", "myth-vs-fact", "saves"],
      archived: false,
      isDemo: true,
      hook: "3 Myths About {{target_audience}} We Need to Leave Behind",
      problem: "Outdated advice causing confusion and wasted effort",
      mainContent:
        "Slide 1: {{hook}}\nSlide 2: Myth #1 vs Fact\nSlide 3: Myth #2 vs Fact\nSlide 4: Myth #3 vs Fact\nSlide 5: What {{brand_name}} recommends instead ({{benefits}})\nSlide 6: {{call_to_action}}",
      benefits: "science-backed clarity in {{brand_tone}} tone",
      proofPoints: "Backed by real studio observations",
      cta: "{{call_to_action}}",
      captionStructure:
        "{{hook}}\n\nSwipe through for the honest breakdown from {{brand_name}}:\n{{main_content}}\n\n{{call_to_action}}",
      hashtagSuggestions: ["#MythVsFact", "#SaveThisPost"],
      mediaRequirements: "5–6 pastel 4:5 slides (1080×1350)",
      contentPillar: "Myth Busting",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tpl_caption_bts",
      name: "Behind-the-Scenes Storytelling Caption",
      category: "Caption",
      scriptArchetype: "Behind-the-scenes",
      description:
        "Humanize the brand with a warm studio peek and conversation starter.",
      scope: "workspace",
      platforms: ["instagram", "linkedin", "facebook"],
      tags: ["bts", "storytelling", "community"],
      archived: false,
      isDemo: true,
      hook: "A quiet behind-the-scenes peek inside {{brand_name}} today.",
      mainContent:
        "What {{target_audience}} rarely sees is the thoughtful prep before {{campaign_name}} goes live.",
      cta: "{{call_to_action}}",
      captionStructure:
        "{{hook}}\n\n{{main_content}}\n\nCreated with {{brand_tone}} care.\n\n{{call_to_action}}",
      hashtagSuggestions: ["#BehindTheScenes", "#FounderDiary"],
      contentPillar: "Behind the Scenes",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tpl_skin_showcase",
      name: "Lumière Botanical Ingredient Showcase",
      category: "Social Media Post",
      scriptArchetype: "Product showcase",
      description:
        "Client-specific skincare spotlight adhering strictly to Lumière Botanics' safe-claim guidelines.",
      scope: "client",
      clientId: "client_skincare",
      platforms: ["instagram", "pinterest"],
      tags: ["skincare", "ingredients", "refillable"],
      archived: false,
      isDemo: true,
      hook: "Why {{brand_name}} pairs cold-pressed botanicals with refillable glass.",
      problem: "Dry winter air leaving sensitive skin feeling tight",
      mainContent:
        "Meet our gentle ritual crafted for {{target_audience}} in a {{brand_tone}} voice.",
      benefits: "lightweight barrier hydration without synthetic fragrance",
      proofPoints: "Refillable glass saves 78% packaging weight",
      cta: "{{call_to_action}}",
      captionStructure:
        "{{hook}}\n\n{{main_content}}\n\n• {{benefits}}\n• {{proof_points}}\n\n{{call_to_action}}",
      hashtagSuggestions: ["#LumiereBotanics", "#BarrierCare", "#RefillableBeauty"],
      mediaRequirements: "Morning-light dropper texture photo + refill pouch frame",
      contentPillar: "Ingredient Spotlight",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tpl_calendar_monthly",
      name: "Balanced 4-Pillar Monthly Content Calendar",
      category: "Monthly Content Calendar",
      description:
        "Generates 8 balanced starter posts across a month (Education, BTS, Social Proof, Offer/CTA).",
      scope: "workspace",
      platforms: ["instagram", "linkedin"],
      tags: ["calendar", "monthly-plan", "4-pillars"],
      archived: false,
      isDemo: true,
      calendarEntries: [
        {
          dayOffset: 1,
          title: "Week 1: Core Educational Breakdown",
          platform: "instagram",
          format: "Carousel",
          pillar: "Education",
          hook: "3 quiet shifts {{target_audience}} can make this week",
          cta: "{{call_to_action}}",
        },
        {
          dayOffset: 4,
          title: "Week 1: Behind-the-Scenes Studio Peek",
          platform: "instagram",
          format: "Reel",
          pillar: "Behind the Scenes",
          hook: "Come prep with {{brand_name}} before launch week",
          cta: "{{call_to_action}}",
        },
        {
          dayOffset: 8,
          title: "Week 2: Myth vs. Fact Post",
          platform: "linkedin",
          format: "Image",
          pillar: "Thought Leadership",
          hook: "One common myth we hear from {{target_audience}}",
          cta: "{{call_to_action}}",
        },
        {
          dayOffset: 11,
          title: "Week 2: Product / Service Spotlight",
          platform: "instagram",
          format: "Reel",
          pillar: "Product Showcase",
          hook: "How {{brand_name}} simplifies your weekly routine",
          cta: "{{call_to_action}}",
        },
        {
          dayOffset: 15,
          title: "Week 3: Customer / Community Story",
          platform: "linkedin",
          format: "Carousel",
          pillar: "Social Proof",
          hook: "Real story from our {{brand_name}} community",
          cta: "{{call_to_action}}",
        },
        {
          dayOffset: 18,
          title: "Week 3: FAQ Quick Answers",
          platform: "instagram",
          format: "Story",
          pillar: "FAQ",
          hook: "Top 3 questions {{target_audience}} asked us this month",
          cta: "{{call_to_action}}",
        },
        {
          dayOffset: 22,
          title: "Week 4: Problem & Solution Mini-Guide",
          platform: "instagram",
          format: "Carousel",
          pillar: "Education",
          hook: "Struggling with consistency? Try this 10-minute reset",
          cta: "{{call_to_action}}",
        },
        {
          dayOffset: 26,
          title: "Week 4: Monthly Offer / CTA Reminder",
          platform: "instagram",
          format: "Image",
          pillar: "Conversion",
          hook: "Final spots / highlights for {{brand_name}} this month",
          cta: "{{call_to_action}}",
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tpl_onboarding_checklist",
      name: "New Client Onboarding Checklist",
      category: "Client Onboarding",
      description:
        "Standard 6-task onboarding workflow to kick off any new agency retainer cleanly.",
      scope: "workspace",
      platforms: ["instagram", "linkedin"],
      tags: ["onboarding", "kickoff", "checklist"],
      archived: false,
      isDemo: true,
      checklistTasks: [
        {
          title: "Collect brand logos, fonts, and raw media assets",
          dayOffset: 1,
          priority: "High",
          category: "Onboarding & Assets",
          description: "Upload all approved client visuals into their isolated Media Library.",
        },
        {
          title: "Complete Client Brand Kit & Restricted Words audit",
          dayOffset: 2,
          priority: "Urgent",
          category: "Brand Kit",
          description: "Document voice, pillars, CTA, and words/claims to avoid.",
        },
        {
          title: "Verify demo/official social account handles & bios",
          dayOffset: 3,
          priority: "High",
          category: "Accounts",
          description: "Confirm all active platforms and handles inside the client workspace.",
        },
        {
          title: "Build Month 1 content calendar & initial campaign",
          dayOffset: 5,
          priority: "High",
          category: "Strategy",
          description: "Draft first 2 weeks of posts in the Content Pipeline.",
        },
        {
          title: "Submit Batch #1 for client approval",
          dayOffset: 7,
          priority: "Medium",
          category: "Approvals",
          description: "Move reviewed posts into Client Approval stage.",
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tpl_task_monthly_ops",
      name: "Monthly Content Production Task Checklist",
      category: "Task Checklist",
      description:
        "Repeatable monthly task checklist from strategy to monthly report delivery.",
      scope: "workspace",
      platforms: [],
      tags: ["monthly", "production", "tasks"],
      archived: false,
      isDemo: true,
      checklistTasks: [
        {
          title: "Prepare monthly content plan",
          dayOffset: 1,
          priority: "High",
          category: "Strategy",
          description: "Align pillars and campaign dates with client priorities.",
        },
        {
          title: "Draft captions & hooks",
          dayOffset: 3,
          priority: "Medium",
          category: "Copywriting",
          description: "Draft copy using client Brand Kit voice.",
        },
        {
          title: "Design carousels & reel covers",
          dayOffset: 5,
          priority: "Medium",
          category: "Design",
          description: "Prepare visuals and attach to pipeline cards.",
        },
        {
          title: "Submit batch for client approval",
          dayOffset: 7,
          priority: "High",
          category: "Approvals",
          description: "Notify client contact and track feedback.",
        },
        {
          title: "Prepare monthly performance report",
          dayOffset: 28,
          priority: "Medium",
          category: "Reporting",
          description: "Export CSV / PDF report from Client Analytics.",
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tpl_campaign_launch",
      name: "21-Day Product / Cohort Campaign Plan",
      category: "Campaign Plan",
      description:
        "3-week structured campaign blueprint (Teaser -> Value -> Conversion) ready to launch for any client.",
      scope: "workspace",
      platforms: ["instagram", "linkedin", "tiktok"],
      tags: ["campaign", "launch", "21-day"],
      archived: false,
      isDemo: true,
      campaignBlueprint: {
        objective: "Build awareness, drive saves, and convert qualified signups over 21 days",
        durationDays: 21,
        contentTarget: 9,
        targetAudience: "{{target_audience}}",
        notes: "Week 1: Tease problem. Week 2: Share proof & walkthroughs. Week 3: Direct CTA.",
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "tpl_workflow_agency",
      name: "Standard 9-Stage Agency Content Workflow",
      category: "Content Workflow",
      description:
        "Flowdesk's end-to-end editorial approval flow from Idea to Published.",
      scope: "workspace",
      platforms: ["instagram", "facebook", "linkedin", "tiktok", "youtube", "pinterest", "x"],
      tags: ["workflow", "kanban", "sop"],
      archived: false,
      isDemo: true,
      workflowStages: [
        "Ideas",
        "Brief Ready",
        "Writing",
        "Designing",
        "Internal Review",
        "Client Approval",
        "Approved",
        "Scheduled",
        "Published",
      ],
      postingNotes:
        "Never skip Client Approval for regulated or sensitive claims. Use Changes Requested for revision loops.",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function createInitialCustomReminders(
  baseDate = new Date()
): CustomReminder[] {
  const today = toIsoDateString(baseDate);
  const nowIso = baseDate.toISOString();
  return [
    {
      id: "crem_1",
      clientId: "client_skincare",
      title: "Send December serum photography brief to Claire",
      notes: "Confirm refill pouch shots before Friday shoot.",
      dueDate: today,
      dueTime: "16:00",
      relatedPostId: "post_skin_02",
      status: "active",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "crem_2",
      clientId: "client_education",
      title: "Follow up on Cohort #14 webinar landing link",
      notes: "Double check UTM tag before scheduling LinkedIn post.",
      dueDate: addDays(today, 1),
      dueTime: "10:30",
      relatedPostId: "post_edu_04",
      status: "active",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function createInitialPipelinePresets(): PipelineFilterPreset[] {
  return [
    {
      id: "preset_needs_client_approval",
      name: "Awaiting Client Approval",
      clientId: "all",
      platform: "all",
      format: "all",
      stage: "Client Approval",
      onlyOverdue: false,
    },
    {
      id: "preset_overdue_work",
      name: "Overdue Content",
      clientId: "all",
      platform: "all",
      format: "all",
      stage: "all",
      onlyOverdue: true,
    },
    {
      id: "preset_ready_to_schedule",
      name: "Approved & Ready",
      clientId: "all",
      platform: "all",
      format: "all",
      stage: "Approved",
      onlyOverdue: false,
    },
  ];
}
