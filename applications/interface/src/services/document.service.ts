import type { Result } from "@/types";
import { api, fetchBinaryBlob } from "./api";

export class DocumentApiService {
  private readonly photoUrlCache = new Map<string, string>();
  private readonly photoInFlight = new Map<string, Promise<string>>();

  clearPhotoCache() {
    for (const url of this.photoUrlCache.values()) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore non-browser environments
      }
    }
    this.photoUrlCache.clear();
    this.photoInFlight.clear();
  }

  fetchPhotoObjectUrl(employeeId: number, rev = 0): Promise<string> {
    const cacheKey = `${employeeId}:${rev}`;
    const cached = this.photoUrlCache.get(cacheKey);
    if (cached) return Promise.resolve(cached);

    const existing = this.photoInFlight.get(cacheKey);
    if (existing) return existing;

    const request = fetchBinaryBlob(`/employees/${employeeId}/photo?v=${rev}`)
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        this.photoUrlCache.set(cacheKey, objectUrl);
        return objectUrl;
      })
      .finally(() => {
        this.photoInFlight.delete(cacheKey);
      });

    this.photoInFlight.set(cacheKey, request);
    return request;
  }

  async openDocument(
    documentId: number,
    fileName: string,
    download = false,
  ): Promise<void> {
    const query = download ? "?download=1" : "";
    const blob = await fetchBinaryBlob(`/documents/${documentId}${query}`);
    const objectUrl = URL.createObjectURL(blob);
    if (download) {
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
    } else {
      window.open(objectUrl, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    }
  }

  upload(form: FormData): Promise<Result> {
    const part = form.get("action") === "photo" ? "photo" : "documents";
    return api<Result>(
      `/employees/${form.get("employee")}/${part}`,
      "POST",
      form,
    );
  }

  verify(employeeId: number, documentId: number): Promise<Result> {
    return api<Result>(
      `/employees/${employeeId}/documents/${documentId}/verify`,
      "PATCH",
    );
  }

  remove(employeeId: number, documentId: number): Promise<Result> {
    return api<Result>(
      `/employees/${employeeId}/documents/${documentId}`,
      "DELETE",
    );
  }
}

export const documentApiService = new DocumentApiService();
