"use client";

import { useEffect, useRef, useState } from "react";
import { usePlayerStore } from "@/store/playerStore";
import { Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Heart, Volume2, MoreHorizontal } from "lucide-react";

import { FullScreenPlayer } from "./FullScreenPlayer";

export function NowPlayingBar() {
  const { currentTrack, isPlaying, volume, togglePlay, setVolume, setIsExpanded, progress, setProgress } = usePlayerStore();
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

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const p = (audioRef.current.currentTime / audioRef.current.duration) * 100;
      setProgress(isNaN(p) ? 0 : p);
    }
  };

  if (!currentTrack) {
    return (
      <div className="now-playing-bar relative">
        <div className="flex items-center justify-center w-full h-full text-[var(--text-muted)] text-sm">
          Select a track to play a preview
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="now-playing-bar relative">
        {currentTrack.previewUrl && (
        <audio
          ref={audioRef}
          src={currentTrack.previewUrl}
          onEnded={() => togglePlay()}
          autoPlay={isPlaying}
          onTimeUpdate={handleTimeUpdate}
        />
      )}

      {/* Progress Scrubber (Pinned to top) */}
      <div className="progress-bar group cursor-pointer" onClick={(e) => {
        if (!audioRef.current || !currentTrack.previewUrl) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const percent = (e.clientX - rect.left) / rect.width;
        audioRef.current.currentTime = percent * audioRef.current.duration;
      }}>
        <div className="progress-bar-fill relative" style={{ width: `${progress}%` }}>
          <div className="progress-handle right-0 translate-x-1/2" />
        </div>
      </div>

      <div className="flex items-center justify-between w-full h-full">
        {/* Left: Track Info */}
        <div className="flex items-center gap-3 w-1/3 min-w-[180px]">
          <div 
            onClick={() => setIsExpanded(true)}
            className="w-14 h-14 bg-[rgba(255,255,255,0.05)] rounded flex items-center justify-center overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
          >
             {currentTrack.coverArtUrl ? (
                <img src={currentTrack.coverArtUrl} alt={currentTrack.title} className="w-full h-full object-cover" />
              ) : (
                <span className="text-xl font-serif opacity-30">{currentTrack.title[0]}</span>
              )}
          </div>
          <div className="flex flex-col truncate pr-4 min-w-0">
            <span className="text-[var(--text-primary)] text-sm font-medium truncate">{currentTrack.title}</span>
            <span className="text-[var(--text-secondary)] text-xs truncate cursor-pointer hover:underline" onClick={() => setIsExpanded(true)}>{currentTrack.artist}</span>
          </div>
        </div>

        {/* Center: Transport Controls */}
        <div className="flex flex-col items-center justify-center w-1/3">
          <div className="flex items-center justify-center gap-4">
            <button className="action-btn">
              <Shuffle size={16} />
            </button>
            <button className="action-btn">
              <SkipBack size={20} />
            </button>
            <button 
              onClick={togglePlay}
              disabled={!currentTrack.previewUrl}
              className={`action-btn w-10 h-10 ${currentTrack.previewUrl ? 'bg-[var(--text-primary)] text-[var(--bg-base)] hover:scale-105 hover:bg-white' : 'opacity-50 cursor-not-allowed'}`}
            >
              {isPlaying ? <Pause size={20} className="fill-current" /> : <Play size={20} className="ml-1 fill-current" />}
            </button>
            <button className="action-btn">
              <SkipForward size={20} />
            </button>
            <button className="action-btn">
              <Repeat size={16} />
            </button>
          </div>
          {!currentTrack.previewUrl && (
            <span className="text-[10px] text-[var(--text-muted)] mt-1">Preview unavailable</span>
          )}
        </div>

        {/* Right: Actions & Volume */}
        <div className="flex items-center justify-end gap-3 w-1/3 min-w-[150px]">
          <button className="action-btn">
            <Heart size={16} />
          </button>
          <div className="flex items-center gap-2 group">
            <Volume2 size={16} className="text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors" />
            <input 
              type="range" 
              min="0" max="1" step="0.01" 
              value={volume} 
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-24 h-1 bg-[rgba(255,255,255,0.1)] rounded-full appearance-none cursor-pointer"
            />
          </div>
        </div>
      </div>
      </div>
      <FullScreenPlayer />
    </>
  );
}
