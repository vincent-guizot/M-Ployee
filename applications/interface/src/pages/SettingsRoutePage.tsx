import { useOutletContext } from "react-router-dom";
import { SettingsPage } from "@/features/settings/SettingsPage";
import type { WorkspaceContext } from "@/hooks/useWorkspace";

export function SettingsRoutePage() {
  const { prefs, applyPrefs } = useOutletContext<WorkspaceContext>();
  return <SettingsPage value={prefs} save={applyPrefs} />;
}
