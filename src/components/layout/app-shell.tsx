"use client";

import React, { useState } from "react";
import { cn } from "cn";
import { SidebarContent } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { useAuth } from "@/components/providers/auth-provider";
import { useStudio } from "@/components/providers/studio-provider";
import { FlowdeskLogo } from "@/components/shared/flowdesk-logo";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user: authUser, isLoading: authLoading } = useAuth();
  const { isHydrated, databaseError, preferences, updatePreferences } = useStudio();
  const [mobileOpen, setMobileOpen] = useState(false);

  const collapsed = preferences.appearance.sidebarCollapsed;

  const toggleCollapsed = () => {
    updatePreferences((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        sidebarCollapsed: !prev.appearance.sidebarCollapsed,
      },
    }));
  };

  return (
    <div className="flex min-h-screen bg-[#F8F7F4] text-[#272727]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 transition-[width] duration-150 lg:block",
          collapsed ? "w-[68px]" : "w-60"
        )}
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={toggleCollapsed}
        />
      </aside>

      {/* Mobile Navigation Drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-64 border-r border-[#E8E5DE] p-0"
        >
          <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
          <SidebarContent onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#F8F7F4]">
        <Topbar onOpenMobileNav={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {databaseError && (
            <div className="mb-4 rounded-lg border border-[#E8CDD3] bg-[#F4E2E6] px-4 py-3 text-xs text-[#A65F75]">
              <strong className="font-semibold">Backend / Database notice:</strong>{" "}
              {databaseError}
            </div>
          )}
          {authLoading || !authUser || !isHydrated ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-lg border border-[#E8E5DE] bg-white p-4">
                <FlowdeskLogo size={32} className="animate-pulse" />
                <div>
                  <p className="text-sm font-medium text-[#272727]">
                    {authLoading
                      ? "Verifying session..."
                      : !authUser
                      ? "Redirecting to sign in..."
                      : "Loading Flowdesk..."}
                  </p>
                  <p className="text-xs text-[#686761]">
                    Syncing workspace permissions &amp; records
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="h-28 animate-pulse rounded-lg border border-[#E8E5DE] bg-[#F3F1EC]" />
                <div className="h-28 animate-pulse rounded-lg border border-[#E8E5DE] bg-[#F3F1EC]" />
                <div className="h-28 animate-pulse rounded-lg border border-[#E8E5DE] bg-[#F3F1EC]" />
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
