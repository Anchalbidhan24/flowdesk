import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { MediaLibraryView } from "@/components/media/media-library-view";

export const metadata: Metadata = {
  title: "Media Library",
};

export default function MediaPage() {
  return (
    <AppShell>
      <MediaLibraryView />
    </AppShell>
  );
}
