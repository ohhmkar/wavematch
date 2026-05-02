from pydantic import BaseModel, Field
from typing import Optional


class AudioFeatures(BaseModel):
    danceability: float = Field(ge=0, le=1)
    energy: float = Field(ge=0, le=1)
    valence: float = Field(ge=0, le=1)
    tempo: float
    loudness: float
    acousticness: float = Field(ge=0, le=1)
    instrumentalness: float = Field(ge=0, le=1)
    speechiness: float = Field(ge=0, le=1)
    liveness: float = Field(ge=0, le=1)
    key: int = Field(ge=0, le=11)
    mode: int = Field(ge=0, le=1)


class CandidateTrack(BaseModel):
    id: str
    title: str
    artist: str
    album: str = ""
    genre: str = ""
    subgenre: str = ""
    releaseYear: int = 0
    duration: int = 0
    popularity: int = 0
    coverArtUrl: str = ""
    audioFeatures: AudioFeatures


class FeedbackItem(BaseModel):
    trackId: str
    actionType: str  # like, skip, save, play


class RecommendRequest(BaseModel):
    seed_features: AudioFeatures
    seed_genre: str = ""
    seed_artist: str = ""
    candidates: list[CandidateTrack]
    mood: str = ""
    activity_mode: str = ""
    novelty: float = Field(default=0.5, ge=0, le=1)
    feedback_history: list[FeedbackItem] = []
    limit: int = Field(default=20, ge=1, le=50)


class BatchRecommendRequest(BaseModel):
    seed_features: AudioFeatures
    seed_genre: str = ""
    seed_artist: str = ""
    candidates: list[CandidateTrack]
    mood: str = ""
    activity_mode: str = ""
    limit: int = Field(default=10, ge=1, le=20)


class ScoredTrack(BaseModel):
    id: str
    title: str
    artist: str
    album: str = ""
    genre: str = ""
    subgenre: str = ""
    releaseYear: int = 0
    popularity: int = 0
    coverArtUrl: str = ""
    score: float
    explanation: str


class RecommendResponse(BaseModel):
    recommendations: list[ScoredTrack]
