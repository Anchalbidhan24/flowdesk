import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { ClientWorkspaceView } from "@/components/clients/client-workspace-view";

export const metadata: Metadata = {
  title: "Client Workspace",
};

export default async function ClientWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <AppShell>
      <ClientWorkspaceView clientId={id} />
    </AppShell>
  );
}
