import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { ClientsView } from "@/components/clients/clients-view";

export const metadata: Metadata = {
  title: "Clients",
};

export default function ClientsPage() {
  return (
    <AppShell>
      <ClientsView />
    </AppShell>
  );
}
