import { create } from "zustand";
import { ApiError, getWorkspace, logout } from "@/services/api";
import type { Workspace } from "@/types/domain";
interface Session {
  data: Workspace | null;
  status: "loading" | "ready" | "guest" | "failed";
  error: string;
  refresh: () => Promise<Workspace>;
  signOut: () => Promise<void>;
  expire: () => void;
}
// Keep sensitive workspace data in memory. Only preferences go into localStorage.
export const useSession = create<Session>((set, get) => ({
  data: null,
  status: "loading",
  error: "",
  async refresh() {
    try {
      const data = await getWorkspace();
      set({ data, status: "ready", error: "" });
      return data;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) get().expire();
      else if (!get().data)
        set({
          status: "failed",
          error: error instanceof Error ? error.message : "Gagal memuat data.",
        });
      throw error;
    }
  },
  expire() {
    set({ data: null, status: "guest", error: "" });
  },
  async signOut() {
    await logout();
    get().expire();
  },
}));
