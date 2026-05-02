from fastapi import APIRouter
from app.models.schemas import (
    RecommendRequest,
    BatchRecommendRequest,
    RecommendResponse,
    FeedbackItem,
)
from app.services.scoring import score_candidates

router = APIRouter()


@router.post("/recommend", response_model=RecommendResponse)
async def recommend(request: RecommendRequest):
    """Score and rank candidates against a seed track."""
    recommendations = score_candidates(
        seed_features=request.seed_features,
        seed_genre=request.seed_genre,
        seed_artist=request.seed_artist,
        candidates=request.candidates,
        mood=request.mood,
        activity_mode=request.activity_mode,
        novelty=request.novelty,
        feedback_history=request.feedback_history,
        limit=request.limit,
    )
    return RecommendResponse(recommendations=recommendations)


@router.post("/recommend/batch", response_model=RecommendResponse)
async def recommend_batch(request: BatchRecommendRequest):
    """Generate a coherent playlist from seed track.
    
    Uses slightly different scoring: higher diversity weight,
    lower novelty to keep playlist coherent.
    """
    recommendations = score_candidates(
        seed_features=request.seed_features,
        seed_genre=request.seed_genre,
        seed_artist=request.seed_artist,
        candidates=request.candidates,
        mood=request.mood,
        activity_mode=request.activity_mode,
        novelty=0.3,  # Lower novelty for playlist coherence
        feedback_history=[],
        limit=request.limit,
    )
    return RecommendResponse(recommendations=recommendations)


@router.post("/feedback")
async def feedback(items: list[FeedbackItem]):
    """Accept feedback for session weight adjustment.
    
    In MVP, feedback is processed per-request in score_candidates
    via feedback_history parameter. This endpoint acknowledges receipt.
    """
    return {"status": "ok", "processed": len(items)}
