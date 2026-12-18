import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { PipelineView } from "@/components/pipeline/pipeline-view";

export const metadata: Metadata = {
  title: "Content pipeline",
  description:
    "Multi-client content pipeline across creative stages, client approvals, and scheduling.",
};

export default function PipelinePage() {
  return (
    <AppShell>
      <PipelineView />
    </AppShell>
  );
}
