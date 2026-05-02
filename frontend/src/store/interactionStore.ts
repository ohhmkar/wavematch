import { create } from 'zustand';

interface InteractionState {
  likedTracks: Set<string>;
  savedTracks: Set<string>;
  toggleLike: (trackId: string) => void;
  toggleSave: (trackId: string) => void;
}

export const useInteractionStore = create<InteractionState>((set) => ({
  likedTracks: new Set(),
  savedTracks: new Set(),
  toggleLike: (trackId) => set((state) => {
    const next = new Set(state.likedTracks);
    if (next.has(trackId)) {
      next.delete(trackId);
    } else {
      next.add(trackId);
    }
    return { likedTracks: next };
  }),
  toggleSave: (trackId) => set((state) => {
    const next = new Set(state.savedTracks);
    if (next.has(trackId)) {
      next.delete(trackId);
    } else {
      next.add(trackId);
    }
    return { savedTracks: next };
  }),
}));
