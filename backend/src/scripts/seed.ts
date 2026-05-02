import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import readline from "readline";
import { Track } from "../models/Track";
import dotenv from "dotenv";

// Load backend env
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/wavematch";
const CSV_FILE_PATH = process.argv[2];

if (!CSV_FILE_PATH) {
  console.error("Usage: tsx src/scripts/seed.ts <path_to_kaggle_csv>");
  process.exit(1);
}

async function seed() {
  try {
    console.log(`Connecting to MongoDB at ${MONGODB_URI}...`);
    await mongoose.connect(MONGODB_URI);
    console.log("Connected.");

    const count = await Track.countDocuments();
    if (count > 0) {
      console.log(`Found ${count} existing tracks. Clearing collection...`);
      await Track.deleteMany({});
    }

    console.log(`Reading CSV from ${CSV_FILE_PATH}...`);
    const fileStream = fs.createReadStream(CSV_FILE_PATH);
    const rl = readline.createInterface({
      input: fileStream,
      crlfDelay: Infinity,
    });

    let header: string[] = [];
    let isFirstLine = true;
    let trackBuffer: any[] = [];
    const BATCH_SIZE = 1000;
    let totalInserted = 0;

    for await (const line of rl) {
      // Basic CSV parsing handling quotes (simplified for Kaggle format)
      const parseCsvLine = (line: string) => {
        const result = [];
        let inQuotes = false;
        let current = "";
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"' && line[i + 1] === '"') {
            current += '"';
            i++;
          } else if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            result.push(current);
            current = "";
          } else {
            current += char;
          }
        }
        result.push(current);
        return result;
      };

      const columns = parseCsvLine(line);

      if (isFirstLine) {
        header = columns.map((col) => col.trim());
        isFirstLine = false;
        continue;
      }

      const row: Record<string, string> = {};
      header.forEach((colName, index) => {
        row[colName] = columns[index] || "";
      });

      // Map Kaggle Spotify dataset fields to our Track schema
      // Example Kaggle headers: track_id, artists, album_name, track_name, popularity, duration_ms, explicit, danceability, energy, key, loudness, mode, speechiness, acousticness, instrumentalness, liveness, valence, tempo, time_signature, track_genre
      
      try {
        const track = {
          title: row["track_name"] || row["name"] || "Unknown Title",
          artist: row["artists"] ? row["artists"].replace(/[\[\]']/g, '') : row["artist"] || "Unknown Artist",
          album: row["album_name"] || row["album"] || "",
          genre: row["track_genre"] || row["genre"] || "Unknown",
          releaseYear: row["year"] ? parseInt(row["year"]) : 2020,
          duration: row["duration_ms"] ? parseInt(row["duration_ms"]) : 0,
          popularity: row["popularity"] ? parseInt(row["popularity"]) : 0,
          audioFeatures: {
            danceability: parseFloat(row["danceability"]) || 0.5,
            energy: parseFloat(row["energy"]) || 0.5,
            valence: parseFloat(row["valence"]) || 0.5,
            tempo: parseFloat(row["tempo"]) || 120,
            loudness: parseFloat(row["loudness"]) || -10,
            acousticness: parseFloat(row["acousticness"]) || 0,
            instrumentalness: parseFloat(row["instrumentalness"]) || 0,
            speechiness: parseFloat(row["speechiness"]) || 0,
            liveness: parseFloat(row["liveness"]) || 0,
            key: parseInt(row["key"]) || 0,
            mode: parseInt(row["mode"]) || 1,
          },
        };

        // Skip rows with missing critical data
        if (!row["track_name"] && !row["name"]) continue;

        trackBuffer.push(track);

        if (trackBuffer.length >= BATCH_SIZE) {
          await Track.insertMany(trackBuffer, { ordered: false });
          totalInserted += trackBuffer.length;
          console.log(`Inserted ${totalInserted} tracks...`);
          trackBuffer = [];
        }
      } catch (err) {
        // Skip malformed rows silently to keep batch running
      }
    }

    if (trackBuffer.length > 0) {
      await Track.insertMany(trackBuffer, { ordered: false });
      totalInserted += trackBuffer.length;
      console.log(`Inserted ${totalInserted} tracks...`);
    }

    console.log(`✅ Seeding complete. Total tracks inserted: ${totalInserted}`);
    process.exit(0);
  } catch (err) {
    console.error("Seeding failed:", err);
    process.exit(1);
  }
}

seed();
