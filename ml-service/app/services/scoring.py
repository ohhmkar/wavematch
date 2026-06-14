"""
MelodAI — Content-based recommendation scoring engine.

Implements:
- Cosine similarity on normalized audio feature vectors
- Mood and activity mode weight boosting
- Freshness and novelty scoring
- Diversity injection (artist and subgenre)
- Human-readable explanation generation
"""

import numpy as np
from typing import Optional
from app.models.schemas import AudioFeatures, CandidateTrack, FeedbackItem, ScoredTrack

# ─── Feature Weights ───
# Default weights for each audio feature in similarity computation.
DEFAULT_WEIGHTS = {
    "danceability": 1.0,
    "energy": 1.0,
    "valence": 1.0,
    "tempo": 1.0,
    "loudness": 1.0,
    "acousticness": 1.0,
    "instrumentalness": 1.0,
    "speechiness": 0.5,
    "liveness": 0.3,
    "key": 0.2,
    "mode": 0.2,
}

# Normalization ranges for tempo and loudness (to [0,1])
TEMPO_MIN, TEMPO_MAX = 40.0, 220.0
LOUDNESS_MIN, LOUDNESS_MAX = -60.0, 0.0

# ─── Mood & Activity Centroids ───
# Instead of multiplying feature weights, we define an "ideal" target vector for a mood.
# These match the feature keys: 
# [danceability, energy, valence, tempo, loudness, acousticness, instrumentalness, speechiness, liveness, key, mode]
MOOD_CENTROIDS = {
    "happy":     np.array([0.8, 0.8, 0.9, 0.6, 0.8, 0.1, 0.0, 0.1, 0.1, 0.5, 1.0]),
    "sad":       np.array([0.3, 0.2, 0.1, 0.3, 0.2, 0.8, 0.5, 0.1, 0.1, 0.5, 0.0]),
    "calm":      np.array([0.4, 0.1, 0.5, 0.2, 0.2, 0.9, 0.8, 0.1, 0.1, 0.5, 0.5]),
    "energetic": np.array([0.7, 0.9, 0.7, 0.8, 0.9, 0.0, 0.1, 0.2, 0.3, 0.5, 0.5]),
    "anxious":   np.array([0.5, 0.8, 0.2, 0.8, 0.7, 0.1, 0.4, 0.2, 0.2, 0.5, 0.0]),
}

ACTIVITY_CENTROIDS = {
    "workout": np.array([0.8, 0.9, 0.6, 0.8, 0.9, 0.0, 0.2, 0.2, 0.3, 0.5, 0.5]),
    "chill":   np.array([0.5, 0.2, 0.5, 0.3, 0.3, 0.8, 0.7, 0.1, 0.1, 0.5, 0.5]),
    "study":   np.array([0.3, 0.3, 0.5, 0.4, 0.4, 0.7, 0.9, 0.0, 0.1, 0.5, 0.5]),
}

# ─── Human-readable feature names ───
FEATURE_LABELS = {
    "danceability": "Danceability",
    "energy": "Energy",
    "valence": "Mood (Valence)",
    "tempo": "Tempo",
    "loudness": "Loudness",
    "acousticness": "Acousticness",
    "instrumentalness": "Instrumentalness",
    "speechiness": "Speechiness",
    "liveness": "Liveness",
    "key": "Key",
    "mode": "Mode",
}

def _normalize_tempo(tempo: float) -> float:
    # Use sigmoid-like squashing around 120 BPM instead of linear min/max
    # 120 -> 0.5, 60 -> ~0.1, 180 -> ~0.9
    return 1.0 / (1.0 + np.exp(-0.03 * (tempo - 120.0)))

def _normalize_loudness(loudness: float) -> float:
    # Use sigmoid-like squashing around -8 dB
    return 1.0 / (1.0 + np.exp(-0.3 * (loudness + 8.0)))

def features_to_vector(features: AudioFeatures) -> np.ndarray:
    """Convert AudioFeatures to a normalized [0,1] numpy vector."""
    return np.array([
        features.danceability,
        features.energy,
        features.valence,
        _normalize_tempo(features.tempo),
        _normalize_loudness(features.loudness),
        features.acousticness,
        features.instrumentalness,
        features.speechiness,
        features.liveness,
        features.key / 11.0,
        float(features.mode),
    ])

def get_weights() -> np.ndarray:
    """Return the base weight array."""
    feature_keys = list(DEFAULT_WEIGHTS.keys())
    return np.array([DEFAULT_WEIGHTS[k] for k in feature_keys])


