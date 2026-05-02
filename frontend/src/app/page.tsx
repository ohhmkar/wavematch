"use client";

import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { useBrowse, useRecentInteractions, useRecommendations } from "@/hooks/useApi";
import { usePlayerStore } from "@/store/playerStore";
import { Play } from "lucide-react";

export default function HomePage() {
  const user = useAuthStore((s) => s.user);
  const playTrack = usePlayerStore((s) => s.playTrack);
  
  // Fetch popular tracks as a fallback
  const { data: popularTracks, isLoading: isLoadingPopular } = useBrowse({ limit: 12 });
  
  // Fetch recent interactions to seed recommendations
  const { data: recent } = useRecentInteractions(1);
  const seedId = recent?.[0]?.trackId?._id;
  
  // Fetch recommendations based on the recent track
  const { data: recsData, isLoading: isLoadingRecs } = useRecommendations(seedId || "", { limit: 12 });
  
  const tracksToDisplay = (recsData || popularTracks)?.slice(0, 12);
  const isLoading = seedId ? isLoadingRecs : isLoadingPopular;

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <h1 className="text-4xl font-serif font-bold mb-4">MelodAI</h1>
        <p className="text-[var(--text-muted)] text-lg mb-8 max-w-md">
          Search for something, or drop a song to begin your discovery journey.
        </p>
        <Link href="/search" className="pill active text-base px-6 py-3">
          Start Exploring
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="section-header">Welcome back, {user.name.split(" ")[0]}</h1>
      
      <div className="mb-8">
        <h2 className="text-xl font-medium mb-4">
          {seedId && recsData ? `Because you listened to ${recent[0].trackId.title}` : "Popular Discoveries"}
        </h2>
        {isLoading ? (
          <div className="album-grid">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="aspect-square placeholder rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="album-grid">
            {tracksToDisplay?.map((track: any) => (
              <Link href={`/recommend/${track._id || track.id}`} key={track._id || track.id} className="album-card group">
                <div className="relative">
                  <div className="w-full aspect-square bg-[rgba(255,255,255,0.05)] flex items-center justify-center mb-3 relative group-hover:bg-[rgba(255,255,255,0.08)] transition-colors overflow-hidden rounded-md">
                    {track.coverArtUrl ? (
                      <img src={track.coverArtUrl} alt={track.title} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-4xl font-serif opacity-30">{track.title[0]}</span>
                    )}
                    <button 
                      onClick={(e) => {
                        e.preventDefault(); // Prevent navigating
                        playTrack(track);
                      }}
                      className="absolute bottom-2 right-2 w-10 h-10 bg-[var(--accent)] rounded-full items-center justify-center text-white opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all shadow-xl hidden md:flex"
                    >
                      <Play className="ml-1" size={20} fill="white" />
                    </button>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-[var(--text-primary)] text-sm font-medium truncate">{track.title}</div>
                  <div className="text-[var(--text-secondary)] text-xs truncate">{track.artist}</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
