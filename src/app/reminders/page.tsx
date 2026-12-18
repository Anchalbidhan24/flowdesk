import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { RemindersView } from "@/components/reminders/reminders-view";

export const metadata: Metadata = {
  title: "Smart reminders",
  description:
    "Dynamic reminders computed from client schedules, deadlines, pending approvals, and custom follow-ups.",
};

export default function RemindersPage() {
  return (
    <AppShell>
      <RemindersView />
    </AppShell>
  );
}
