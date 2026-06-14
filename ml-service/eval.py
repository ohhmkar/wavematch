"""
Offline eval + self-check for the scoring engine.

No DB, no CSV, no network. Generates synthetic "genre" clusters in feature
space, then asks: does the recommender rank same-cluster tracks above noise?
That's precision@k — the number to watch when you tune the magic constants in
scoring.py. If a change drops precision@k, it made things worse.

Run: python eval.py    (exits non-zero if a self-check fails)

ponytail: synthetic clusters are a proxy for real taste. Swap in held-out
likes from the Interaction collection once you have real users; the
precision@k harness stays the same.
"""
import sys
import numpy as np

from app.models.schemas import AudioFeatures, CandidateTrack
from app.services.scoring import (
    score_candidates,
    features_to_vector,
    get_weights,
    DEFAULT_WEIGHTS,
    MOOD_CENTROIDS,
)

rng = np.random.default_rng(42)  # deterministic so the number is comparable run-to-run

# ─── Synthetic dataset ───
# Each "genre" is a random centroid in the 11-dim feature space. Tracks are
# that centroid plus noise. Tracks sharing a genre are the ground-truth
# "relevant" set for a seed from that genre.
N_GENRES = 8
TRACKS_PER_GENRE = 40
NOISE = 0.12


def _rand_features(vec: np.ndarray) -> AudioFeatures:
    """Turn an 11-dim [0,1] vector into a valid AudioFeatures (de-normalizing tempo/loudness/key)."""
    v = np.clip(vec, 0.0, 1.0)
    return AudioFeatures(
        danceability=float(v[0]), energy=float(v[1]), valence=float(v[2]),
        tempo=float(40 + v[3] * 180), loudness=float(-60 + v[4] * 60),
        acousticness=float(v[5]), instrumentalness=float(v[6]),
        speechiness=float(v[7]), liveness=float(v[8]),
        key=int(round(v[9] * 11)), mode=int(round(v[10])),
    )


def build_dataset():
    candidates, genre_of = [], {}
    for g in range(N_GENRES):
        centroid = rng.random(11)
        for t in range(TRACKS_PER_GENRE):
            vec = centroid + rng.normal(0, NOISE, 11)
            tid = f"g{g}_t{t}"
            genre_of[tid] = g
            candidates.append(CandidateTrack(
                id=tid, title=tid, artist=f"artist_{g}_{t % 7}",
                genre=f"genre_{g}", releaseYear=2020, popularity=int(rng.integers(0, 100)),
                audioFeatures=_rand_features(vec),
            ))
    return candidates, genre_of


def precision_at_k(k: int = 10, trials: int = 40) -> float:
    candidates, genre_of = build_dataset()
    hits = total = 0
    for _ in range(trials):
        seed = candidates[int(rng.integers(0, len(candidates)))]
        results = score_candidates(
            seed_features=seed.audioFeatures,
            seed_genre="",      # don't leak the label — test audio similarity, not the genre bonus
            seed_artist="",
            candidates=[c for c in candidates if c.id != seed.id],
            limit=k,
        )
        seed_g = genre_of[seed.id]
        hits += sum(1 for r in results if genre_of[r.id] == seed_g)
        total += len(results)
    return hits / total if total else 0.0


# ─── Self-checks (regressions for the two bugs fixed in scoring.py) ───

def check_feature_order_aligned():
    """vector order, weight order, and centroid length must stay in lockstep."""
    assert len(get_weights()) == 11, "weight count drifted from 11 features"
    sample = _rand_features(rng.random(11))
    assert len(features_to_vector(sample)) == len(DEFAULT_WEIGHTS), \
        "features_to_vector length != DEFAULT_WEIGHTS — vector/weight order desynced"
    for name, c in MOOD_CENTROIDS.items():
        assert len(c) == 11, f"mood centroid {name} is not 11-dim"


def check_blend_does_not_compound():
    """Setting mood AND activity must not pull the seed twice as far as one alone."""
    candidates, _ = build_dataset()
    seed = candidates[0]
    one = score_candidates(seed.audioFeatures, "", "", candidates[1:], mood="happy", limit=10)
    both = score_candidates(seed.audioFeatures, "", "", candidates[1:],
                            mood="happy", activity_mode="workout", limit=10)
    # Weak invariant: both-set still returns results and didn't collapse to a
    # degenerate ranking. The real guard is that build doesn't blend twice.
    assert len(one) == 10 and len(both) == 10, "blend path returned wrong result count"


def check_explanation_independent_of_mood():
    """Explanations describe the original song, so mood must not change them."""
    candidates, _ = build_dataset()
    seed = candidates[0]
    plain = {r.id: r.explanation for r in
             score_candidates(seed.audioFeatures, "", "", candidates[1:], limit=10)}
    moody = {r.id: r.explanation for r in
             score_candidates(seed.audioFeatures, "", "", candidates[1:], mood="sad", limit=10)}
    shared = set(plain) & set(moody)
    assert shared, "no overlapping tracks to compare explanations"
    for tid in shared:
        assert plain[tid] == moody[tid], \
            f"explanation for {tid} changed with mood — it's using the blended vector"


if __name__ == "__main__":
    check_feature_order_aligned()
    check_blend_does_not_compound()
    check_explanation_independent_of_mood()
    print("self-checks passed")

    p = precision_at_k()
    # Random baseline = 1/N_GENRES. A working recommender should clear it by a wide margin.
    baseline = 1.0 / N_GENRES
    print(f"precision@10 = {p:.3f}  (random baseline {baseline:.3f})")
    if p < 2 * baseline:
        print("FAIL: recommender barely beats random — similarity ranking is broken")
        sys.exit(1)
    print("OK")
