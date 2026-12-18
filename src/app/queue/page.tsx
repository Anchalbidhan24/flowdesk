import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { QueueView } from "@/components/queue/queue-view";

export const metadata: Metadata = {
  title: "Publishing Queue",
};

export default function QueuePage() {
  return (
    <AppShell>
      <QueueView />
    </AppShell>
  );
}
