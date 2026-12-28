import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { toastMessageFor } from "@/lib/error-messages";

export interface QueryStateProps {
  isLoading?: boolean;
  isError?: boolean;
  isEmpty?: boolean;
  error?: unknown;
  onRetry?: () => void;
  loadingLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  fullScreen?: boolean;
  children?: ReactNode;
}

export function QueryState({
  isLoading = false,
  isError = false,
  isEmpty = false,
  error,
  onRetry,
  loadingLabel = "Memuat data M-Ployee…",
  emptyTitle = "Belum ada data",
  emptyDescription,
  fullScreen = false,
  children,
}: QueryStateProps) {
  if (isLoading) {
    if (fullScreen) {
      return (
        <main className="loading" aria-busy="true" aria-live="polite">
          <img src="/favicon.svg" width="46" alt="" />
          <h2>M-Ployee</h2>
          <div className="loader" aria-label={loadingLabel} />
        </main>
      );
    }
    return (
      <div className="empty" role="status" aria-live="polite">
        <div className="loader" />
        <p>{loadingLabel}</p>
      </div>
    );
  }

  if (isError) {
    const message = toastMessageFor(error, "Gagal memuat data.");
    if (fullScreen) {
      return (
        <main className="loading">
          <img src="/favicon.svg" width="46" alt="" />
          <h2>M-Ployee</h2>
          <p role="alert" className="text-destructive">
            {message}
          </p>
          {onRetry && <Button onClick={onRetry}>Coba lagi</Button>}
        </main>
      );
    }
    return (
      <div className="empty" role="alert">
        <p className="text-destructive">{message}</p>
        {onRetry && <Button onClick={onRetry}>Coba lagi</Button>}
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="empty">
        <p>{emptyTitle}</p>
        {emptyDescription && <small>{emptyDescription}</small>}
      </div>
    );
  }

  return <>{children}</>;
}
