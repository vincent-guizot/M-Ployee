import { useOutletContext } from "react-router-dom";
import { pages } from "@/constants";
import { HelpPage } from "@/features/support/HelpPage";
import type { WorkspaceContext } from "@/hooks/useWorkspace";

export function HelpRoutePage() {
  const { go, profile, my, searchRef } = useOutletContext<WorkspaceContext>();
  return (
    <HelpPage
      navigate={go}
      profile={() => profile(my)}
      pages={pages}
      searchRef={searchRef}
    />
  );
}
