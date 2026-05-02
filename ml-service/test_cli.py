import sys
import random
from app.models.schemas import AudioFeatures, CandidateTrack, FeedbackItem
from app.services.scoring import score_candidates

import csv
import os

# ─── Data Loader ───

def load_real_dataset(filepath: str, limit: int = 5000) -> list[CandidateTrack]:
    candidates = []
    
    if not os.path.exists(filepath):
        print(f"Error: Dataset not found at {filepath}")
        sys.exit(1)
        
    with open(filepath, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for i, row in enumerate(reader):
            if i >= limit:
                break
            
            try:
                features = AudioFeatures(
                    danceability=float(row.get("danceability", 0.5)),
                    energy=float(row.get("energy", 0.5)),
                    valence=float(row.get("valence", 0.5)),
                    tempo=float(row.get("tempo", 120.0)),
                    loudness=float(row.get("loudness", -10.0)),
                    acousticness=float(row.get("acousticness", 0.0)),
                    instrumentalness=float(row.get("instrumentalness", 0.0)),
                    speechiness=float(row.get("speechiness", 0.0)),
                    liveness=float(row.get("liveness", 0.0)),
                    key=int(row.get("key", 0)),
                    mode=int(row.get("mode", 1)),
                )
                
                candidates.append(CandidateTrack(
                    id=row.get("track_id", f"track_{i}"),
                    title=row.get("track_name") or row.get("name") or "Unknown",
                    artist=(row.get("artists") or row.get("artist") or "Unknown").replace("['", "").replace("']", "").replace("'", ""),
                    album=row.get("album_name") or row.get("album") or "",
                    genre=row.get("track_genre") or row.get("genre") or "Unknown",
                    releaseYear=int(row.get("year", 2020)),
                    popularity=int(row.get("popularity", 0)),
                    audioFeatures=features
                ))
            except ValueError:
                continue
                
    return candidates

# ─── CLI Execution ───

def run_cli_test():
    print("🎵 MelodAI ML Engine CLI Tester 🎵\n")
    
    # Load dataset
    dataset_path = "../dataset.csv"
    print(f"Loading up to 5000 real tracks from {dataset_path}...")
    candidates = load_real_dataset(dataset_path, limit=5000)
    
    if not candidates:
        print("No candidates loaded.")
        return

    # Pick a random track as the seed
    seed_track = random.choice(candidates)
    seed_features = seed_track.audioFeatures
    seed_genre = seed_track.genre
    seed_artist = seed_track.artist
    
    print(f"SEED TRACK INFO:")
    print(f"Title: {seed_track.title}")
    print(f"Artist: {seed_artist}")
    print(f"Genre: {seed_genre} | Energy: {seed_features.energy:.2f} | Valence: {seed_features.valence:.2f} | Tempo: {seed_features.tempo:.0f} BPM\n")

    # Prompt user for settings
    mood = input("Enter a mood (happy, sad, calm, energetic, anxious) or press Enter to skip: ").strip().lower()
    activity = input("Enter an activity (workout, chill, study) or press Enter to skip: ").strip().lower()
    try:
        novelty = float(input("Enter novelty score (0.0 to 1.0, default 0.5): ") or "0.5")
    except ValueError:
        novelty = 0.5

    # Mock some feedback history if they want
    add_feedback = input("Simulate feedback history? (y/n): ").strip().lower() == 'y'
    feedback_history = []
    if add_feedback:
        print("Mocking 'skip' on a highly energetic track and 'like' on a calm track...")
        feedback_history = [
            FeedbackItem(trackId="track_1", actionType="skip"),
            FeedbackItem(trackId="track_2", actionType="like")
        ]

    print("\n⏳ Scoring candidates...")
    
    results = score_candidates(
        seed_features=seed_features,
        seed_genre=seed_genre,
        seed_artist=seed_artist,
        candidates=candidates,
        mood=mood,
        activity_mode=activity,
        novelty=novelty,
        feedback_history=feedback_history,
        limit=10
    )

    print("\n🎉 TOP 10 RECOMMENDATIONS 🎉")
    print("-" * 60)
    for i, res in enumerate(results, 1):
        print(f"{i}. {res.title} by {res.artist} ({res.genre})")
        print(f"   Score: {res.score:.4f} | Popularity: {res.popularity}")
        print(f"   Explanation: {res.explanation}")
        print("-" * 60)


if __name__ == "__main__":
    run_cli_test()
