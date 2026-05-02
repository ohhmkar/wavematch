import mongoose, { Schema, Document } from "mongoose";

export interface IAudioFeatures {
  danceability: number;
  energy: number;
  valence: number;
  tempo: number;
  loudness: number;
  acousticness: number;
  instrumentalness: number;
  speechiness: number;
  liveness: number;
  key: number;
  mode: number;
}

export interface ITrack extends Document {
  title: string;
  artist: string;
  album: string;
  genre: string;
  subgenre: string;
  releaseYear: number;
  duration: number;
  popularity: number;
  audioFeatures: IAudioFeatures;
  coverArtUrl: string;
  spotifyId: string;
  previewUrl: string;
  externalUrl: string;
  language: string;
  createdAt: Date;
  updatedAt: Date;
}

const audioFeaturesSchema = new Schema<IAudioFeatures>(
  {
    danceability: { type: Number, required: true, min: 0, max: 1 },
    energy: { type: Number, required: true, min: 0, max: 1 },
    valence: { type: Number, required: true, min: 0, max: 1 },
    tempo: { type: Number, required: true },
    loudness: { type: Number, required: true },
    acousticness: { type: Number, required: true, min: 0, max: 1 },
    instrumentalness: { type: Number, required: true, min: 0, max: 1 },
    speechiness: { type: Number, required: true, min: 0, max: 1 },
    liveness: { type: Number, required: true, min: 0, max: 1 },
    key: { type: Number, required: true, min: 0, max: 11 },
    mode: { type: Number, required: true, min: 0, max: 1 },
  },
  { _id: false }
);

const trackSchema = new Schema<ITrack>(
  {
    title: { type: String, required: true, trim: true },
    artist: { type: String, required: true, trim: true },
    album: { type: String, default: "", trim: true },
    genre: { type: String, default: "Unknown", trim: true },
    subgenre: { type: String, default: "", trim: true },
    releaseYear: { type: Number, default: 0 },
    duration: { type: Number, default: 0 },
    popularity: { type: Number, default: 0, min: 0, max: 100 },
    audioFeatures: { type: audioFeaturesSchema, required: true },
    coverArtUrl: { type: String, default: "" },
    spotifyId: { type: String, default: "" },
    previewUrl: { type: String, default: "" },
    externalUrl: { type: String, default: "" },
    language: { type: String, default: "en" },
  },
  { timestamps: true }
);

// Text search index on title and artist
trackSchema.index({ title: "text", artist: "text" });
// Filter indexes
trackSchema.index({ genre: 1 });
trackSchema.index({ popularity: -1 });
trackSchema.index({ releaseYear: -1 });
trackSchema.index({ artist: 1 });

export const Track = mongoose.model<ITrack>("Track", trackSchema);