def euclidean_similarity_weighted(
    seed_vec: np.ndarray,
    candidate_vec: np.ndarray,
    weights: np.ndarray,
) -> float:
    """
    Weighted Euclidean Similarity.
    Unlike Cosine, this accounts for magnitude (i.e. low energy != high energy).
    Returns value between 0.0 (infinitely far) and 1.0 (identical).
    """
    diff = seed_vec - candidate_vec
    weighted_sq_dist = np.sum(weights * (diff ** 2))
    distance = np.sqrt(weighted_sq_dist)
    # Convert distance to a similarity score [0, 1]
    return 1.0 / (1.0 + distance)


def freshness_score(release_year: int, popularity: int, novelty_slider: float, current_year: int = 2026) -> float:
    """
    Compute freshness bonus.
    With high novelty, heavily penalize popular tracks (exponential).
    With low novelty, favor familiar popular tracks.
    """
    if release_year <= 0:
        return 0.0
    
    # 0.0 = oldest (2000), 1.0 = newest (current_year)
    recency = max(0.0, min(1.0, (release_year - 2000) / max(1, current_year - 2000)))
    
    # 0.0 = least popular, 1.0 = most popular
    pop_norm = popularity / 100.0
    
    if novelty_slider > 0.7:
        # High novelty: penalize popularity exponentially
        pop_score = (1.0 - pop_norm) ** 2
    elif novelty_slider < 0.3:
        # Low novelty: reward popularity
        pop_score = pop_norm ** 1.5
    else:
        # Balanced
        pop_score = 1.0 - pop_norm

    return (0.4 * recency) + (0.6 * pop_score)


def generate_explanation(
    seed_vec: np.ndarray,
    candidate_vec: np.ndarray,
    weights: np.ndarray,
    candidate: CandidateTrack,
    seed_genre: str,
) -> str:
    """Generate a human-readable 1-line explanation focusing on unique characteristics."""
    feature_keys = list(DEFAULT_WEIGHTS.keys())

    # Find the features that are most intensely matched AND are relatively "extreme"
    # We define extreme as being > 0.7 or < 0.3
    contributions = []
    for i, key in enumerate(feature_keys):
        diff = abs(seed_vec[i] - candidate_vec[i])
        closeness = (1.0 - diff) * weights[i]
        
        # Calculate how "extreme" the candidate's value is
        extremity = abs(candidate_vec[i] - 0.5) * 2.0  # 0 to 1 scale of extremity
        
        # Combined score: it matches the seed well AND it's a distinct characteristic
        distinct_score = closeness * (1.0 + extremity)
        contributions.append((key, distinct_score, candidate_vec[i], closeness))

    contributions.sort(key=lambda x: x[1], reverse=True)
    top_features = contributions[:2]

    parts = []
    for key, _, cand_val, closeness in top_features:
        label = FEATURE_LABELS.get(key, key)
        
        if key == "tempo":
            # Reverse the sigmoid for approximation if possible, or just print relative
            if cand_val > 0.6: parts.append("fast tempo")
            elif cand_val < 0.4: parts.append("slow tempo")
            else: parts.append("steady tempo")
        elif key in ["key", "mode"]:
            continue # skip technical music theory terms for casual users
        else:
            intensity = "high" if cand_val >= 0.65 else "low" if cand_val <= 0.35 else "moderate"
            parts.append(f"{intensity} {label.lower()}")

    if not parts:
        parts.append("similar vibe")

    explanation = "Shared " + " and ".join(parts)
    
    if candidate.genre and candidate.genre.lower() == seed_genre.lower():
        explanation += f" • same genre"

    return explanation[:120]


