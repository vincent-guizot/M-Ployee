# M-Ployee

Aplikasi pengelolaan profil karyawan yang dapat dijalankan di komputer sendiri. Proyek ini mempertahankan desain direktori Mployee, navbar, halaman Pusat Bantuan dan Pengaturan, serta alur persetujuan profil.

## Mulai dengan data demo

Siapkan Node.js 22.13+ atau 24, npm dan Docker dengan Docker Compose v2. Jalankan perintah berikut **di folder yang berisi package.json utama**. File `applications/interface/.env` dan `applications/core/.env` sudah tersedia di dalam ZIP.

```sh
npm ci
npm run db:up
npm run db:setup
npm run dev
```

Buka [M-Ployee lokal](http://localhost:5173) dan periksa [kesehatan API](http://127.0.0.1:4000/api/v1/health). Vite meneruskan permintaan `/api` ke Express. Perintah `db:up` hanya menjalankan PostgreSQL 17 di Docker. Jika Anda memakai PostgreSQL yang sudah terpasang atau Neon, lihat bagian koneksi di bawah.

Untuk menjalankan kembali aplikasi setelah komputer dimatikan, jalankan `npm run db:up` dan `npm run dev`. Gunakan Ctrl+C untuk menghentikan aplikasi dan `npm run db:stop` untuk menghentikan database Docker. Volume data dipertahankan.

### Akun demo

| Peran | Email | Contoh penggunaan |
| --- | --- | --- |
| Super Admin | vincent.santoso@vsg.example | Tambah karyawan, atur akun, lihat log |
| HR Admin | keisha.tan@vsg.example | Tinjau pengajuan dan verifikasi dokumen |
| Manager | anita.prameswari@vsg.example | Verifikasi kompetensi Nadya |
| Karyawan | nadya.putri@vsg.example | Ajukan perubahan bio dan periksa status |

Kata sandi awal keempat akun lokal adalah `Mployee-demo-17!`. Ubah `SEED_PASSWORD` **sebelum** menjalankan seeder jika menginginkan kata sandi berbeda. Seeder menghasilkan 16 profil fiktif, empat akun aktif, dan tiga pengajuan. Mengubah file sesudah proses seeding tidak mengubah kata sandi yang sudah tersimpan.

Coba masuk sebagai Nadya, lalu pilih **Persetujuan → Ajukan Perubahan**. Ubah bio dan kirim. Keluar dan masuk sebagai Keisha. Buka **Persetujuan → Tinjau** untuk memeriksa bio sebelum dan sesudah perubahan. Setelah disetujui, perubahan muncul di profil dan audit. Gunakan profil browser yang berbeda untuk membuka dua sesi bersamaan.

## Koneksi PostgreSQL 17

| Pilihan | Langkah |
| --- | --- |
| Docker lokal | Biarkan kedua URL kosong. Perintah `npm run db:up` memakai `compose.yaml` dan konfigurasi di `applications/core/.env`. |
| PostgreSQL lokal | Buat database kosong bernama `mployee` milik pengguna yang memiliki izin membuat tabel. Sesuaikan `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, dan `DB_PASSWORD` di `applications/core/.env`. Lewati `npm run db:up`. |
| Neon | Gunakan proyek PostgreSQL 17 yang sesuai. Isi `DATABASE_URL` dengan URL koneksi dari Neon. Jika koneksi aplikasi memakai pooler, isi `DIRECT_URL` dengan URL langsung ke database dan branch yang sama untuk Sequelize CLI. Lewati `npm run db:up`. Ganti `SEED_PASSWORD` sebelum membuat demo jarak jauh. |

```dotenv
# Contoh pola URL saja. Gunakan hostname dan kata sandi dari proyek sendiri.
DATABASE_URL=postgresql://USER:PASSWORD@HOST_POOLER/DBNAME?sslmode=require
DIRECT_URL=postgresql://USER:PASSWORD@HOST_DIRECT/DBNAME?sslmode=require
```

Jika `DATABASE_URL` kosong, aplikasi menggunakan variabel `DB_*` lokal. Server memverifikasi sertifikat TLS untuk koneksi eksternal. Jika URL terisi dan koneksi gagal, aplikasi berhenti agar permintaan tulis tidak masuk ke database lain. Simpan URL hanya di backend. Variabel berawalan `VITE_` dapat dibaca browser.

## Instalasi tanpa data contoh

Untuk database kosong, pilih salah satu cara inisialisasi. `npm run db:setup` memasang data demo. Ikuti langkah berikut jika ingin membuat satu akun awal saja.

1. Jalankan `npm ci`, siapkan database kosong, lalu jalankan `npm run db:migrate`.
2. Aktifkan lima baris `ADMIN_*` di `applications/core/.env` dan isi nama, email, kata sandi unik minimal 12 karakter, telepon dan kota.
3. Jalankan `npm run db:bootstrap`. Hapus variabel `ADMIN_*` setelah akun pertama tersedia.
4. Masuk dengan akun awal. Tambah profil dari **Direktori Karyawan**, lalu atur email, kata sandi awal, peran dan status aktif melalui **Hak Akses**.

## Struktur dan teknologi

Monorepo memakai npm workspaces. Kedua aplikasi menggunakan TypeScript dengan pemeriksaan ketat. Versi dependensi terkunci dalam `package-lock.json`.

| Lokasi | Tanggung jawab |
| --- | --- |
| `applications/interface/src/app/` | Shell aplikasi, pembatasan halaman, dan 10 rute melalui React Router DOM dengan `createBrowserRouter` |
| `applications/interface/src/features/` | Modul autentikasi, direktori, dasbor, struktur organisasi, kompetensi, dokumen, persetujuan, admin, profil, bantuan, dan pengaturan |
| `applications/interface/src/components/ui/` | Komponen shadcn/ui. Konfigurasi berada di `applications/interface/components.json` |
| `applications/interface/src/components/shared/` | Avatar, kolom input, pilihan, menu, dialog dan komponen lintas fitur |
| `applications/interface/src/hooks/` | State interaksi daftar, pencarian, navigasi, dan dialog |
| `applications/interface/src/stores/` | Zustand untuk data workspace dan siklus sesi. Data karyawan hanya berada di memori |
| `applications/interface/src/constants/` | Menu, label peran, kategori dan pemetaan warna departemen |
| `applications/interface/src/helpers/` | Format tanggal WIB, ID, pencocokan teks, data form dan ekspor CSV |
| `applications/interface/src/services/` dan `types/` | Klien HTTP, pemetaan endpoint, tipe model dan payload |
| `applications/interface/src/styles/` | Token warna Tailwind CSS 4 dan shadcn, CSS dasar, serta penyesuaian responsif |
| `applications/core/src/routes/` | Endpoint Express versi 1 |
| `applications/core/src/controllers/` | Class yang membaca input HTTP dan mengembalikan respons |
| `applications/core/src/services/` | Class yang menerapkan izin, aturan bisnis dan transaksi |
| `applications/core/src/middlewares/` | Pemeriksaan sesi, origin, dan penanganan error |
| `applications/core/src/helpers/` | Skema validasi Zod dan kontrak respons |
| `applications/core/src/models/` | Model dan relasi Sequelize untuk 23 tabel bisnis |
| `applications/core/config/` dan `applications/core/src/config/` | Koneksi, konfigurasi CLI dan runtime, serta fungsi hash kata sandi |
| `applications/core/migrations/` dan `applications/core/seeders/` | Migrasi dan data demo Sequelize CLI |
| `documentations/` | [Kontrak dan rute API](documentations/API.md), [skema DBML](documentations/mployee.dbml), [panduan warna](documentations/Design.md) |

Interface (frontend) menggunakan React 19, Vite 8, React Router DOM 7, Tailwind CSS 4.3.5, shadcn/ui, Zustand 5, Framer Motion dan Lucide. Core (backend) menggunakan Node.js, Express 5, Sequelize 6, Sequelize CLI 6, pg, Multer, Helmet dan Zod. Proyek sudah diinisialisasi dengan `sequelize-cli init`. Konfigurasi `applications/core/.sequelizerc` menunjuk ke folder yang dipakai proyek. File migrasi, seeder, dan konfigurasi CLI memakai CommonJS agar dapat dijalankan langsung.

## Pengujian dan build

```sh
npm run typecheck
npm test
npm run build
npm start
```

- Jalankan pengujian integrasi dengan PostgreSQL lokal aktif. Test menggunakan `mployee_test` di 127.0.0.1, mengabaikan URL Neon dan mengisi data uji. Jika pengguna lokal tidak memiliki izin membuat database, buat `mployee_test` lebih dulu dan beri hak membuat tabel. Pastikan nama tersebut khusus untuk pengujian.
- Setelah build, Express dapat menyajikan frontend dan API pada [satu port](http://localhost:4000). Hentikan mode dev sebelum menjalankan `npm start`.
- Untuk server produksi, gunakan HTTPS, konfigurasi `NODE_ENV=production`, `APP_ORIGIN` sesuai alamat publik dan host yang sesuai dengan jaringan server. Sajikan antarmuka dan API pada origin yang sama. Gunakan kredensial unik dan cadangkan PostgreSQL. Simpan rahasia di pengelola rahasia server. Jangan gunakan akun demo untuk data personal.
- File `.env` sengaja masuk dalam paket lokal. Git mengabaikannya. Salin `.env.example` ke `.env` di tiap aplikasi saat bekerja dari salinan Git.

## Batasan versi mandiri

Versi ini memakai akun email dan kata sandi dengan satu sesi aktif per akun. Preferensi tersimpan per akun dalam browser. Foto dan dokumen hingga 5 MB tersimpan sebagai bytea di PostgreSQL. Endpoint workspace mengirim satu snapshot yang difilter menurut peran. Untuk direktori berukuran besar, pertimbangkan paginasi server dan penyimpanan objek terpisah. Migrasi di paket membuat skema baru. Data, file, dan identitas ChatGPT dari situs privat tidak disalin.
