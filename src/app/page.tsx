import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { OverviewView } from "@/components/dashboard/overview-view";

export const metadata: Metadata = {
  title: "Overview",
};

export default function HomePage() {
  return (
    <AppShell>
      <OverviewView />
    </AppShell>
  );
}
