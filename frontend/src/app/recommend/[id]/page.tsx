"use client";

import { use, useState, useEffect } from "react";
import { useTrack, useRecommendations, useLogEvent, useCreatePlaylist } from "@/hooks/useApi";
import { useAuthStore } from "@/store/authStore";
import { usePlayerStore } from "@/store/playerStore";
import { useInteractionStore } from "@/store/interactionStore";
import { Play, Heart, SkipForward, Plus, ChevronDown, ChevronUp } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { useRouter } from "next/navigation";

const MOODS = ["Happy", "Sad", "Calm", "Energetic", "Anxious"];
const ACTIVITIES = ["Workout", "Chill", "Study"];

export default function RecommendPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  // Session context
  const user = useAuthStore((s) => s.user);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const { likedTracks, toggleLike } = useInteractionStore();
  const [sessionId] = useState(() => uuidv4());
  const [mood, setMood] = useState("");
  const [activity, setActivity] = useState("");
  const [novelty, setNovelty] = useState(50);
  const [discoverMode, setDiscoverMode] = useState(false);
  const [expandedTrackId, setExpandedTrackId] = useState<string | null>(null);

  // For auto-refresh on likes
  const [likesCount, setLikesCount] = useState(0);

  // Queries
  const { data: seedTrack } = useTrack(id);
  const { data: recommendations, isLoading, refetch } = useRecommendations(id, {
    mood,
    activityMode: activity,
    noveltySlider: discoverMode ? 80 : novelty, // boost novelty in discover mode
    sessionId,
  });

  // Mutations
  const { mutate: logEvent } = useLogEvent();
  const { mutate: createPlaylist, isPending: isCreating } = useCreatePlaylist();

  // Refetch when controls change or likes hit threshold
  useEffect(() => {
    refetch();
  }, [mood, activity, novelty, discoverMode, likesCount, refetch]);

  const handleAction = (trackId: string, action: "like" | "skip" | "save") => {
    logEvent({ trackId, actionType: action, sessionId, contextMood: mood });
    if (action === "like" || action === "save") {
      setLikesCount((prev) => prev + 1);
    }
  };

  const handleGeneratePlaylist = () => {
    if (!recommendations) return;
    const trackIds = recommendations.slice(0, 10).map((t: any) => t.id);
    createPlaylist(
      {
        name: `Mix based on ${seedTrack?.title}`,
        trackIds,
        mood,
        mode: activity,
      },
      {
        onSuccess: (data) => {
          router.push("/playlist/liked"); // redirect to library or playlist view
        },
      }
    );
  };

  const handleReset = () => {
    setMood("");
    setActivity("");
    setNovelty(50);
    setDiscoverMode(false);
    setLikesCount(0);
  };

  if (!seedTrack) return <div className="p-8">Loading seed track...</div>;

  return (
    <div className="pb-10">
      {/* Seed Header */}
      <div className="flex flex-col md:flex-row gap-8 items-start mb-12">
        <div className="w-48 h-48 bg-[rgba(255,255,255,0.06)] rounded-xl flex-shrink-0 flex items-center justify-center overflow-hidden">
          {seedTrack.coverArtUrl ? (
            <img src={seedTrack.coverArtUrl} alt={seedTrack.title} className="w-full h-full object-cover" />
          ) : (
            <span className="font-serif text-6xl opacity-30 text-[var(--text-muted)]">{seedTrack.title[0]}</span>
          )}
        </div>
        <div className="flex-1 mt-4 md:mt-auto">
          <div className="text-[var(--text-xs)] uppercase tracking-wider text-[var(--text-muted)] mb-2">Seed Track</div>
          <h1 className="text-4xl md:text-5xl font-bold font-serif mb-2">{seedTrack.title}</h1>
          <div className="flex items-center gap-4 mb-6">
            <button 
              className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-black hover:scale-105 transition-transform shadow-lg"
              onClick={() => playTrack(seedTrack)}
            >
              <Play className="ml-1" size={20} fill="currentColor" />
            </button>
            <p className="text-xl text-[var(--text-secondary)]">{seedTrack.artist}</p>
          </div>
          
          {/* Controls */}
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <button
                  key={m}
                  onClick={() => setMood(m === mood ? "" : m)}
                  className={`pill ${m === mood ? "active" : ""}`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="w-[1px] h-6 bg-[var(--separator)] hidden md:block" />
            <div className="flex flex-wrap gap-2">
              {ACTIVITIES.map((a) => (
                <button
                  key={a}
                  onClick={() => setActivity(a === activity ? "" : a)}
                  className={`pill ${a === activity ? "active" : ""}`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Advanced Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-6 mb-8 p-4 bg-[rgba(255,255,255,0.02)] rounded-lg border border-[var(--separator)]">
        <div className="flex-1 max-w-xs">
          <div className="flex justify-between text-xs text-[var(--text-muted)] mb-2 uppercase tracking-wide">
            <span>Familiar</span>
            <span>Adventurous</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={novelty}
            onChange={(e) => setNovelty(parseInt(e.target.value))}
            className="novelty-slider"
            disabled={discoverMode}
          />
        </div>
        
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <input
              type="checkbox"
              checked={discoverMode}
              onChange={(e) => setDiscoverMode(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            Discover Mode
          </label>
          
          <button onClick={handleReset} className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
            Not in the mood
          </button>
          
          <button
            onClick={handleGeneratePlaylist}
            disabled={isCreating || !recommendations}
            className="bg-[var(--text-primary)] text-[var(--bg-base)] px-4 py-2 rounded-lg text-sm font-medium hover:bg-white transition-colors disabled:opacity-50"
          >
            {isCreating ? "Generating..." : "Generate Playlist"}
          </button>
        </div>
      </div>

      {/* Recommendations List */}
      <div>
        <h2 className="text-xl font-medium mb-4">Recommended for you</h2>
        
        {isLoading ? (
          <div className="space-y-2">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="h-16 placeholder rounded-md" />
            ))}
          </div>
        ) : recommendations?.length > 0 ? (
          <div className="flex flex-col">
            {recommendations.map((track: any) => (
              <div key={track.id} className="group border-b border-transparent hover:border-[var(--separator)] transition-colors">
                <div className="track-row h-[72px] group relative">
                  <div className="w-10 h-10 bg-[rgba(255,255,255,0.05)] rounded flex items-center justify-center overflow-hidden flex-shrink-0 relative">
                    {track.coverArtUrl ? (
                      <img src={track.coverArtUrl} alt={track.title} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-lg font-serif opacity-30">{track.title[0]}</span>
                    )}
                    {/* Play button overlay */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer" onClick={(e) => { e.preventDefault(); playTrack(track); }}>
                      <Play fill="white" size={16} />
                    </div>
                  </div>
                  
                  <div className="flex flex-col flex-1 truncate px-4">
                    <span className="text-[var(--text-primary)] text-sm font-medium truncate">{track.title}</span>
                    <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] mt-0.5">
                      <span className="truncate">{track.artist}</span>
                      <span>•</span>
                      <span className="italic">{track.explanation}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      className={`action-btn p-2 rounded-full ${
                        likedTracks.has(track.id) ? "text-[var(--accent)]" : "hover:bg-[rgba(255,255,255,0.1)]"
                      }`}
                      onClick={() => {
                        toggleLike(track.id);
                        if (!likedTracks.has(track.id)) {
                          logEvent({ trackId: track.id, actionType: "like", sessionId, contextMood: mood });
                        }
                      }}
                    >
                      <Heart size={16} fill={likedTracks.has(track.id) ? "currentColor" : "none"} />
                    </button>
                    <button 
                      className="action-btn p-2 rounded-full hover:bg-[rgba(255,255,255,0.1)]"
                      onClick={() => logEvent({ trackId: track.id, actionType: "skip", sessionId, contextMood: mood })}
                    >
                      <SkipForward size={16} />
                    </button>
                    <button 
                      className={`action-btn p-2 rounded-full ${
                        useInteractionStore.getState().savedTracks.has(track.id) ? "text-[var(--accent)]" : "hover:bg-[rgba(255,255,255,0.1)]"
                      }`}
                      onClick={() => {
                        useInteractionStore.getState().toggleSave(track.id);
                        handleAction(track.id, "save");
                      }}
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                  
                  <button
                    onClick={() => setExpandedTrackId(expandedTrackId === track.id ? null : track.id)}
                    className="ml-4 p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    {expandedTrackId === track.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>
                
                {/* Explanation Expandable Panel */}
                {expandedTrackId === track.id && (
                  <div className="px-14 pb-4">
                    <div className="explanation-panel flex flex-col gap-3">
                      <div className="text-xs uppercase tracking-widest text-[var(--text-muted)]">Why this song?</div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Fake top 3 features for UI demo — in a real app, the API would return the raw score breakdown */}
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span>Energy Match</span>
                            <span>{Math.round(track.score * 100)}%</span>
                          </div>
                          <div className="feature-bar"><div className="feature-bar-fill" style={{ width: `${track.score * 100}%` }} /></div>
                        </div>
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span>Mood Match</span>
                            <span>{Math.round(track.score * 85)}%</span>
                          </div>
                          <div className="feature-bar"><div className="feature-bar-fill" style={{ width: `${track.score * 85}%`, background: "var(--text-secondary)" }} /></div>
                        </div>
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span>Tempo Compatibility</span>
                            <span>High</span>
                          </div>
                          <div className="feature-bar"><div className="feature-bar-fill" style={{ width: `90%`, background: "var(--text-secondary)" }} /></div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-[var(--text-muted)] py-8">No recommendations found.</div>
        )}
      </div>
    </div>
  );
}
