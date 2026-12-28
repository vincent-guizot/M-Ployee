import axios, {
  type AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";
import { toastMessageFor } from "@/lib/error-messages";
import type {
  ApiEnvelope,
  AuthRefreshResponse,
  ErrorDetail,
  PageMeta,
} from "@/types";

export const API = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

const TOKEN_STORAGE_KEY = "m-ployee:auth-tokens";

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

let memoryTokens: StoredTokens | null = null;
let unauthorizedListener: (() => void) | null = null;

function readSessionStorage(): StoredTokens | null {
  try {
    if (typeof globalThis.sessionStorage === "undefined") return null;
    const raw = globalThis.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredTokens>;
    if (
      typeof parsed.accessToken === "string" &&
      parsed.accessToken &&
      typeof parsed.refreshToken === "string" &&
      parsed.refreshToken
    ) {
      return {
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeSessionStorage(tokens: StoredTokens | null) {
  try {
    if (typeof globalThis.sessionStorage === "undefined") return;
    if (tokens) {
      globalThis.sessionStorage.setItem(
        TOKEN_STORAGE_KEY,
        JSON.stringify(tokens),
      );
    } else {
      globalThis.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function getAuthTokens(): StoredTokens | null {
  if (!memoryTokens) {
    memoryTokens = readSessionStorage();
  }
  return memoryTokens;
}

export function setAuthTokens(tokens: StoredTokens | null) {
  memoryTokens = tokens;
  writeSessionStorage(tokens);
}

export function hasAuthSession(): boolean {
  return Boolean(getAuthTokens()?.accessToken);
}

export function onUnauthorized(listener: (() => void) | null) {
  unauthorizedListener = listener;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly requestId?: string;
  public readonly details?: ErrorDetail[];

  constructor(
    message: string,
    status: number,
    code = "INTERNAL_ERROR",
    requestId?: string,
    details?: ErrorDetail[],
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.details = details;
  }
}

export function unwrapItem<T>(envelope: ApiEnvelope<T>): T {
  if (!envelope || !envelope.success) {
    const code = envelope?.error?.code || "INTERNAL_ERROR";
    const details = envelope?.error?.details;
    const rawError = {
      code,
      message: envelope?.message,
      details,
    };
    throw new ApiError(
      toastMessageFor(rawError, envelope?.message || "Permintaan gagal."),
      400,
      code,
      envelope?.requestId,
      details,
    );
  }
  return envelope.data as T;
}

export function unwrapList<T>(envelope: ApiEnvelope<T[]>): T[] {
  const data = unwrapItem(envelope);
  return Array.isArray(data) ? data : [];
}

export function unwrapPage<T>(
  envelope: ApiEnvelope<T[]>,
): { items: T[]; pagination: PageMeta } {
  const items = unwrapList(envelope);
  const pagination = envelope.meta?.pagination ?? {
    page: 1,
    limit: items.length || 20,
    total: items.length,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  };
  return { items, pagination };
}

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (axios.isAxiosError(err)) {
    const axiosErr = err as AxiosError<ApiEnvelope<unknown>>;
    const status = axiosErr.response?.status ?? 0;
    const body = axiosErr.response?.data;
    if (body && typeof body === "object" && "error" in body) {
      const code =
        body.error?.code || (status === 401 ? "UNAUTHORIZED" : "INTERNAL_ERROR");
      const details = body.error?.details;
      const localized = toastMessageFor(
        { code, message: body.message, details },
        body.message || "Permintaan gagal.",
      );
      return new ApiError(
        localized,
        status || 400,
        code,
        body.requestId,
        details,
      );
    }
    return new ApiError(
      toastMessageFor({ code: "NETWORK_ERROR" }),
      status,
      status === 401 ? "UNAUTHORIZED" : "NETWORK_ERROR",
    );
  }
  return new ApiError(
    err instanceof Error ? err.message : "Permintaan gagal.",
    0,
    "INTERNAL_ERROR",
  );
}

export function createApiClient(baseURL = API): AxiosInstance {
  const instance = axios.create({
    baseURL,
    headers: {
      Accept: "application/json",
    },
  });

  let refreshInFlight: Promise<StoredTokens> | null = null;

  instance.interceptors.request.use((config) => {
    const tokens = getAuthTokens();
    if (tokens?.accessToken && !config.headers.get("Authorization")) {
      config.headers.set("Authorization", `Bearer ${tokens.accessToken}`);
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    async (error: unknown) => {
      if (!axios.isAxiosError(error) || !error.config) {
        throw toApiError(error);
      }

      const original = error.config as RetryableConfig;
      const status = error.response?.status;
      const url = original.url || "";
      const isAuthRoute =
        url.includes("/auth/login") || url.includes("/auth/refresh");
      const currentTokens = getAuthTokens();

      if (
        status === 401 &&
        !isAuthRoute &&
        !original._retried &&
        currentTokens?.refreshToken
      ) {
        original._retried = true;
        try {
          if (!refreshInFlight) {
            refreshInFlight = axios
              .post<ApiEnvelope<AuthRefreshResponse>>(
                `${baseURL}/auth/refresh`,
                { refreshToken: currentTokens.refreshToken },
              )
              .then((res) => {
                const refreshed = unwrapItem(res.data);
                const nextTokens: StoredTokens = {
                  accessToken: refreshed.accessToken,
                  refreshToken: refreshed.refreshToken,
                };
                setAuthTokens(nextTokens);
                return nextTokens;
              })
              .finally(() => {
                refreshInFlight = null;
              });
          }
          const nextTokens = await refreshInFlight;
          original.headers.set(
            "Authorization",
            `Bearer ${nextTokens.accessToken}`,
          );
          return await instance.request(original);
        } catch (refreshErr) {
          setAuthTokens(null);
          unauthorizedListener?.();
          throw toApiError(refreshErr);
        }
      }

      if (status === 401 && !isAuthRoute) {
        setAuthTokens(null);
        unauthorizedListener?.();
      }

      throw toApiError(error);
    },
  );

  return instance;
}

export const apiClient = createApiClient();

export async function api<T>(
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" = "GET",
  payload?: unknown,
): Promise<T> {
  const response = await apiClient.request<ApiEnvelope<T>>({
    url: path,
    method,
    data: payload,
  });
  return unwrapItem(response.data);
}

export async function fetchBinaryBlob(path: string): Promise<Blob> {
  const response = await apiClient.get<Blob>(path, {
    responseType: "blob",
  });
  return response.data;
}
