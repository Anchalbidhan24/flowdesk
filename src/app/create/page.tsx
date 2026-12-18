import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { PostComposer } from "@/components/composer/post-composer";

export const metadata: Metadata = {
  title: "Create Post",
};

export default function CreatePostPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-lg border border-[#E8E5DE] bg-white text-xs text-[#686761]">
            <div className="size-6 animate-pulse rounded-md bg-[#EFEEE9]" />
            <span>Loading composer...</span>
          </div>
        }
      >
        <PostComposer />
      </Suspense>
    </AppShell>
  );
}
