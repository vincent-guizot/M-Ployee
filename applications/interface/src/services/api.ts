import type { Command, Result, Workspace } from "@/types/domain";
export const API = (import.meta.env.VITE_API_URL || "/api/v1").replace(
  /\/$/,
  "",
);
interface Contract<T> {
  success: boolean;
  message: string;
  data: T;
  error: { code: string; fields?: string[] } | null;
  requestId: string;
}
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public requestId?: string,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  method = "GET",
  payload?: unknown,
): Promise<T> {
  const multipart = payload instanceof FormData;
  const r = await fetch(API + path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      "X-Mployee": "1",
      ...(payload && !multipart ? { "Content-Type": "application/json" } : {}),
    },
    body: multipart ? payload : JSON.stringify(payload),
  });
  if (!r.headers.get("content-type")?.includes("application/json"))
    throw new ApiError(
      "API tidak tersedia. Periksa koneksi ke server.",
      r.status,
    );
  const result: Contract<T> = await r.json();
  if (!r.ok || !result.success)
    throw new ApiError(result.message, r.status, result.requestId);
  return result.data;
}
export const getWorkspace = () => api<Workspace>("/workspace");
export const login = (email: string, password: string) =>
  api("/auth/login", "POST", { email, password });
export const logout = () => api("/auth/logout", "POST");
export function mutate(input: Command | FormData) {
  const call = (path: string, method: string, payload?: unknown) =>
    api<Result>(path, method, payload);
  if (input instanceof FormData) {
    const part = input.get("action") === "photo" ? "photo" : "documents";
    return call(
      "/employees/" + input.get("employee") + "/" + part,
      "POST",
      input,
    );
  }
  const { action, employee, id, table, data, ...values } = input;
  const base = "/employees/" + employee;
  switch (action) {
    case "employee":
      return call(
        employee ? base : "/employees",
        employee ? "PUT" : "POST",
        data,
      );
    case "archive":
      return call(base + "/archive", "PATCH");
    case "request":
      return call(base + "/requests", "POST", data);
    case "review":
      return call(base + "/requests/" + id, "PATCH", values);
    case "detail":
      return call(base + "/details/" + table, "POST", data);
    case "deleteDetail":
      return call(base + "/details/" + table + "/" + id, "DELETE");
    case "skill":
      return call(base + "/skills", "PUT", values);
    case "removeSkill":
      return call(base + "/skills/" + id, "DELETE");
    case "verifySkill":
      return call(base + "/skills/" + id + "/verify", "PATCH");
    case "deleteDoc":
      return call(base + "/documents/" + id, "DELETE");
    case "verifyDoc":
      return call(base + "/documents/" + id + "/verify", "PATCH");
    case "access":
      return call(base + "/access", "PUT", values);
    case "seen":
      return call("/notifications/seen", "PATCH");
  }
}
