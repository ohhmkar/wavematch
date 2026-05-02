"use client";

import { usePlayerStore } from "@/store/playerStore";
import { Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Heart, Volume2, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function FullScreenPlayer() {
  const { currentTrack, isPlaying, volume, togglePlay, setVolume, isExpanded, setIsExpanded, progress } = usePlayerStore();

  if (!isExpanded || !currentTrack) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white overflow-hidden animate-in fade-in zoom-in duration-300">
      {/* Blurred Background Gradient */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center opacity-40 scale-110"
        style={{ backgroundImage: currentTrack.coverArtUrl ? `url(${currentTrack.coverArtUrl})` : 'none' }}
      />
      <div className="absolute inset-0 z-0 backdrop-blur-[100px] bg-black/40" />

      {/* Top Bar */}
      <div className="relative z-10 p-6 flex justify-between items-center">
        <button 
          onClick={() => setIsExpanded(false)}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors"
        >
          <ChevronDown size={24} />
        </button>
        <span className="text-xs font-medium tracking-widest uppercase text-white/70">Now Playing</span>
        <div className="w-10 h-10" /> {/* Placeholder for balance */}
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-8 max-w-lg mx-auto w-full">
        {/* Album Art */}
        <div className="w-full aspect-square bg-white/5 rounded-2xl shadow-2xl mb-12 overflow-hidden border border-white/10">
          {currentTrack.coverArtUrl ? (
            <img src={currentTrack.coverArtUrl} alt={currentTrack.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-8xl font-serif opacity-30">{currentTrack.title[0]}</span>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="w-full flex justify-between items-end mb-8">
          <div className="flex flex-col truncate pr-4">
            <h1 className="text-3xl font-bold font-serif truncate mb-2">{currentTrack.title}</h1>
            <p className="text-lg text-white/70 truncate">{currentTrack.artist}</p>
          </div>
          <button className="text-white/70 hover:text-white transition-colors p-2">
            <Heart size={24} />
          </button>
        </div>

        {/* Progress */}
        <div className="w-full mb-8">
          <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden cursor-pointer">
            <div 
              className="h-full bg-white relative transition-all duration-300" 
              style={{ width: `${progress}%` }} 
            />
          </div>
          <div className="flex justify-between text-xs text-white/50 mt-2 font-mono tracking-wider">
            <span>0:00</span>
            <span>0:30</span>
          </div>
        </div>

        {/* Controls */}
        <div className="w-full flex items-center justify-between">
          <button className="text-white/50 hover:text-white transition-colors"><Shuffle size={20} /></button>
          <button className="text-white/80 hover:text-white transition-colors"><SkipBack size={32} /></button>
          
          <button 
            onClick={togglePlay}
            disabled={!currentTrack.previewUrl}
            className="w-20 h-20 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform"
          >
            {isPlaying ? <Pause size={32} className="fill-current" /> : <Play size={32} className="ml-2 fill-current" />}
          </button>
          
          <button className="text-white/80 hover:text-white transition-colors"><SkipForward size={32} /></button>
          <button className="text-white/50 hover:text-white transition-colors"><Repeat size={20} /></button>
        </div>
      </div>
    </div>
  );
}
