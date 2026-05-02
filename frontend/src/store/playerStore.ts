import { create } from 'zustand';

interface Track {
  _id: string;
  id?: string;
  title: string;
  artist: string;
  coverArtUrl?: string;
  previewUrl?: string;
}

interface PlayerState {
  currentTrack: Track | null;
  isPlaying: boolean;
  volume: number;
  isExpanded: boolean;
  progress: number;
  playTrack: (track: Track) => void;
  togglePlay: () => void;
  setVolume: (vol: number) => void;
  setIsExpanded: (val: boolean) => void;
  setProgress: (val: number) => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  currentTrack: null,
  isPlaying: false,
  volume: 0.5,
  isExpanded: false,
  progress: 0,
  playTrack: async (track) => {
    set({ currentTrack: track, isPlaying: true });
    
    // If we don't have a preview URL, dynamically fetch it from iTunes via our backend proxy
    if (!track.previewUrl) {
      try {
        const res = await fetch(`http://localhost:5001/api/tracks/${track._id || track.id}/preview`);
        if (res.ok) {
          const data = await res.json();
          if (data.previewUrl) {
            set({ currentTrack: { ...track, previewUrl: data.previewUrl } });
          }
        } else {
          console.warn("No preview available from backend proxy");
        }
      } catch (e) {
        console.error("Failed to fetch preview from proxy", e);
      }
    }
  },
  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
  setVolume: (vol) => set({ volume: vol }),
  setIsExpanded: (val) => set({ isExpanded: val }),
  setProgress: (val) => set({ progress: val }),
}));
