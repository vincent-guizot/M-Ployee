import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { QueryState } from "../src/components/QueryState";
import { toastMessageFor } from "../src/lib/error-messages";
import {
  ApiError,
  getAuthTokens,
  hasAuthSession,
  setAuthTokens,
  unwrapItem,
  unwrapList,
  unwrapPage,
} from "../src/services/api";
import type { ApiEnvelope } from "../src/types";

describe("Frontend contract client, error mapping, and QueryState", () => {
  test("unwrapItem, unwrapList, and unwrapPage handle 6-key response envelopes", () => {
    const itemEnvelope: ApiEnvelope<{ id: number; name: string }> = {
      success: true,
      message: "OK",
      data: { id: 1, name: "Nadya Putri" },
      meta: null,
      error: null,
      requestId: "req_123",
    };
    expect(unwrapItem(itemEnvelope)).toEqual({ id: 1, name: "Nadya Putri" });

    const pageEnvelope: ApiEnvelope<{ id: number }[]> = {
      success: true,
      message: "OK",
      data: [{ id: 1 }, { id: 2 }],
      meta: {
        pagination: {
          page: 1,
          limit: 2,
          total: 16,
          totalPages: 8,
          hasNextPage: true,
          hasPrevPage: false,
        },
      },
      error: null,
      requestId: "req_456",
    };
    expect(unwrapList(pageEnvelope)).toHaveLength(2);
    const page = unwrapPage(pageEnvelope);
    expect(page.items).toHaveLength(2);
    expect(page.pagination.total).toBe(16);
    expect(page.pagination.hasNextPage).toBe(true);
  });

  test("unwrapItem throws ApiError and toastMessageFor maps English error codes to Indonesian UI messages", () => {
    const failedEnvelope: ApiEnvelope<never> = {
      success: false,
      message: "Validation failed",
      data: null,
      meta: null,
      error: {
        code: "VALIDATION_ERROR",
        details: [{ path: "email", message: "Invalid email" }],
      },
      requestId: "req_err_1",
    };

    expect(() => unwrapItem(failedEnvelope)).toThrow(ApiError);
    try {
      unwrapItem(failedEnvelope);
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      const apiErr = err as ApiError;
      expect(apiErr.code).toBe("VALIDATION_ERROR");
      expect(apiErr.requestId).toBe("req_err_1");
      expect(apiErr.message).toBe("Periksa isian email.");
    }

    expect(toastMessageFor({ code: "ACTIVE_SUBORDINATES" })).toContain(
      "anggota tim aktif",
    );
    expect(toastMessageFor({ code: "FORBIDDEN" })).toContain("izin");
  });

  test("Auth token manager stores and clears JWT session tokens cleanly", () => {
    setAuthTokens({ accessToken: "acc_123", refreshToken: "ref_456" });
    expect(hasAuthSession()).toBe(true);
    expect(getAuthTokens()).toEqual({
      accessToken: "acc_123",
      refreshToken: "ref_456",
    });
    setAuthTokens(null);
    expect(hasAuthSession()).toBe(false);
  });

  test("QueryState renders loading, error alert, empty state, and ready children", () => {
    const loadingHtml = renderToStaticMarkup(
      <QueryState isLoading loadingLabel="Memuat direktori..." />,
    );
    expect(loadingHtml).toContain("Memuat direktori...");

    const errorHtml = renderToStaticMarkup(
      <QueryState
        isError
        error={new ApiError("Akses ditolak", 403, "FORBIDDEN")}
        onRetry={() => {}}
      />,
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain("Coba lagi");

    const emptyHtml = renderToStaticMarkup(
      <QueryState
        isEmpty
        emptyTitle="Kosong"
        emptyDescription="Tambah data baru"
      />,
    );
    expect(emptyHtml).toContain("Kosong");
    expect(emptyHtml).toContain("Tambah data baru");

    const readyHtml = renderToStaticMarkup(
      <QueryState>
        <span>Konten Siap</span>
      </QueryState>,
    );
    expect(readyHtml).toContain("Konten Siap");
  });
});
