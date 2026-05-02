/**
 * Fetches metadata (covers and previews) from the iTunes Search API
 * No API key required!
 */
export interface iTunesTrack {
  externalId: string;
  coverArtUrl: string;
  previewUrl: string | null;
  externalUrl: string;
}

// Simple queue to prevent Apple from banning the IP (Max ~20 requests per minute)
let queuePromise: Promise<any> = Promise.resolve();
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

export async function fetchiTunesMetadata(artist: string, track: string): Promise<iTunesTrack | null> {
  // Chain promises to ensure a strict 250ms gap between requests, even if called in parallel
  await queuePromise;
  queuePromise = delay(250);

  try {
    const primaryArtist = artist.split(';')[0].trim();
    const query = encodeURIComponent(`${primaryArtist} ${track}`);
    
    const response = await fetch(`https://itunes.apple.com/search?term=${query}&entity=song&limit=1`, {
      method: "GET",
      signal: AbortSignal.timeout(3000),
    });

    if (!response.ok) {
      console.error(`iTunes API error: ${response.status}`);
      return null;
    }

    const data: any = await response.json();
    const item = data.results?.[0];

    if (!item) {
      console.warn(`No iTunes results for: ${primaryArtist} - ${track}`);
      return null;
    }

    // iTunes artwork URLs look like: .../image/100x100bb.jpg
    // We can replace 100x100 with 600x600 for high-res art
    const highResArt = item.artworkUrl100?.replace("100x100", "600x600") || "";

    return {
      externalId: item.trackId.toString(),
      coverArtUrl: highResArt,
      previewUrl: item.previewUrl,
      externalUrl: item.trackViewUrl,
    };
  } catch (error) {
    console.error(`iTunes Enrichment failed for ${artist} - ${track}:`, (error as any).message);
    return null;
  }
}
