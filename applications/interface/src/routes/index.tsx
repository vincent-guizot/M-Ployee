import { createBrowserRouter } from "react-router-dom";
import { AdministrationRoutePage } from "@/pages/AdministrationRoutePage";
import { ApprovalsRoutePage } from "@/pages/ApprovalsRoutePage";
import { DashboardRoutePage } from "@/pages/DashboardRoutePage";
import { DirectoryRoutePage } from "@/pages/DirectoryRoutePage";
import { DocumentsRoutePage } from "@/pages/DocumentsRoutePage";
import { HelpRoutePage } from "@/pages/HelpRoutePage";
import { LoginRoutePage } from "@/pages/LoginRoutePage";
import { OrganizationRoutePage } from "@/pages/OrganizationRoutePage";
import { SettingsRoutePage } from "@/pages/SettingsRoutePage";
import { TalentRoutePage } from "@/pages/TalentRoutePage";
import { ProtectedRoute } from "./ProtectedRoute";

export const router = createBrowserRouter([
  {
    path: "/login",
    Component: LoginRoutePage,
  },
  {
    path: "/",
    Component: ProtectedRoute,
    children: [
      { path: "directory", Component: DirectoryRoutePage },
      { path: "dashboard", Component: DashboardRoutePage },
      { path: "approvals", Component: ApprovalsRoutePage },
      { path: "org", Component: OrganizationRoutePage },
      { path: "talent", Component: TalentRoutePage },
      { path: "docs", Component: DocumentsRoutePage },
      { path: "access", Component: AdministrationRoutePage },
      { path: "audit", Component: AdministrationRoutePage },
      { path: "help", Component: HelpRoutePage },
      { path: "settings", Component: SettingsRoutePage },
      { path: "*", element: null },
    ],
  },
]);
