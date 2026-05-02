const LASTFM_API_KEY = process.env.LASTFM_API_KEY;
const LASTFM_API_URL = "http://ws.audioscrobbler.com/2.0/";

export const fetchAlbumCover = async (artist: string, track: string): Promise<string | null> => {
  if (!LASTFM_API_KEY || LASTFM_API_KEY === "your_lastfm_api_key_here") {
    console.warn("LASTFM_API_KEY is not configured.");
    return null;
  }

  try {
    // Last.fm often fails with multiple artists separated by semicolons.
    // Use only the first artist for better search results.
    const primaryArtist = artist.split(';')[0].trim();

    const params = new URLSearchParams({
      method: "track.getInfo",
      api_key: LASTFM_API_KEY,
      artist: primaryArtist,
      track: track,
      format: "json",
      autocorrect: "1",
    });

    console.log(`[Last.fm] Fetching cover for: ${primaryArtist} - ${track}`);

    const response = await fetch(`${LASTFM_API_URL}?${params.toString()}`, {
      method: "GET",
      signal: AbortSignal.timeout(3000),
    });

    if (!response.ok) {
      console.error(`[Last.fm] API returned error status: ${response.status}`);
      return null;
    }

    const data: any = await response.json();
    
    if (data.error) {
      console.warn(`[Last.fm] API Warning: ${data.message} (Code: ${data.error})`);
      return null;
    }

    const trackData = data?.track;

    if (trackData && trackData.album && trackData.album.image) {
      const images = trackData.album.image;
      const extralarge = images.find((img: any) => img.size === "extralarge");
      const url = extralarge?.["#text"] || images[images.length - 1]?.["#text"];
      
      if (url) {
        console.log(`[Last.fm] Found cover: ${url}`);
        return url;
      }
    }
    
    console.warn(`[Last.fm] No album image found for ${primaryArtist} - ${track}. Data keys: ${Object.keys(data)}`);
    return null;
  } catch (error) {
    console.error(`[Last.fm] Critical Error for ${artist} - ${track}:`, (error as any).message);
    return null;
  }
};
