import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Building2,
  Kanban,
  FileStack,
  CalendarDays,
  Clock3,
  Images,
  CheckSquare,
  BarChart3,
  LayoutTemplate,
  BellRing,
  Sparkles,
  Users,
  Settings,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  section: "workspace" | "tools";
  description: string;
}

export const NAV_ITEMS: NavItem[] = [
  // WORKSPACE
  {
    label: "Overview",
    href: "/",
    icon: LayoutDashboard,
    section: "workspace",
    description: "Agency & client overview metrics",
  },
  {
    label: "Clients",
    href: "/clients",
    icon: Building2,
    section: "workspace",
    description: "Client workspaces, brand kits, and retainers",
  },
  {
    label: "Content pipeline",
    href: "/pipeline",
    icon: Kanban,
    section: "workspace",
    description: "Visual Kanban board from Ideas to Published",
  },
  {
    label: "All content",
    href: "/content",
    icon: FileStack,
    section: "workspace",
    description: "Posts, drafts, and approval workflow across clients",
  },
  {
    label: "Content calendar",
    href: "/calendar",
    icon: CalendarDays,
    section: "workspace",
    description: "Multi-client & single-client publishing calendar",
  },
  {
    label: "Publishing queue",
    href: "/queue",
    icon: Clock3,
    section: "workspace",
    description: "Scheduled slots & manual handoff queue",
  },
  {
    label: "Templates",
    href: "/templates",
    icon: LayoutTemplate,
    section: "workspace",
    description: "Reusable posts, reel scripts, calendars & checklists",
  },
  {
    label: "Media library",
    href: "/media",
    icon: Images,
    section: "workspace",
    description: "Client-isolated & workspace-shared IndexedDB media",
  },
  {
    label: "Tasks & projects",
    href: "/tasks",
    icon: CheckSquare,
    section: "workspace",
    description: "Client deliverables, deadlines & templates",
  },
  {
    label: "Analytics & reports",
    href: "/analytics",
    icon: BarChart3,
    section: "workspace",
    description: "Workspace & client-level simulated reports",
  },
  // TOOLS
  {
    label: "Smart reminders",
    href: "/reminders",
    icon: BellRing,
    section: "tools",
    description: "Actionable schedule, task, and approval alerts",
  },
  {
    label: "AI content assistant",
    href: "/ai-assistant",
    icon: Sparkles,
    section: "tools",
    description: "Brand-kit-aware demo content generator",
  },
  {
    label: "Social accounts",
    href: "/accounts",
    icon: Users,
    section: "tools",
    description: "Client social channels & API architecture",
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
    section: "tools",
    description: "Profile, appearance, JSON backups & reset",
  },
];

export function getNavItemForPath(pathname: string): {
  label: string;
  href: string;
  description: string;
} {
  if (pathname === "/") return NAV_ITEMS[0];
  if (pathname.startsWith("/portal")) {
    return {
      label: "Client portal",
      href: "/portal",
      description: "Client approvals, schedule, and permitted brand reports",
    };
  }
  if (pathname.startsWith("/account")) {
    return {
      label: "Account & security",
      href: "/account",
      description: "Manage active session, password, and sign-out controls",
    };
  }
  if (pathname.startsWith("/clients/")) {
    return {
      label: "Client workspace",
      href: pathname,
      description: "Dedicated client dashboard, brand kit, approvals, and content",
    };
  }
  if (pathname.startsWith("/campaigns/")) {
    return {
      label: "Campaign details",
      href: pathname,
      description: "Campaign timeline, posts, tasks, and metrics",
    };
  }
  if (pathname.startsWith("/create")) {
    return {
      label: "Create post",
      href: "/create",
      description: "Compose client-specific content with brand guardrails",
    };
  }
  const matched = NAV_ITEMS.find(
    (item) => item.href !== "/" && pathname.startsWith(item.href)
  );
  return matched ?? NAV_ITEMS[0];
}
