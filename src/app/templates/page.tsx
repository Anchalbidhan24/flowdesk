import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { TemplatesView } from "@/components/templates/templates-view";

export const metadata: Metadata = {
  title: "Templates",
  description:
    "Reusable social media templates, script structures, content calendar plans, and checklists.",
};

export default function TemplatesPage() {
  return (
    <AppShell>
      <TemplatesView />
    </AppShell>
  );
}
