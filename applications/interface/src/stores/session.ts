import { create } from "zustand";
import { WORKSPACE_QUERY_KEY } from "@/features/workspace/hooks";
import { queryClient } from "@/lib/query-client";
import { ApiError, hasAuthSession, onUnauthorized } from "@/services/api";
import { authApiService } from "@/services/auth.service";
import { documentApiService } from "@/services/document.service";
import { workspaceApiService } from "@/services/workspace.service";
import type { Workspace } from "@/types";

interface Session {
  data: Workspace | null;
  status: "loading" | "ready" | "guest" | "failed";
  error: string;
  refresh: () => Promise<Workspace>;
  signOut: () => Promise<void>;
  expire: () => void;
}

export const useSession = create<Session>((set, get) => ({
  data: null,
  status: hasAuthSession() ? "loading" : "guest",
  error: "",
  async refresh() {
    if (!hasAuthSession()) {
      get().expire();
      throw new ApiError("Sesi berakhir.", 401, "UNAUTHORIZED");
    }
    try {
      const data = await queryClient.fetchQuery({
        queryKey: WORKSPACE_QUERY_KEY,
        queryFn: () => workspaceApiService.load(),
        staleTime: 0,
      });
      set({ data, status: "ready", error: "" });
      return data;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        get().expire();
      } else if (!get().data) {
        set({
          status: "failed",
          error: error instanceof Error ? error.message : "Gagal memuat data.",
        });
      }
      throw error;
    }
  },
  expire() {
    documentApiService.clearPhotoCache();
    queryClient.removeQueries({ queryKey: WORKSPACE_QUERY_KEY });
    set({ data: null, status: "guest", error: "" });
  },
  async signOut() {
    await authApiService.logout();
    get().expire();
  },
}));

onUnauthorized(() => {
  useSession.getState().expire();
});
