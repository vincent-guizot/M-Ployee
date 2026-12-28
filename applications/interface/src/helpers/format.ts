import type { Employee } from "@/types/domain";
export const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
export function dateLabel(
  value: string | null,
  withTime: boolean,
  style: string,
) {
  if (!value) return "–";
  const date = new Date(value);
  const zone = { timeZone: "Asia/Jakarta" };
  const day =
    style === "numeric"
      ? date.toLocaleDateString("en-GB", zone)
      : date.toLocaleDateString("id-ID", {
          ...zone,
          day: "numeric",
          month: style === "long" ? "long" : "short",
          year: "numeric",
        });
  return withTime
    ? day +
        ", " +
        date.toLocaleTimeString("id-ID", {
          ...zone,
          hour: "2-digit",
          minute: "2-digit",
        })
    : day;
}
export const fullId = (id: number) => "EMP-" + String(id).padStart(3, "0");
export const matches = (q: string, ...fields: unknown[]) =>
  fields.join(" ").toLowerCase().includes(q.toLowerCase().trim());
export const cls = (...arr: unknown[]) => arr.filter(Boolean).join(" ");
export const byName = (a: Employee, b: Employee) =>
  a.name.localeCompare(b.name, "id");
export const fd = (e: React.FormEvent<HTMLFormElement>) =>
  Object.fromEntries(
    Array.from(new FormData(e.currentTarget), ([key, value]) => [
      key,
      String(value),
    ]),
  ) as Record<string, string>;
export function downloadCSV(list: Employee[]) {
  const csv = [
    [
      "ID",
      "Nama",
      "Jabatan",
      "Departemen",
      "Lokasi",
      "Email",
      "Telepon",
      "Jenis pekerjaan",
      "Bergabung",
      "Status",
    ],
    ...list.map((p) => [
      fullId(p.id),
      p.name,
      p.job,
      p.dept,
      p.location,
      p.email,
      p.phone,
      p.kind,
      p.joined,
      p.active ? "Aktif" : "Arsip",
    ]),
  ]
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^([\s]*[=+@-])/, "'$1")
              .replace(/"/g, '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }),
  );
  a.download = "M-Ployee-" + today() + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
