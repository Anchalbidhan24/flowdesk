import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/components/providers/auth-provider";
import { StudioProvider } from "@/components/providers/studio-provider";

export const metadata: Metadata = {
  title: {
    default: "Flowdesk — Multi-Client Social Workspace",
    template: "%s | Flowdesk",
  },
  description:
    "Flowdesk — Your clients. Your content. One workspace. Structured multi-client social media planning, content pipeline, templates, media library, and analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F8F7F4] font-sans text-[#272727] antialiased">
        <TooltipProvider delay={150}>
          <AuthProvider>
            <StudioProvider>
              {children}
              <Toaster position="bottom-right" richColors={false} />
            </StudioProvider>
          </AuthProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
