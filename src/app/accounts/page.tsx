import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { AccountsView } from "@/components/accounts/accounts-view";

export const metadata: Metadata = {
  title: "Social Accounts",
};

export default function AccountsPage() {
  return (
    <AppShell>
      <AccountsView />
    </AppShell>
  );
}
