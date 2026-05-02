"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, Library, PlusCircle, Heart } from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { name: "Search", href: "/search", icon: Search },
    { name: "Home", href: "/", icon: Home },
  ];

  return (
    <aside className="sidebar">
      {/* Search & Home */}
      <div className="flex flex-col gap-1 mb-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`sidebar-nav-item ${isActive ? "active" : ""}`}
            >
              <item.icon size={20} />
              <span className="sidebar-nav-text">{item.name}</span>
            </Link>
          );
        })}
      </div>

      {/* Library Section */}
      <div className="sidebar-section-label">Library</div>
      <div className="flex flex-col gap-1 mb-4">
        <Link href="/library" className={`sidebar-nav-item ${pathname.startsWith("/library") ? "active" : ""}`}>
          <Library size={20} />
          <span className="sidebar-nav-text">Recently Added</span>
        </Link>
        <Link href="/library/artists" className={`sidebar-nav-item ${pathname.startsWith("/library/artists") ? "active" : ""}`}>
          <span className="w-[20px] inline-block" />
          <span className="sidebar-nav-text">Artists</span>
        </Link>
        <Link href="/library/albums" className={`sidebar-nav-item ${pathname.startsWith("/library/albums") ? "active" : ""}`}>
          <span className="w-[20px] inline-block" />
          <span className="sidebar-nav-text">Albums</span>
        </Link>
        <Link href="/library/songs" className={`sidebar-nav-item ${pathname.startsWith("/library/songs") ? "active" : ""}`}>
          <span className="w-[20px] inline-block" />
          <span className="sidebar-nav-text">Songs</span>
        </Link>
      </div>

      {/* Playlists Section */}
      <div className="sidebar-section-label flex justify-between items-center pr-2">
        <span>Playlists</span>
        <button className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
          <PlusCircle size={14} />
        </button>
      </div>
      <div className="flex flex-col gap-1 overflow-y-auto flex-1 pb-4">
        <Link href="/playlist/liked" className={`sidebar-nav-item ${pathname === "/playlist/liked" ? "active" : ""}`}>
          <Heart size={20} className="text-[var(--accent)]" />
          <span className="sidebar-nav-text">Liked Songs</span>
        </Link>
        {/* Placeholder for user playlists */}
        <Link href="/playlist/1" className="sidebar-nav-item">
          <div className="w-[20px] h-[20px] rounded-full bg-[rgba(255,255,255,0.1)] flex-shrink-0" />
          <span className="sidebar-nav-text truncate">Workout Mix</span>
        </Link>
        <Link href="/playlist/2" className="sidebar-nav-item">
          <div className="w-[20px] h-[20px] rounded-full bg-[rgba(255,255,255,0.1)] flex-shrink-0" />
          <span className="sidebar-nav-text truncate">Deep Focus</span>
        </Link>
      </div>
    </aside>
  );
}
