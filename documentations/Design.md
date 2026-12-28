# Panduan interface M-Ployee

## Token warna

Ubah nilai dasar di `applications/interface/src/styles/tokens.css`. Token semantik menghubungkan warna dasar dengan utility Tailwind CSS dan komponen shadcn/ui melalui `@theme inline`. Warna kartu dekoratif dan gelombang profil tetap berada di CSS direktori.

| Token | Nilai awal | Contoh utility | Penggunaan |
| --- | --- | --- | --- |
| `--primary` | #F65A20 | `bg-primary` | Aksi utama dan navigasi aktif |
| `--brand-700` | #C43C0B | `bg-brand-deep` | Tombol masuk dengan teks putih |
| `--accent` | #FFF1E9 | `bg-accent` | Sorotan oranye lembut |
| `--background` | #F7F8FA | `bg-background` | Latar kerja |
| `--card` | #FFFFFF | `bg-card` | Panel dan kartu |
| `--foreground` | #1D2231 | `text-foreground` | Judul dan isi |
| `--muted-foreground` | #687284 | `text-muted-foreground` | Teks sekunder |
| `--border` | #E5E8EE | `border-border` | Pemisah dan batas input |
| `--success` | #107557 | `text-success` | Berhasil |
| `--warning` | #A76009 | `text-warning` | Peringatan |
| `--destructive` | #BD3B30 | `text-destructive` | Gagal atau hapus |
| `--info` | #365BBC | `text-info` | Informasi |

Untuk mengganti label departemen, pilih warna di `deptColors` pada `applications/interface/src/constants/workspace.ts`, lalu ubah pasangan `--tag-*` dan `--tag-*-foreground`. Contohnya, departemen Design memakai warna purple.

## Menambah fitur

1. Buat folder fitur baru di `applications/interface/src/features/`. Tempatkan halaman, komponen lokal dan helper khusus fitur di sana.
2. Definisikan tipe respons di `types/domain.ts` dan panggil API melalui `services/api.ts`. Simpan state antarfitur di Zustand bila dibutuhkan beberapa halaman.
3. Tambahkan rute di `app/router.tsx` dan label navigasi di `constants/workspace.ts`. Terapkan pemeriksaan izin juga di service backend.
4. Gunakan `@/components/ui/button` untuk tombol shadcn/ui. Komponen yang dipakai beberapa fitur berada di `components/shared/`.
5. Gunakan utility Tailwind untuk layout baru dan CSS responsif pada `styles/workspace.css` untuk shell yang ada. Periksa layar kecil, navigasi keyboard, dan pengaturan pengurangan gerakan.

## Alur data

React Router menentukan halaman. Zustand menyimpan snapshot pengguna dan direktori selama sesi aktif. Hook `useWorkspace` mengelola filter, modal, navigasi dan penyimpanan. Setelah mutasi, klien mengambil ulang snapshot agar jumlah pengajuan, profil dan notifikasi konsisten. Hanya preferensi tampilan yang disimpan di localStorage.
