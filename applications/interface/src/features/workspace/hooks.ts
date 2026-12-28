import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { hasAuthSession } from "@/services/api";
import { workspaceApiService } from "@/services/workspace.service";
import type { Command } from "@/types";

export const WORKSPACE_QUERY_KEY = ["workspace"] as const;

export function useWorkspaceQuery(enabled = hasAuthSession()) {
  return useQuery({
    queryKey: WORKSPACE_QUERY_KEY,
    queryFn: () => workspaceApiService.load(),
    enabled,
  });
}

export function useWorkspaceMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload: Command | FormData) =>
      workspaceApiService.execute(payload),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: WORKSPACE_QUERY_KEY });
    },
  });
}
