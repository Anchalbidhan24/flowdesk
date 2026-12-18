import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { AccountSecurityPanel } from "@/components/auth/account-security-panel";

export const metadata: Metadata = {
  title: "Account & Password",
};

export default function AccountPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <header className="border-b border-[#E8E5DE] pb-4">
          <h2 className="text-xl font-semibold tracking-tight text-[#272727]">
            Account &amp; security
          </h2>
          <p className="mt-1 text-xs text-[#686761]">
            Manage your active session, password, and sign-out controls.
          </p>
        </header>
        <AccountSecurityPanel />
      </div>
    </AppShell>
  );
}
