import {
  Users,
  LayoutDashboard,
  Network,
  Blocks,
  FolderClosed,
  ClipboardCheck,
  ShieldCheck,
  History,
  Phone,
  BriefcaseBusiness,
  GraduationCap,
  Award,
  House,
  type LucideIcon,
} from "lucide-react";
import type { RecordKey } from "@/types/domain";
export const groups: [string, ...[string, string, LucideIcon][]][] = [
  [
    "Menu Utama",
    ["dashboard", "Dasbor", LayoutDashboard],
    ["directory", "Direktori Karyawan", Users],
    ["org", "Struktur Organisasi", Network],
    ["talent", "Kompetensi", Blocks],
    ["docs", "Dokumen", FolderClosed],
  ],
  [
    "Administrasi",
    ["approvals", "Persetujuan", ClipboardCheck],
    ["access", "Hak Akses", ShieldCheck],
    ["audit", "Log Aktivitas", History],
  ],
];
export const pages: Record<string, string> = Object.fromEntries(
  groups.flatMap(([, ...links]) => links).map(([key, title]) => [key, title]),
);
pages.help = "Pusat Bantuan";
pages.settings = "Pengaturan";
export const roleNames = ["", "Super Admin", "HR Admin", "Manager", "Karyawan"];
export const kinds = ["Tetap", "Kontrak", "Magang", "Paruh waktu"];
export const recordTypes: Record<
  RecordKey,
  [string, string, string, LucideIcon]
> = {
  educations: ["Pendidikan", "Institusi", "Gelar dan jurusan", GraduationCap],
  work_experiences: [
    "Pengalaman kerja",
    "Jabatan",
    "Perusahaan",
    BriefcaseBusiness,
  ],
  certifications: ["Sertifikasi", "Nama sertifikasi", "Penerbit", Award],
  dependents: ["Tanggungan", "Nama lengkap", "Hubungan keluarga", Users],
  emergency_contacts: [
    "Kontak darurat",
    "Nama dan hubungan",
    "Nomor telepon",
    Phone,
  ],
  employee_addresses: ["Alamat", "Jenis alamat", "Alamat lengkap", House],
};
export const colors = [
  "peach",
  "sky",
  "mint",
  "lilac",
  "sand",
  "rose",
  "aqua",
  "blue",
  "lilac",
  "mint",
  "peach",
  "sky",
  "sand",
  "aqua",
  "blue",
  "rose",
];
export const deptColors: Record<string, string> = {
  Engineering: "blue",
  Marketing: "green",
  Design: "purple",
  Product: "orange",
  "Human Resources": "pink",
  Finance: "teal",
  Management: "slate",
};
export const blank = {
  dept: "",
  location: "",
  kind: "",
  skill: "",
  status: "Aktif",
};
export const docCategories = [
  "Identitas",
  "Kontrak",
  "Ijazah",
  "Sertifikat",
  "CV",
  "Lainnya",
];
