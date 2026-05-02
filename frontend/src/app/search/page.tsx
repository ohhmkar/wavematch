"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSearch } from "@/hooks/useApi";
import { useSearchHistory } from "@/hooks/useSearchHistory";
import { usePlayerStore } from "@/store/playerStore";
import { Clock, X, Search as SearchIcon, Play } from "lucide-react";

// Simple debounce hook
function useDebounce(value: string, delay: number) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  return debouncedValue;
}

export default function SearchPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 300);
  const { data: results, isLoading } = useSearch(debouncedQuery);
  const { history, addSearch, clearHistory } = useSearchHistory();
  const playTrack = usePlayerStore((s) => s.playTrack);

  useEffect(() => {
    if (debouncedQuery && results && results.length > 0) {
      addSearch(debouncedQuery);
    }
  }, [debouncedQuery, results]);

  return (
    <div className="py-6">
      <div className="relative max-w-2xl mx-auto mb-10">
        <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={20} />
        <input
          type="text"
          placeholder="Search for songs, artists, or albums..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.1)] rounded-full py-4 pl-12 pr-6 text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition-colors text-lg"
          autoFocus
        />
      </div>

      {query ? (
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xl font-medium mb-6">Top Results</h2>
          
          {isLoading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-14 placeholder rounded-md" />
              ))}
            </div>
          ) : results && results.length > 0 ? (
            <div className="flex flex-col">
              {results.map((track) => (
                <div
                  key={track._id}
                  onClick={() => router.push(`/recommend/${track._id}`)}
                  className="track-row"
                >
                  <div className="track-art flex items-center justify-center text-[var(--text-muted)] relative overflow-hidden group">
                    {track.coverArtUrl ? (
                      <img src={track.coverArtUrl} alt={track.title} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-serif opacity-50">{track.title[0]}</span>
                    )}
                    <div 
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation(); // Don't navigate
                        playTrack(track);
                      }}
                    >
                      <Play fill="white" size={16} />
                    </div>
                  </div>
                  <div className="flex flex-col flex-1 truncate pr-4">
                    <span className="text-[var(--text-primary)] text-sm font-medium truncate">{track.title}</span>
                    <span className="text-[var(--text-secondary)] text-xs truncate">{track.artist}</span>
                  </div>
                  <div className="flex items-center gap-6 text-[var(--text-secondary)] text-xs">
                    <span className="w-16 text-right">~{Math.round(track.audioFeatures.tempo)} BPM</span>
                    <span className="w-20 text-right capitalize">{track.genre}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-[var(--text-muted)]">
              No results found for "{query}"
            </div>
          )}
        </div>
      ) : (
        <div className="max-w-2xl mx-auto">
          {history.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-medium text-[var(--text-primary)]">Recent Searches</h2>
                <button onClick={clearHistory} className="text-sm text-[var(--text-muted)] hover:text-white transition-colors">
                  Clear All
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {history.map((term, i) => (
                  <button
                    key={i}
                    onClick={() => setQuery(term)}
                    className="flex items-center gap-4 p-3 rounded-lg hover:bg-[rgba(255,255,255,0.05)] transition-colors text-left"
                  >
                    <Clock size={18} className="text-[var(--text-muted)]" />
                    <span className="flex-1 text-[var(--text-secondary)] hover:text-white transition-colors">{term}</span>
                    <X 
                      size={16} 
                      className="text-[var(--text-muted)] opacity-0 hover:text-white group-hover:opacity-100 transition-all" 
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
