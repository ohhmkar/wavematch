import { fetchAlbumCover } from "./src/services/lastfm";
fetchAlbumCover("The Strokes", "Chances").then(console.log).catch(console.error);
