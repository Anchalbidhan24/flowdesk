import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginView } from "@/components/auth/login-view";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] text-xs text-[#686761]">
          Loading sign-in...
        </div>
      }
    >
      <LoginView />
    </Suspense>
  );
}
