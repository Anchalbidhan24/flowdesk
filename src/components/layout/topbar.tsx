"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  Building2,
  Check,
  CheckCheck,
  ChevronsUpDown,
  Clock,
  FileText,
  Image as ImageIcon,
  Layers,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useStudio } from "@/components/providers/studio-provider";
import { getNavItemForPath } from "@/components/layout/nav-items";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { formatRelativeTime } from "@/lib/formatters";
import { ClientAvatar, StatusBadge } from "@/components/shared/platform-badge";

export function Topbar({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const currentNav = getNavItemForPath(pathname);
  const { user: authUser, logout } = useAuth();
  const isClientRole = authUser?.role === "Client";

  const {
    clients,
    posts,
    accounts,
    mediaAssets,
    notifications,
    smartReminders,
    preferences,
    selectedClientId,
    setSelectedClientId,
    globalSearch,
    setGlobalSearch,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    snoozeReminder,
    completeReminder,
  } = useStudio();

  const [searchFocused, setSearchFocused] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [clientFilterQuery, setClientFilterQuery] = useState("");
  const [logoutOpen, setLogoutOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const totalAlertCount = unreadCount + smartReminders.length;

  const activeClient = useMemo(
    () =>
      selectedClientId === "all"
        ? null
        : clients.find((c) => c.id === selectedClientId) ?? null,
    [selectedClientId, clients]
  );

  const visibleClientsInSwitcher = useMemo(() => {
    const q = clientFilterQuery.trim().toLowerCase();
    return clients
      .filter((c) => !c.archived)
      .filter(
        (c) =>
          !q ||
          c.brandName.toLowerCase().includes(q) ||
          c.industry.toLowerCase().includes(q)
      );
  }, [clients, clientFilterQuery]);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return null;

    const matchedClients = clients
      .filter(
        (c) =>
          c.brandName.toLowerCase().includes(q) ||
          c.industry.toLowerCase().includes(q) ||
          c.contactName.toLowerCase().includes(q)
      )
      .slice(0, 3);

    const matchedPosts = posts
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.caption.toLowerCase().includes(q) ||
          p.hashtags.some((h) => h.toLowerCase().includes(q))
      )
      .slice(0, 4);

    const matchedAccounts = accounts
      .filter(
        (a) =>
          a.accountName.toLowerCase().includes(q) ||
          a.handle.toLowerCase().includes(q) ||
          a.platform.toLowerCase().includes(q)
      )
      .slice(0, 3);

    const matchedMedia = mediaAssets
      .filter((m) => m.name.toLowerCase().includes(q))
      .slice(0, 3);

    return { matchedClients, matchedPosts, matchedAccounts, matchedMedia };
  }, [globalSearch, clients, posts, accounts, mediaAssets]);

  const displayName = authUser?.name || preferences.profile.displayName;
  const displayEmail = authUser?.email || preferences.profile.email;
  const displayRole = authUser?.role || preferences.profile.role;

  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const createHref = activeClient
    ? `/create?clientId=${activeClient.id}`
    : "/create";

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#E8E5DE] bg-[#FFFFFF] px-4 sm:px-6">
      {/* Left: Mobile Menu + Breadcrumb & Page Title */}
      <div className="flex min-w-0 items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="h-8 w-8 rounded-md border-[#E8E5DE] bg-white text-[#272727] hover:bg-[#EFEEE9] lg:hidden"
        >
          <Menu className="size-4" />
        </Button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] text-[#8B8982]">
            <span>{preferences.profile.studioName}</span>
            <span>/</span>
            <span className="truncate font-medium text-[#272727]">
              {currentNav.label}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Client Switcher + Search + Notifications + Quick Create + User Menu */}
      <div className="flex items-center gap-2">
        {/* Searchable Client Switcher (Agency roles only) */}
        {!isClientRole && (
        <Popover open={switcherOpen} onOpenChange={setSwitcherOpen}>
          <PopoverTrigger
            render={
              <button
                type="button"
                aria-label="Switch active client scope"
                className="flex h-8 max-w-[180px] items-center gap-2 rounded-md border border-[#E8E5DE] bg-white px-2.5 text-xs font-medium text-[#272727] transition-colors hover:bg-[#EFEEE9] sm:max-w-[210px]"
              />
            }
          >
            {activeClient ? (
              <ClientAvatar client={activeClient} size="xs" />
            ) : (
              <span className="flex size-5 shrink-0 items-center justify-center rounded bg-[#EAE5F4] text-[#786494]">
                <Layers className="size-3" />
              </span>
            )}
            <span className="truncate">
              {activeClient ? activeClient.brandName : "All clients"}
            </span>
            <ChevronsUpDown className="ml-auto size-3.5 shrink-0 text-[#8B8982]" />
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="w-72 rounded-lg border border-[#E8E5DE] bg-white p-2 shadow-sm"
          >
            <div className="mb-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#8B8982]" />
                <Input
                  value={clientFilterQuery}
                  onChange={(e) => setClientFilterQuery(e.target.value)}
                  placeholder="Filter clients..."
                  className="h-8 rounded-md border-[#E8E5DE] bg-[#F8F7F4] pl-8 text-xs"
                />
              </div>
            </div>

            <div className="max-h-64 space-y-0.5 overflow-y-auto">
              <button
                type="button"
                onClick={() => {
                  setSelectedClientId("all");
                  setSwitcherOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                  selectedClientId === "all"
                    ? "bg-[#EAE5F4] font-semibold text-[#786494]"
                    : "text-[#686761] hover:bg-[#EFEEE9] hover:text-[#272727]"
                }`}
              >
                <span className="flex size-7 items-center justify-center rounded border border-[#E8E5DE] bg-[#F8F7F4] text-[#272727]">
                  <Layers className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate">All clients</p>
                  <p className="text-[11px] text-[#8B8982]">
                    {clients.filter((c) => !c.archived).length} active workspaces
                  </p>
                </div>
                {selectedClientId === "all" && (
                  <Check className="size-3.5 text-[#786494]" />
                )}
              </button>

              {visibleClientsInSwitcher.map((client) => {
                const isSelected = selectedClientId === client.id;
                return (
                  <div
                    key={client.id}
                    className={`flex items-center gap-1 rounded-md px-2 py-1.5 transition-colors ${
                      isSelected
                        ? "bg-[#EAE5F4] text-[#786494]"
                        : "hover:bg-[#EFEEE9]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedClientId(client.id);
                        setSwitcherOpen(false);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <ClientAvatar client={client} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-[#272727]">
                          {client.brandName}
                        </p>
                        <p className="truncate text-[11px] text-[#8B8982]">
                          {client.industry} · {client.status}
                        </p>
                      </div>
                      {isSelected && (
                        <Check className="size-3.5 shrink-0 text-[#786494]" />
                      )}
                    </button>
                    <button
                      type="button"
                      title={`Open ${client.brandName} workspace`}
                      aria-label={`Open ${client.brandName} workspace`}
                      onClick={() => {
                        setSelectedClientId(client.id);
                        setSwitcherOpen(false);
                        router.push(`/clients/${client.id}`);
                      }}
                      className="rounded p-1 text-[#8B8982] hover:bg-[#EFEEE9] hover:text-[#272727]"
                    >
                      <ArrowUpRight className="size-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-2 border-t border-[#E8E5DE] pt-2">
              <Link
                href="/clients"
                onClick={() => setSwitcherOpen(false)}
                className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium text-[#272727] hover:bg-[#EFEEE9]"
              >
                <span>Manage all clients</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </PopoverContent>
        </Popover>
        )}

        {/* Global Search (Agency roles only) */}
        {!isClientRole && (
        <div className="relative hidden w-60 xl:block">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#8B8982]" />
          <Input
            type="search"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            placeholder="Search workspace..."
            aria-label="Global workspace search"
            className="h-8 rounded-md border-[#E8E5DE] bg-[#F8F7F4] pr-7 pl-8 text-xs text-[#272727] placeholder:text-[#8B8982] focus-visible:bg-white"
          />
          {globalSearch && (
            <button
              type="button"
              onClick={() => setGlobalSearch("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 text-[#8B8982] hover:text-[#272727]"
            >
              <X className="size-3.5" />
            </button>
          )}

          {searchFocused && searchResults && (
            <div className="absolute top-10 right-0 left-0 z-50 rounded-lg border border-[#E8E5DE] bg-white p-2 shadow-sm">
              {searchResults.matchedClients.length === 0 &&
              searchResults.matchedPosts.length === 0 &&
              searchResults.matchedAccounts.length === 0 &&
              searchResults.matchedMedia.length === 0 ? (
                <p className="px-3 py-4 text-center text-xs text-[#686761]">
                  No matches for &ldquo;{globalSearch}&rdquo;
                </p>
              ) : (
                <div className="max-h-80 space-y-2 overflow-y-auto">
                  {searchResults.matchedClients.length > 0 && (
                    <div>
                      <p className="px-2 py-1 text-[11px] font-medium text-[#8B8982]">
                        Clients
                      </p>
                      {searchResults.matchedClients.map((cli) => (
                        <button
                          key={cli.id}
                          type="button"
                          onMouseDown={() => {
                            router.push(`/clients/${cli.id}`);
                            setGlobalSearch("");
                          }}
                          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-[#EFEEE9]"
                        >
                          <Building2 className="size-3.5 shrink-0 text-[#686761]" />
                          <span className="truncate font-medium text-[#272727]">
                            {cli.brandName}
                          </span>
                          <span className="ml-auto text-[11px] text-[#8B8982]">
                            {cli.industry}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.matchedPosts.length > 0 && (
                    <div>
                      <p className="px-2 py-1 text-[11px] font-medium text-[#8B8982]">
                        Posts
                      </p>
                      {searchResults.matchedPosts.map((post) => (
                        <button
                          key={post.id}
                          type="button"
                          onMouseDown={() => {
                            router.push(`/create?edit=${post.id}`);
                            setGlobalSearch("");
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-[#EFEEE9]"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <FileText className="size-3.5 shrink-0 text-[#686761]" />
                            <span className="truncate font-medium text-[#272727]">
                              {post.title}
                            </span>
                          </span>
                          <StatusBadge status={post.status} />
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.matchedAccounts.length > 0 && (
                    <div>
                      <p className="px-2 py-1 text-[11px] font-medium text-[#8B8982]">
                        Social accounts
                      </p>
                      {searchResults.matchedAccounts.map((acc) => (
                        <button
                          key={acc.id}
                          type="button"
                          onMouseDown={() => {
                            router.push("/accounts");
                            setGlobalSearch("");
                          }}
                          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-[#EFEEE9]"
                        >
                          <Users className="size-3.5 shrink-0 text-[#686761]" />
                          <span className="truncate font-medium text-[#272727]">
                            {acc.accountName}
                          </span>
                          <span className="text-[#8B8982]">{acc.handle}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.matchedMedia.length > 0 && (
                    <div>
                      <p className="px-2 py-1 text-[11px] font-medium text-[#8B8982]">
                        Media
                      </p>
                      {searchResults.matchedMedia.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onMouseDown={() => {
                            router.push("/media");
                            setGlobalSearch("");
                          }}
                          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-[#EFEEE9]"
                        >
                          <ImageIcon className="size-3.5 shrink-0 text-[#686761]" />
                          <span className="truncate font-medium text-[#272727]">
                            {m.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        )}

        {/* Notifications Dropdown (Agency roles only) */}
        {!isClientRole && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="View notifications"
                className="relative h-8 w-8 rounded-md border-[#E8E5DE] bg-white text-[#272727] hover:bg-[#EFEEE9]"
              />
            }
          >
            <Bell className="size-4" />
            {totalAlertCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F4E2E6] px-1 text-[10px] font-semibold text-[#A65F75]">
                {totalAlertCount > 99 ? "99+" : totalAlertCount}
              </span>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-96 rounded-lg border border-[#E8E5DE] bg-white p-2 shadow-sm"
          >
            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-xs font-semibold text-[#272727]">
                Smart reminders ({smartReminders.length})
              </span>
              <Link
                href="/reminders"
                className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-[#272727] hover:bg-[#EFEEE9]"
              >
                Open center
                <ArrowUpRight className="size-3" />
              </Link>
            </div>
            {smartReminders.length === 0 ? (
              <div className="rounded-md bg-[#F8F7F4] px-3 py-2.5 text-[11px] text-[#686761]">
                All caught up. No active reminders.
              </div>
            ) : (
              <div className="max-h-52 space-y-1.5 overflow-y-auto py-1">
                {smartReminders.slice(0, 4).map((reminder) => (
                  <div
                    key={reminder.id}
                    className="rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => router.push(reminder.actionHref)}
                        className="flex-1 text-left"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-medium capitalize ${
                              reminder.urgency === "urgent"
                                ? "bg-[#F4E2E6] text-[#A65F75]"
                                : "border border-[#E6DAC5] bg-[#F1E8D9] text-[#806746]"
                            }`}
                          >
                            {reminder.urgency}
                          </span>
                          {reminder.clientName && (
                            <span className="text-[11px] text-[#686761]">
                              {reminder.clientName}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs font-medium text-[#272727] hover:underline">
                          {reminder.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-[#686761]">
                          {reminder.message}
                        </p>
                      </button>
                      <div className="flex shrink-0 flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => snoozeReminder(reminder.id, 24)}
                          title="Snooze 1 day"
                          className="inline-flex items-center gap-1 rounded border border-[#E8E5DE] bg-white px-2 py-0.5 text-[10px] font-medium text-[#272727] hover:bg-[#EFEEE9]"
                        >
                          <Clock className="size-2.5" />
                          1d
                        </button>
                        <button
                          type="button"
                          onClick={() => completeReminder(reminder.id)}
                          title="Mark complete"
                          className="inline-flex items-center gap-1 rounded bg-[#E4EBDD] px-2 py-0.5 text-[10px] font-medium text-[#53664D] hover:bg-[#D5E1CA]"
                        >
                          <Check className="size-2.5" />
                          Done
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <DropdownMenuSeparator className="my-1.5 bg-[#E8E5DE]" />
            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-xs font-semibold text-[#272727]">
                Activity ({unreadCount} unread)
              </span>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-[#272727] hover:bg-[#EFEEE9]"
                  >
                    <CheckCheck className="size-3" />
                    Read all
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={clearNotifications}
                    aria-label="Clear all notifications"
                    className="rounded p-1 text-[#8B8982] hover:bg-[#EFEEE9] hover:text-[#272727]"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
            </div>
            <DropdownMenuSeparator className="bg-[#E8E5DE]" />
            {notifications.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-[#686761]">
                No activity notifications right now.
              </div>
            ) : (
              <div className="max-h-48 space-y-1 overflow-y-auto py-1">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      if (n.actionHref) router.push(n.actionHref);
                    }}
                    className={`flex w-full flex-col gap-0.5 rounded-md p-2 text-left transition-colors ${
                      n.read
                        ? "bg-transparent hover:bg-[#F8F7F4]"
                        : "bg-[#EAE5F4]/50 hover:bg-[#EAE5F4]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#272727]">
                        {n.title}
                      </span>
                      <span className="text-[10px] text-[#8B8982]">
                        {formatRelativeTime(n.timestamp)}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[#686761]">
                      {n.message}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        )}

        {/* Quick Create Post Button (Agency roles only) */}
        {!isClientRole && (
          <Link href={createHref}>
            <Button
              type="button"
              className="h-8 gap-1.5 rounded-md bg-[#272727] px-3 text-xs font-medium text-white hover:bg-[#3B3B38]"
            >
              <Plus className="size-3.5" />
              <span className="hidden sm:inline">Create post</span>
            </Button>
          </Link>
        )}

        {/* User Avatar Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                aria-label="Open user menu"
                className="flex size-8 items-center justify-center rounded-md border border-[#E8E5DE] bg-[#F3F1EC] text-xs font-semibold text-[#272727] transition-colors hover:bg-[#EFEEE9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#272727]"
              />
            }
          >
            {initials || "FD"}
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-56 rounded-lg border border-[#E8E5DE] bg-white p-1.5 shadow-sm"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="px-2.5 py-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-[#272727]">
                    {displayName}
                  </p>
                  <span className="shrink-0 rounded bg-[#EAE5F4] px-1.5 py-0.5 text-[10px] font-medium text-[#786494]">
                    {displayRole}
                  </span>
                </div>
                <p className="truncate text-[11px] font-normal text-[#686761]">
                  {displayEmail}
                </p>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="bg-[#E8E5DE]" />
            <DropdownMenuItem
              onClick={() => router.push("/account")}
              className="rounded-md px-2.5 py-1.5 text-xs text-[#272727] focus:bg-[#EFEEE9]"
            >
              <ShieldCheck className="size-3.5 text-[#686761]" />
              Account &amp; password
            </DropdownMenuItem>
            {!isClientRole && (
              <>
                <DropdownMenuItem
                  onClick={() => router.push("/clients")}
                  className="rounded-md px-2.5 py-1.5 text-xs text-[#272727] focus:bg-[#EFEEE9]"
                >
                  <Building2 className="size-3.5 text-[#686761]" />
                  Client workspaces
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => router.push("/accounts")}
                  className="rounded-md px-2.5 py-1.5 text-xs text-[#272727] focus:bg-[#EFEEE9]"
                >
                  <Users className="size-3.5 text-[#686761]" />
                  Social accounts
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => router.push("/settings")}
                  className="rounded-md px-2.5 py-1.5 text-xs text-[#272727] focus:bg-[#EFEEE9]"
                >
                  <Settings className="size-3.5 text-[#686761]" />
                  Workspace settings
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuSeparator className="bg-[#E8E5DE]" />
            <DropdownMenuItem
              onClick={() => setLogoutOpen(true)}
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-[#A65F75] focus:bg-[#F4E2E6]"
            >
              <LogOut className="size-3.5" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="Sign out of Flowdesk?"
        description="Your server session will be ended and you will return to the login page. Local workspace data stays preserved."
        confirmLabel="Sign out"
        destructive={false}
        onConfirm={() => void logout()}
      />
    </header>
  );
}
