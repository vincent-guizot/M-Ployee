# M-Ployee

Enterprise Information Management System (EIMS) untuk pengelolaan direktori, struktur organisasi, kompetensi, dokumen, dan persetujuan perubahan profil karyawan — diselaraskan dengan **Lighthouse Project Contract (`b8e72119`)**.

## Port standar proyek

| Layanan | Host Port | URL Lokal |
| --- | --- | --- |
| Backend API (`applications/core`) | `3315` | `http://localhost:3315/api` |
| Swagger OpenAPI UI | `3315` | `http://localhost:3315/api/docs` |
| Frontend UI (`applications/interface`) | `5515` | `http://localhost:5515` |
| PostgreSQL 17 (`postgres:17-alpine`) | `1000` → `5432` | `postgresql://postgres:postgres@localhost:1000/mployee` |

## Mulai cepat dengan data demo

Siapkan Node.js `>=22.13.0` (atau Node 24), npm, dan Docker dengan Docker Compose v2. Salin `.env.example` ke `.env` pada masing-masing aplikasi jika belum ada, lalu jalankan dari root monorepo:

```sh
npm install
npm run db:up
npm run db:setup
npm run dev
```

- Buka antarmuka di `http://localhost:5515`
- Periksa kesehatan API di `http://localhost:3315/api/health`
- Buka dokumentasi interaktif Swagger di `http://localhost:3315/api/docs`

### Akun demo (semua kata sandi: `123`)

| Peran EIMS | Role Kontrak | Email | Hak akses utama |
| --- | --- | --- | --- |
| Super Admin (`1`) | `ADMIN` | `vincent@owner.com` | Pemilik, kelola karyawan, atur akun/peran, monitoring, audit log |
| Super Admin (`1`) | `ADMIN` | `admin@mail.com` | Admin utama, kelola karyawan, atur akun/peran, monitoring, audit log |
| HR Admin (`2`) | `ADMIN` | `keisha.tan@mail.com` | Kelola karyawan, tinjau pengajuan profil, verifikasi dokumen, monitoring |
| Manager (`3`) | `MEMBER` | `dino@mail.com`, `anita.prameswari@mployee.com` | Verifikasi kompetensi anggota tim langsung |
| Karyawan (`4`) | `MEMBER` | `tests@mail.com`, `dina@mail.com`, `nadya.putri@mployee.com` | Kelola catatan pribadi, unggah dokumen, ajukan perubahan profil |

Total 20 akun karyawan aktif ter-seed (5 akun wajib + 15 akun campuran `@mail.com` dan `@mployee.com`), semuanya menggunakan kata sandi `123` (`bcryptjs`). Seeder bersifat **idempoten** (`npm run db:seed` dapat dijalankan berulang tanpa menggandakan data).

## Koneksi PostgreSQL 17 & Neon

| Mode | Konfigurasi `applications/core/.env` |
| --- | --- |
| Lokal (`localhost:1000`) | `DB_HOST=localhost`, `DB_PORT=1000` (atau `DATABASE_URL=postgresql://postgres:...@localhost:1000/mployee`). |
| PostgreSQL lokal mandiri | Sesuaikan port (mis. `5432`) dan kredensial pada `DATABASE_URL`/`DIRECT_URL` atau `DB_*`, lalu lewati `npm run db:up`. |
| Neon PostgreSQL 17 | Isi `DATABASE_URL` dengan host `-pooler` (`?sslmode=require`) dan `DIRECT_URL` dengan host langsung untuk CLI migrasi. `npm run db:create` otomatis dilewati pada `*.neon.tech`. |

## Arsitektur monorepo

| Lokasi | Tanggung jawab |
| --- | --- |
| `applications/core/` | Express 5 (ESM) + Sequelize 6 (`.cjs` CLI, migrasi & seeder) + Zod + JWT (`jsonwebtoken` + `bcryptjs`) + Swagger UI (`/api/docs`) |
| `applications/core/src/common/` | Validasi env (`config/env.ts`), 6-key response envelope (`contract/response.ts`), middleware (`request-id`, `auth`, `validate`, `error-handler`), paginasi, dan scope |
| `applications/core/src/observability/` | Modul standar `/api/health`, `/api/version`, `/api/public`, `/api/public/employees` (masked, tanpa PII), `/api/monitoring`, `/api/activities`, `/api/stats` |
| `applications/core/src/modules/` | Modul domain berbasis plain functions: `auth`, `workspace`, `employees`, `documents` |
| `applications/interface/` | React 19 + Vite 8 + React Router DOM 7 (`src/routes/`) + Tailwind CSS 4.3.5 + Axios (`src/services/api.ts`) + TanStack Query v5 + Zustand + Vitest |
| `documentations/` | [API.md](documentations/API.md), [DESIGN_SYSTEM.md](documentations/DESIGN_SYSTEM.md), [mployee.dbml](documentations/mployee.dbml), [PROJECT_CONTRACT.md](documentations/PROJECT_CONTRACT.md), [ARCHITECTURE.md](documentations/ARCHITECTURE.md), [CONVENTIONS.md](documentations/CONVENTIONS.md), [OBSERVABILITY.md](documentations/OBSERVABILITY.md), [PORTS.md](documentations/PORTS.md), [STACK.md](documentations/STACK.md), [DEFINITION_OF_DONE.md](documentations/DEFINITION_OF_DONE.md) |

### Keputusan penyelarasan arsitektur
1. **Struktur folder**: Mempertahankan `applications/core`, `applications/interface`, dan `documentations/` pada level root monorepo, dengan susunan internal mengikuti kontrak (`common/`, `constants/`, `database/`, `helpers/`, `observability/`, `modules/` di backend; `routes/`, `services/`, `features/`, `components/QueryState.tsx`, `lib/query-client.ts`, `lib/error-messages.ts`, `styles/tokens.css`, `tests/` di frontend).
2. **Autentikasi & Peran**: Mengadopsi penuh kontrak JWT Bearer (`accessToken` 15 menit dengan payload `{ sub, role, iat, exp }`, rotasi `refreshToken` 7 hari, hashing `bcryptjs`) sambil mempertahankan 4 level peran bisnis EIMS (`Super Admin`, `HR Admin` → `ADMIN`; `Manager`, `Karyawan` → `MEMBER`).
3. **Identitas Database**: Mempertahankan **Integer Auto-Increment Primary Key** (`EMP-001` s/d `EMP-999`) pada 23 tabel relasional EIMS sesuai kesepakatan proyek.

## Perintah verifikasi & build

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

- `npm run test:unit -w applications/core` menjalankan pengujian konfigurasi, `bcryptjs`, helper murni, dan kontrak HTTP tanpa memerlukan koneksi database aktif.
- `npm test` menjalankan Vitest pada `applications/interface` serta rangkaian integrasi penuh (`mployee_test` di `127.0.0.1`) pada `applications/core`.
