import { useEffect } from "react";
import {
  createBrowserRouter,
  Navigate,
  useLocation,
  useOutletContext,
} from "react-router-dom";
import { WorkspaceShell } from "./WorkspaceShell";
import { useSession } from "@/stores/session";
import { LoginPage } from "@/features/auth/LoginPage";
import { DirectoryPage } from "@/features/directory/DirectoryPage";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { ApprovalsPage } from "@/features/approvals/ApprovalsPage";
import { OrganizationPage } from "@/features/organization/OrganizationPage";
import { AdministrationPage } from "@/features/admin/AdministrationPage";
import { TalentPage } from "@/features/talent/TalentPage";
import { Documents } from "@/features/documents/Documents";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { HelpPage } from "@/features/support/HelpPage";
import { pages } from "@/constants/workspace";
import type { WorkspaceContext } from "@/hooks/useWorkspace";
import { readPreferences } from "@/features/settings/preferences";
import { Button } from "@/components/ui/button";

function SessionGate() {
  const { data, status, error, refresh } = useSession();
  const { pathname, hash } = useLocation();
  useEffect(() => {
    void refresh().catch(() => {});
  }, [refresh]);
  if (status === "guest") return <LoginPage />;
  if (!data)
    return (
      <main className="loading">
        <img src="/favicon.svg" width="46" alt="" />
        <h2>Mployee</h2>
        {error ? (
          <>
            <p role="alert">{error}</p>
            <Button onClick={() => void refresh().catch(() => {})}>
              Coba lagi
            </Button>
          </>
        ) : (
          <div className="loader" />
        )}
      </main>
    );
  const route = pathname.slice(1) || hash.slice(1);
  if (!Object.hasOwn(pages, pathname.slice(1)))
    return (
      <Navigate
        replace
        to={
          "/" +
          (Object.hasOwn(pages, route)
            ? route
            : readPreferences(data.me.id).home)
        }
      />
    );
  return <WorkspaceShell data={data} />;
}
function HelpRoute() {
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
function SettingsRoute() {
  const { prefs, applyPrefs } = useOutletContext<WorkspaceContext>();
  return <SettingsPage value={prefs} save={applyPrefs} />;
}
function DocumentsRoute() {
  return <Documents ctx={useOutletContext<WorkspaceContext>()} />;
}
export const router = createBrowserRouter([
  {
    path: "/",
    Component: SessionGate,
    children: [
      { path: "directory", Component: DirectoryPage },
      { path: "dashboard", Component: DashboardPage },
      { path: "approvals", Component: ApprovalsPage },
      { path: "org", Component: OrganizationPage },
      { path: "talent", Component: TalentPage },
      { path: "docs", Component: DocumentsRoute },
      { path: "access", Component: AdministrationPage },
      { path: "audit", Component: AdministrationPage },
      { path: "help", Component: HelpRoute },
      { path: "settings", Component: SettingsRoute },
      { path: "*", element: null },
    ],
  },
]);
