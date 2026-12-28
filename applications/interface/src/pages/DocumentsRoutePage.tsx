import { useOutletContext } from "react-router-dom";
import { Documents } from "@/features/documents/Documents";
import type { WorkspaceContext } from "@/hooks/useWorkspace";

export function DocumentsRoutePage() {
  return <Documents ctx={useOutletContext<WorkspaceContext>()} />;
}
