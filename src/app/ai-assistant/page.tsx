import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { AiAssistantView } from "@/components/ai/ai-assistant-view";

export const metadata: Metadata = {
  title: "AI Content Assistant",
};

export default function AiAssistantPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-lg border border-[#E8E5DE] bg-white" />
        }
      >
        <AiAssistantView />
      </Suspense>
    </AppShell>
  );
}
