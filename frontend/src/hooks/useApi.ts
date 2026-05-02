import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

// --- Track Queries ---
export function useSearch(query: string) {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ["search", query],
    queryFn: () => apiFetch<any[]>(`/api/tracks/search?q=${encodeURIComponent(query)}`, { token: token || undefined }),
    enabled: query.length > 0,
  });
}

export function useTrack(id: string) {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ["track", id],
    queryFn: () => apiFetch<any>(`/api/tracks/${id}`, { token: token || undefined }),
    enabled: !!id,
  });
}

export function useBrowse(params: Record<string, any> = {}) {
  const token = useAuthStore((s) => s.token);
  const searchParams = new URLSearchParams(params as any).toString();
  return useQuery({
    queryKey: ["browse", params],
    queryFn: () => apiFetch<any[]>(`/api/tracks?${searchParams}`, { token: token || undefined }),
  });
}

// --- Recommendation Queries ---
export function useRecommendations(seedId: string, params: Record<string, any> = {}) {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ["recommendations", seedId, params],
    queryFn: () =>
      apiFetch<any>("/api/recommendations", {
        method: "POST",
        body: JSON.stringify({ seedTrackId: seedId, ...params }),
        token: token || undefined,
      }),
    enabled: !!seedId,
  });
}

// --- Playlists ---
export function usePlaylists() {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ["playlists"],
    queryFn: () => apiFetch<any[]>("/api/playlists", { token: token || undefined }),
    enabled: !!token,
  });
}

export function useCreatePlaylist() {
  const token = useAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; trackIds?: string[]; mode?: string; mood?: string }) =>
      apiFetch<any>("/api/playlists", {
        method: "POST",
        body: JSON.stringify(data),
        token: token || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playlists"] });
    },
  });
}

// --- Events ---
export function useLogEvent() {
  const token = useAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { trackId: string; actionType: string; sessionId: string; contextMood?: string }) =>
      apiFetch<any>("/api/events", {
        method: "POST",
        body: JSON.stringify(data),
        token: token || undefined,
      }),
    onSuccess: (_, variables) => {
      // If we like/save/skip, we might want to invalidate recommendations eventually,
      // but usually we just want to update local state or let the component handle it.
      queryClient.invalidateQueries({ queryKey: ["userStats"] });
    },
  });
}

export function useUserStats() {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ["userStats"],
    queryFn: () => apiFetch<any>("/api/user/stats", { token: token || undefined }),
    enabled: !!token,
  });
}

export function useRecentInteractions(limit: number = 10) {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ["recentInteractions", limit],
    queryFn: () => apiFetch<any[]>(`/api/events/recent?limit=${limit}`, { token: token || undefined }),
    enabled: !!token,
  });
}
