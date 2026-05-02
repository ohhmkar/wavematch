import { create } from "zustand";

interface User {
  id: string;
  name: string;
  email: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  isHydrated: boolean;
  setHydrated: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: typeof window !== "undefined" ? JSON.parse(localStorage.getItem("wavematch_user") || "null") : null,
  token: typeof window !== "undefined" ? localStorage.getItem("wavematch_token") || null : null,
  isHydrated: false,
  setHydrated: () => set({ isHydrated: true }),
  setAuth: (user, token) => {
    localStorage.setItem("wavematch_user", JSON.stringify(user));
    localStorage.setItem("wavematch_token", token);
    set({ user, token });
  },
  logout: () => {
    localStorage.removeItem("wavematch_user");
    localStorage.removeItem("wavematch_token");
    set({ user: null, token: null });
  },
}));
