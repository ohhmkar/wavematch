const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;

let accessToken: string | null = null;
let tokenExpiry: number = 0;

/**
 * Gets a Spotify Access Token using Client Credentials Flow
 */
async function getAccessToken(): Promise<string | null> {
  if (accessToken && Date.now() < tokenExpiry) {
    return accessToken;
  }

  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET) {
    console.warn("Spotify credentials not configured.");
    return null;
  }

  try {
    const auth = Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString("base64");
    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("Failed to get Spotify token:", err);
      return null;
    }

    const data: any = await response.json();
    accessToken = data.access_token;
    // Expire 1 minute early to be safe
    tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
    
    return accessToken;
  } catch (error) {
    console.error("Error fetching Spotify access token:", error);
    return null;
  }
}

export interface SpotifyTrack {
  spotifyId: string;
  coverArtUrl: string;
  previewUrl: string | null;
  externalUrl: string;
}

/**
 * Searches for a track on Spotify and returns metadata
 */
export async function fetchSpotifyMetadata(artist: string, track: string): Promise<SpotifyTrack | null> {
  const token = await getAccessToken();
  if (!token) return null;

  try {
    // Clean artist name (same as we did for Last.fm)
    const primaryArtist = artist.split(';')[0].trim();
    const query = encodeURIComponent(`track:${track} artist:${primaryArtist}`);
    
    const response = await fetch(`https://api.spotify.com/v1/search?q=${query}&type=track&limit=1`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(3000),
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.error(`Spotify Search API error: ${response.status} - ${errBody}`);
      return null;
    }

    const data: any = await response.json();
    const item = data.tracks?.items[0];

    if (!item) {
      console.warn(`No Spotify results for: ${primaryArtist} - ${track}`);
      return null;
    }

    return {
      spotifyId: item.id,
      coverArtUrl: item.album?.images[0]?.url || "",
      previewUrl: item.preview_url,
      externalUrl: item.external_urls?.spotify || "",
    };
  } catch (error) {
    console.error(`Spotify Enrichment failed for ${artist} - ${track}:`, (error as any).message);
    return null;
  }
}