def score_candidates(
    seed_features: AudioFeatures,
    seed_genre: str,
    seed_artist: str,
    candidates: list[CandidateTrack],
    mood: str = "",
    activity_mode: str = "",
    novelty: float = 0.5,
    feedback_history: list[FeedbackItem] | None = None,
    limit: int = 20,
) -> list[ScoredTrack]:
    """
    Score and rank candidate tracks against a seed track.
    Implements Rocchio-style feedback shifting and diversity injection.
    """
    # ─── 1. Rocchio-style Feedback & Centroid Pulling ───
    # Keep the untouched seed vector for explanations; mutate a copy for scoring.
    original_seed_vec = features_to_vector(seed_features)
    base_seed_vec = original_seed_vec.copy()
    weights = get_weights()

    # Blend with Mood/Activity Centroids — once, against the average of whatever
    # applies. Blending mood then activity sequentially compounds (0.4 then 0.4),
    # burying the original seed to ~0.36 weight when both are set.
    centroids = []
    if mood and mood.lower() in MOOD_CENTROIDS:
        centroids.append(MOOD_CENTROIDS[mood.lower()])
    if activity_mode and activity_mode.lower() in ACTIVITY_CENTROIDS:
        centroids.append(ACTIVITY_CENTROIDS[activity_mode.lower()])
    if centroids:
        blend_factor = 0.4
        target = np.mean(centroids, axis=0)
        base_seed_vec = (base_seed_vec * (1.0 - blend_factor)) + (target * blend_factor)

    skipped_ids = set()
    liked_ids = set()
    skipped_vecs = []
    liked_vecs = []

    if feedback_history:
        for fb in feedback_history:
            if fb.actionType == "skip":
                skipped_ids.add(fb.trackId)
            elif fb.actionType in ("like", "save"):
                liked_ids.add(fb.trackId)

        for cand in candidates:
            if cand.id in skipped_ids:
                skipped_vecs.append(features_to_vector(cand.audioFeatures))
            elif cand.id in liked_ids:
                liked_vecs.append(features_to_vector(cand.audioFeatures))

    # Shift the seed vector based on feedback
    alpha = 1.0   # Original seed weight
    beta = 0.35   # Liked track weight
    gamma = 0.25  # Skipped track penalty

    shifted_seed_vec = base_seed_vec * alpha
    if liked_vecs:
        avg_liked = np.mean(liked_vecs, axis=0)
        shifted_seed_vec += (beta * avg_liked)
    if skipped_vecs:
        avg_skipped = np.mean(skipped_vecs, axis=0)
        shifted_seed_vec -= (gamma * avg_skipped)
        
    shifted_seed_vec = np.clip(shifted_seed_vec, 0.0, 1.0)

    # ─── 2. Scoring Loop ───
    scored: list[tuple[float, CandidateTrack, np.ndarray]] = []

    for candidate in candidates:
        if candidate.id in skipped_ids:
            continue

        cand_vec = features_to_vector(candidate.audioFeatures)

        # Base similarity using the SHIFTED seed vector + Euclidean Distance
        sim = euclidean_similarity_weighted(shifted_seed_vec, cand_vec, weights)

        # Audio Distance penalty (prevent exact duplicates / repetitive loops)
        if sim > 0.95:  # High Euclidean similarity means very close distance
            sim -= 0.08

        # Genre match bonus
        if candidate.genre.lower() == seed_genre.lower() and seed_genre:
            sim += 0.05

        # Freshness / Novelty bonus
        fresh = freshness_score(candidate.releaseYear, candidate.popularity, novelty)
        sim += fresh * (novelty * 0.25) # Scale impact based on novelty slider

        # Penalize same artist as seed (encourage diversity)
        if candidate.artist.lower() == seed_artist.lower() and seed_artist:
            sim -= 0.05

        scored.append((sim, candidate, cand_vec))

    # Sort by score descending
    scored.sort(key=lambda x: x[0], reverse=True)

    # ─── 3. Diversity Injection (Decaying Penalty) ───
    final: list[tuple[float, CandidateTrack, np.ndarray]] = []
    artist_count: dict[str, int] = {}
    
    for item in scored:
        score, cand, cand_vec = item
        artist_key = cand.artist.lower()
        
        count = artist_count.get(artist_key, 0)
        
        # Apply decaying penalty instead of hard cap
        if count == 1:
            score -= 0.05  # 5% penalty for second track
        elif count == 2:
            score -= 0.15  # 15% penalty for third track
        elif count >= 3:
            continue       # Hard cap at 3
            
        artist_count[artist_key] = count + 1
        final.append((score, cand, cand_vec))
        if len(final) >= limit:
            break

    # Re-sort final list just in case penalties shifted the rankings
    final.sort(key=lambda x: x[0], reverse=True)

    # ─── 4. Build Response ───
    results: list[ScoredTrack] = []
    for score, candidate, cand_vec in final:
        # Explain relative to the ORIGINAL song, not the mood/activity-blended vector.
        explanation = generate_explanation(original_seed_vec, cand_vec, weights, candidate, seed_genre)
        results.append(ScoredTrack(
            id=candidate.id,
            title=candidate.title,
            artist=candidate.artist,
            album=candidate.album,
            genre=candidate.genre,
            subgenre=candidate.subgenre,
            releaseYear=candidate.releaseYear,
            popularity=candidate.popularity,
            coverArtUrl=candidate.coverArtUrl,
            score=round(score, 4),
            explanation=explanation,
        ))

    return results
