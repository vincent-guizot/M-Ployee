import { ERROR_CODE_MESSAGES } from "@/constants";
import type { ErrorDetail } from "@/types";

export interface CodedErrorLike {
  code?: string;
  message?: string;
  details?: ErrorDetail[];
}

const FIELD_LABELS: Record<string, string> = {
  email: "email",
  password: "kata sandi",
  name: "nama",
  phone: "nomor telepon",
  bio: "bio",
  dept: "departemen",
  job: "jabatan",
  location: "lokasi",
  kind: "status kerja",
  joined: "tanggal bergabung",
  effective: "tanggal efektif",
  title: "judul",
  detail: "keterangan",
  start: "tanggal mulai",
  end: "tanggal selesai",
  category: "kategori",
  level: "tingkat kompetensi",
  note: "catatan",
};

export function toastMessageFor(
  error: unknown,
  fallback = "Terjadi kesalahan. Silakan coba lagi.",
): string {
  if (!error) return fallback;

  if (typeof error === "object" && error !== null && "code" in error) {
    const coded = error as CodedErrorLike;
    if (
      coded.code === "VALIDATION_ERROR" &&
      Array.isArray(coded.details) &&
      coded.details.length > 0
    ) {
      const fields = Array.from(
        new Set(
          coded.details.map((d) => FIELD_LABELS[d.path] || d.path || "data"),
        ),
      );
      return `Periksa isian ${fields.join(", ")}.`;
    }
    if (coded.code && ERROR_CODE_MESSAGES[coded.code]) {
      return ERROR_CODE_MESSAGES[coded.code];
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
