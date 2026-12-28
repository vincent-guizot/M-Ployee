import { Navigate } from "react-router-dom";
import { LoginPage } from "@/features/auth/LoginPage";
import { readPreferences } from "@/features/settings/preferences";
import { hasAuthSession } from "@/services/api";
import { useSession } from "@/stores/session";

export function LoginRoutePage() {
  const { status, data } = useSession();
  if (status === "ready" && data && hasAuthSession()) {
    const home = readPreferences(data.me.id).home;
    return <Navigate replace to={`/${home}`} />;
  }
  return <LoginPage />;
}
