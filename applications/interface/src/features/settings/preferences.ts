export const defaults = {
  home: "directory",
  view: "grid",
  per: 12,
  sort: "default",
  date: "short",
  mini: false,
  unread: true,
  pending: true,
};
export type Preferences = typeof defaults;
export const choices: Record<string, [string | number, string][]> = {
  home: [
    ["directory", "Direktori Karyawan"],
    ["dashboard", "Dasbor"],
    ["org", "Struktur Organisasi"],
    ["talent", "Kompetensi"],
    ["docs", "Dokumen"],
    ["approvals", "Persetujuan"],
  ],
  date: [
    ["short", "25 Des 2026"],
    ["long", "25 Desember 2026"],
    ["numeric", "25/12/2026"],
  ],
  sort: [
    ["default", "Bawaan"],
    ["az", "Nama A–Z"],
    ["za", "Nama Z–A"],
    ["new", "Terbaru bergabung"],
    ["old", "Terlama bergabung"],
  ],
  per: [8, 12, 16, 24, 48].map((n) => [n, n + " karyawan"]),
  view: [
    ["grid", "Kartu"],
    ["list", "Tabel"],
  ],
};
const key = (id: number) => "m-ployee:preferences:" + id;
export function readPreferences(id: number) {
  const result = { ...defaults };
  try {
    const stored = JSON.parse(localStorage.getItem(key(id)) || "null") || {
      view: localStorage.getItem("m-view"),
      per: Number(localStorage.getItem("m-per")),
    };
    for (const name in result) {
      if (
        choices[name]?.some(([option]) => option === stored[name]) ||
        (!choices[name] && typeof stored[name] === "boolean")
      )
        Object.assign(result, { [name]: stored[name] });
    }
  } catch {}
  return result;
}
export function writePreferences(id: number, settings: Preferences) {
  try {
    localStorage.setItem(key(id), JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
