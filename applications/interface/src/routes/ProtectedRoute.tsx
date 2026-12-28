import { useEffect } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { WorkspaceShell } from "@/app/WorkspaceShell";
import { QueryState } from "@/components/QueryState";
import { pages, ROUTE_PATHS } from "@/constants";
import { readPreferences } from "@/features/settings/preferences";
import { hasAuthSession } from "@/services/api";
import { useSession } from "@/stores/session";

export function ProtectedRoute() {
  const { data, status, error, refresh } = useSession();
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hasAuthSession() && !data && status === "loading") {
      void refresh().catch(() => {});
    }
  }, [data, status, refresh]);

  if (status === "guest" || !hasAuthSession()) {
    return <Navigate replace to={ROUTE_PATHS.LOGIN} />;
  }

  if (!data) {
    return (
      <QueryState
        fullScreen
        isLoading={status === "loading"}
        isError={status === "failed" || Boolean(error)}
        error={error ? new Error(error) : undefined}
        onRetry={() => {
          useSession.setState({ status: "loading", error: "" });
          void refresh().catch(() => {});
        }}
      />
    );
  }

  const segment = pathname.slice(1);
  const route = segment || hash.slice(1);

  if (!segment) {
    const target = Object.hasOwn(pages, route)
      ? route
      : readPreferences(data.me.id).home;
    return <Navigate replace to={`/${target}`} />;
  }

  if (!Object.hasOwn(pages, segment)) {
    return (
      <main className="loading">
        <img src="/favicon.svg" width="46" alt="" />
        <h2>Halaman tidak ditemukan</h2>
        <p>Rute yang Anda tuju tidak tersedia di M-Ployee.</p>
        <Link
          className="btn primary"
          to={`/${readPreferences(data.me.id).home}`}
        >
          Kembali ke Beranda
        </Link>
      </main>
    );
  }

  return <WorkspaceShell data={data} />;
}
