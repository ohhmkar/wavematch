"use client";

import { useEffect, useRef } from "react";
import { usePlayerStore } from "@/store/playerStore";
import { Play, Pause, Volume2, SkipBack, SkipForward } from "lucide-react";

export default function MiniPlayer() {
  const { currentTrack, isPlaying, volume, togglePlay, setVolume } = usePlayerStore();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Playback failed:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrack]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  if (!currentTrack) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 h-20 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] px-4 flex items-center justify-between z-50">
      {currentTrack.previewUrl && (
        <audio
          ref={audioRef}
          src={currentTrack.previewUrl}
          onEnded={() => togglePlay()}
          autoPlay={isPlaying}
        />
      )}
      
      {/* Track Info */}
      <div className="flex items-center gap-3 w-1/3 min-w-0">
        <div className="w-12 h-12 bg-[rgba(255,255,255,0.05)] rounded overflow-hidden flex-shrink-0">
          {currentTrack.coverArtUrl ? (
            <img src={currentTrack.coverArtUrl} alt={currentTrack.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center opacity-30 font-serif">
              {currentTrack.title?.[0]}
            </div>
          )}
        </div>
        <div className="min-w-0 flex flex-col">
          <span className="text-sm font-medium text-[var(--text-primary)] truncate">{currentTrack.title}</span>
          <span className="text-xs text-[var(--text-secondary)] truncate">{currentTrack.artist}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col items-center justify-center w-1/3">
        <div className="flex items-center gap-6">
          <button className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
            <SkipBack size={20} />
          </button>
          
          <button 
            onClick={togglePlay}
            disabled={!currentTrack.previewUrl}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
              currentTrack.previewUrl 
                ? "bg-white text-black hover:scale-105" 
                : "bg-[rgba(255,255,255,0.1)] text-[var(--text-muted)] cursor-not-allowed"
            }`}
          >
            {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-1" />}
          </button>
          
          <button className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
            <SkipForward size={20} />
          </button>
        </div>
        {!currentTrack.previewUrl && (
          <span className="text-[10px] text-[var(--text-muted)] mt-1 absolute bottom-2">No preview available</span>
        )}
      </div>

      {/* Volume / Extra Controls */}
      <div className="flex items-center justify-end gap-3 w-1/3">
        <Volume2 size={16} className="text-[var(--text-secondary)]" />
        <input 
          type="range" 
          min="0" max="1" step="0.01" 
          value={volume} 
          onChange={(e) => setVolume(parseFloat(e.target.value))}
          className="w-24 h-1 bg-[rgba(255,255,255,0.1)] rounded-full appearance-none cursor-pointer"
        />
      </div>
    </div>
  );
}
