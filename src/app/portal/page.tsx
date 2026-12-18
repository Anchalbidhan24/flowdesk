import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { ClientPortalView } from "@/components/portal/client-portal-view";

export const metadata: Metadata = {
  title: "Client Portal",
};

export default function ClientPortalPage() {
  return (
    <AppShell>
      <ClientPortalView />
    </AppShell>
  );
}
