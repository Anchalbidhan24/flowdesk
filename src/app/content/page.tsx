import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { AllContentView } from "@/components/content/all-content-view";

export const metadata: Metadata = {
  title: "All Content",
};

export default function AllContentPage() {
  return (
    <AppShell>
      <AllContentView />
    </AppShell>
  );
}
