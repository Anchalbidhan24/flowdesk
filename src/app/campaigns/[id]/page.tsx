import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { CampaignDetailsView } from "@/components/campaigns/campaign-details-view";

export const metadata: Metadata = {
  title: "Campaign Details",
};

export default async function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <AppShell>
      <CampaignDetailsView campaignId={id} />
    </AppShell>
  );
}
