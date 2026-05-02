import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "MelodAI — Discover Music That Moves You",
  description:
    "AI-powered music recommendations with explainable, personalized discovery. Find songs that match your mood, energy, and taste.",
  keywords: ["music", "recommendations", "AI", "discovery", "playlist", "mood"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
