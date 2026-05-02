"use client";

import { Sidebar } from "./Sidebar";
import { NowPlayingBar } from "./NowPlayingBar";
import { usePathname } from "next/navigation";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  
  // Hide UI on auth pages if needed, but for MVP we might just show it everywhere
  // or restrict it. Let's show sidebar everywhere except /login and /register
  const isAuthPage = pathname === "/login" || pathname === "/register";

  if (isAuthPage) {
    return <div className="h-full w-full">{children}</div>;
  }

  return (
    <>
      <div className="ambient-bg" />
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">{children}</main>
      </div>
      <NowPlayingBar />
    </>
  );
}
