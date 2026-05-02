"use client";

import { usePlaylists } from "@/hooks/useApi";
import { Play } from "lucide-react";

export default function PlaylistPage() {
  const { data: playlists, isLoading } = usePlaylists();

  if (isLoading) return <div className="p-8">Loading playlists...</div>;

  return (
    <div className="py-6">
      <h1 className="text-4xl font-serif font-bold mb-8">Your Library</h1>
      
      {playlists && playlists.length > 0 ? (
        <div className="flex flex-col gap-2">
          {playlists.map((pl) => (
            <div key={pl._id} className="track-row h-[72px] border-b border-[var(--separator)]">
              <div className="w-12 h-12 rounded bg-[rgba(255,255,255,0.1)] flex items-center justify-center flex-shrink-0">
                <Play size={20} className="text-[var(--text-secondary)] ml-1" />
              </div>
              <div className="flex-1 px-4 truncate">
                <div className="text-[var(--text-primary)] font-medium text-lg">{pl.name}</div>
                <div className="text-[var(--text-muted)] text-sm">{pl.trackIds.length} tracks • {pl.mode || "Mixed"}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-[var(--text-muted)]">No playlists created yet. Start discovering music to generate playlists!</div>
      )}
    </div>
  );
}
