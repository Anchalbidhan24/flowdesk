"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  Plus,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { cn } from "cn";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { useAuth } from "@/components/providers/auth-provider";
import { useStudio } from "@/components/providers/studio-provider";
import { FlowdeskLogo } from "@/components/shared/flowdesk-logo";
import { ClientFormDialog } from "@/components/clients/client-form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function SidebarContent({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
}: {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user: authUser, logout } = useAuth();
  const { preferences, posts, smartReminders } = useStudio();
  const [addClientOpen, setAddClientOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const isClientRole = authUser?.role === "Client";
  const isAdmin = authUser?.role === "Super Admin";

  const scheduledCount = posts.filter((p) => p.status === "Scheduled").length;
  const pendingApprovalCount = posts.filter(
    (p) => p.approval?.status === "Pending Review"
  ).length;
  const reminderCount = smartReminders.length;
  const urgentReminderCount = smartReminders.filter(
    (r) => r.urgency === "urgent"
  ).length;

  const displayName = authUser?.name || preferences.profile.displayName;
  const displayRole = authUser?.role || preferences.profile.role;

  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const workspaceItems = isClientRole
    ? []
    : NAV_ITEMS.filter((i) => i.section === "workspace");
  const toolItems = isClientRole
    ? []
    : NAV_ITEMS.filter((i) => i.section === "tools");

  const renderNavItem = (item: (typeof NAV_ITEMS)[number]) => {
    const isActive =
      item.href === "/"
        ? pathname === "/"
        : pathname.startsWith(item.href) ||
          (item.href === "/clients" && pathname.startsWith("/campaigns"));
    const Icon = item.icon;
    const badgeValue =
      item.href === "/queue" && scheduledCount > 0
        ? scheduledCount
        : item.href === "/content" && pendingApprovalCount > 0
        ? pendingApprovalCount
        : item.href === "/reminders" && reminderCount > 0
        ? reminderCount
        : null;

    const linkEl = (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        className={cn(
          "group flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors",
          collapsed && "justify-center px-2",
          isActive
            ? "bg-[#EAE5F4] text-[#786494] font-semibold"
            : "text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
        )}
      >
        <Icon
          className={cn(
            "size-4 shrink-0 transition-colors",
            isActive
              ? "text-[#786494]"
              : "text-[#8B8982] group-hover:text-[#272727]"
          )}
        />
        {!collapsed && (
          <>
            <span className="flex-1 truncate">{item.label}</span>
            {badgeValue !== null && (
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                  item.href === "/reminders" && urgentReminderCount > 0
                    ? "bg-[#F4E2E6] text-[#A65F75]"
                    : isActive
                    ? "bg-[#FFFFFF]/80 text-[#786494]"
                    : "bg-[#E8E5DE] text-[#272727]"
                )}
              >
                {badgeValue}
              </span>
            )}
          </>
        )}
      </Link>
    );

    if (collapsed) {
      return (
        <Tooltip key={item.href}>
          <TooltipTrigger render={linkEl} />
          <TooltipContent side="right">{item.label}</TooltipContent>
        </Tooltip>
      );
    }

    return linkEl;
  };

  return (
    <div
      className="flex h-full flex-col border-r border-[#E8E5DE] bg-[#F3F1EC] text-[#686761]"
    >
      {/* Brand Logo */}
      <div
        className={cn(
          "flex h-14 items-center gap-2.5 border-b border-[#E8E5DE] px-4",
          collapsed && "justify-center px-2"
        )}
      >
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 focus-visible:outline-none"
        >
          <FlowdeskLogo size={28} />
          {!collapsed && (
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="text-sm font-semibold tracking-tight text-[#272727]">
                Flowdesk
              </span>
              <span className="truncate text-[11px] text-[#8B8982]">
                One workspace
              </span>
            </div>
          )}
        </Link>
      </div>

      {/* Add Client Action (Admin only) */}
      {isAdmin && (
        <div className={cn("px-3 pt-3", collapsed && "px-2")}>
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    onClick={() => setAddClientOpen(true)}
                    aria-label="Add client"
                    className="mx-auto flex size-8 items-center justify-center rounded-md bg-[#272727] text-white hover:bg-[#3B3B38]"
                  >
                    <Plus className="size-4" />
                  </button>
                }
              />
              <TooltipContent side="right">Add client</TooltipContent>
            </Tooltip>
          ) : (
            <button
              type="button"
              onClick={() => setAddClientOpen(true)}
              className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-[#272727] text-[13px] font-medium text-white transition-colors hover:bg-[#3B3B38]"
            >
              <Plus className="size-3.5" />
              <span>Add client</span>
            </button>
          )}
        </div>
      )}

      {/* Navigation Sections */}
      <nav
        aria-label="Primary Sidebar Navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-3"
      >
        {isClientRole ? (
          <div className="space-y-0.5">
            {!collapsed && (
              <p className="px-2.5 pb-1 text-[11px] font-medium text-[#8B8982]">
                Client portal
              </p>
            )}
            <Link
              href="/portal"
              onClick={onNavigate}
              className={cn(
                "group flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                collapsed && "justify-center px-2",
                pathname.startsWith("/portal")
                  ? "bg-[#EAE5F4] font-semibold text-[#786494]"
                  : "text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
              )}
            >
              <ShieldCheck className="size-4 shrink-0" />
              {!collapsed && <span>Approvals &amp; portal</span>}
            </Link>
            <Link
              href="/account"
              onClick={onNavigate}
              className={cn(
                "group flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                collapsed && "justify-center px-2",
                pathname.startsWith("/account")
                  ? "bg-[#EAE5F4] font-semibold text-[#786494]"
                  : "text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
              )}
            >
              <Settings className="size-4 shrink-0" />
              {!collapsed && <span>Account &amp; password</span>}
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-0.5">
              {!collapsed && (
                <p className="px-2.5 pb-1 text-[11px] font-medium text-[#8B8982]">
                  Workspace
                </p>
              )}
              {workspaceItems.map(renderNavItem)}
            </div>

            <div className="space-y-0.5 border-t border-[#E8E5DE] pt-3">
              {!collapsed && (
                <p className="px-2.5 pb-1 text-[11px] font-medium text-[#8B8982]">
                  Tools
                </p>
              )}
              {toolItems.map(renderNavItem)}
            </div>
          </>
        )}
      </nav>

      {/* Bottom Profile + Settings Shortcut + Logout + Collapse Control */}
      <div className="space-y-1.5 border-t border-[#E8E5DE] p-3">
        {!collapsed ? (
          <div className="flex items-center gap-2 rounded-md border border-[#E8E5DE] bg-white p-2">
            <div className="flex size-8 shrink-0 items-center justify-center rounded bg-[#EAE5F4] text-xs font-semibold text-[#786494]">
              {initials || "FD"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-[#272727]">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-[#8B8982]">
                {displayRole}
              </p>
            </div>
            <Link
              href={isClientRole ? "/account" : "/settings"}
              onClick={onNavigate}
              aria-label="Open Account Settings"
              className="rounded p-1.5 text-[#686761] transition-colors hover:bg-[#EFEEE9] hover:text-[#272727]"
            >
              <Settings className="size-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              aria-label="Sign out"
              title="Sign out"
              className="rounded p-1.5 text-[#686761] transition-colors hover:bg-[#F4E2E6] hover:text-[#A65F75]"
            >
              <LogOut className="size-3.5" />
            </button>
          </div>
        ) : (
          <Tooltip>
            <TooltipTrigger
              render={
                <Link
                  href={isClientRole ? "/account" : "/settings"}
                  onClick={onNavigate}
                  aria-label="Open Settings"
                  className="mx-auto flex size-8 items-center justify-center rounded-md border border-[#E8E5DE] bg-white text-xs font-semibold text-[#272727]"
                >
                  {initials || "FD"}
                </Link>
              }
            />
            <TooltipContent side="right">
              {displayName} ({displayRole})
            </TooltipContent>
          </Tooltip>
        )}

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className={cn(
              "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#686761] transition-colors hover:bg-[#EFEEE9] hover:text-[#272727]",
              collapsed && "justify-center px-2"
            )}
          >
            {collapsed ? (
              <ChevronRight className="size-4" />
            ) : (
              <>
                <ChevronLeft className="size-4" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        )}
      </div>

      <ClientFormDialog
        open={addClientOpen}
        onOpenChange={setAddClientOpen}
        onCreated={(client) => {
          onNavigate?.();
          router.push(`/clients/${client.id}`);
        }}
      />

      <ConfirmDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="Sign out of Flowdesk?"
        description="Your server session will be ended and you will return to the login page. Local workspace data stays preserved."
        confirmLabel="Sign out"
        destructive={false}
        onConfirm={() => void logout()}
      />
    </div>
  );
}
