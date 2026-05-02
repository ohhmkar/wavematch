import { Track } from "../models/Track";
import { fetchAlbumCover } from "./lastfm";

export const enrichTracksWithCovers = async <T extends { 
  _id?: any, 
  id?: any, 
  artist: string, 
  title?: string, 
  name?: string, 
  coverArtUrl?: string,
  previewUrl?: string,
  externalUrl?: string
}>(
  tracks: T[]
): Promise<T[]> => {
  const promises = tracks.map(async (track) => {
    const trackId = track._id || track.id;
    const artist = track.artist;
    const title = track.title || track.name;

    // If it already has a cover, skip it (we will lazy-load previews on the frontend)
    if (track.coverArtUrl) {
      return track;
    }

    if (!title || !artist || !trackId) {
      return track;
    }

    // Fetch cover from Last.fm (much higher rate limit)
    const coverArtUrl = await fetchAlbumCover(artist, title);

    if (coverArtUrl) {
      track.coverArtUrl = coverArtUrl;
      
      // Update in MongoDB
      Track.findByIdAndUpdate(trackId, { coverArtUrl }).catch(err => 
        console.error("Failed to save cover to DB:", err)
      );
    }

    return track;
  });

  await Promise.allSettled(promises);
  return tracks;
};
