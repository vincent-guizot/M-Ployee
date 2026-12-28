# Conventions — M-Ployee

Dokumen ini merangkum konvensi kontrak yang diterapkan pada `applications/core` dan `applications/interface`.

## 1. Response Envelope
- Setiap endpoint JSON mengembalikan `{ success, message, data, meta, error, requestId }` dan header `X-Request-Id`.
- `message` berbahasa Inggris; `error.code` berbentuk `UPPER_SNAKE_CASE` dan diterjemahkan ke Bahasa Indonesia di `applications/interface/src/lib/error-messages.ts`.
- Daftar terpaginasi menggunakan `?page=1&limit=20&sort=-id&q=term` dan mengisi `meta.pagination` (`page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPrevPage`).
- Endpoint `DELETE` mengembalikan HTTP `200` dengan `data: null`.

## 2. Routes & Observability
- Seluruh endpoint berada di bawah `/api` tanpa segmen versi.
- Swagger UI disajikan pada `/api/docs` (JSON spec: `/api/docs.json`).
- Modul observability standar:
  - Terbuka: `GET /api/health`, `GET /api/version`, `GET /api/public`, `GET /api/public/employees`, `GET /api/public/employees/:id` (tanpa email/telepon, nama di-masking dengan `maskName`).
  - Khusus `ADMIN`: `GET /api/monitoring`, `GET /api/activities`, `GET /api/stats` (`401` tanpa token, `403` untuk `MEMBER`).

## 3. Auth & Data Decisions
- Autentikasi memakai JWT Bearer (`POST /api/auth/login`, `POST /api/auth/refresh`, `GET /api/auth/me`, `POST /api/auth/logout`) dengan `bcryptjs`.
- Payload access token ketat `{ sub, role, iat, exp }` (15 menit); refresh token (7 hari) ditandatangani dengan secret terpisah dan disimpan hash SHA-256-nya untuk rotasi & pencabutan.
- Empat peran bisnis EIMS dipertahankan (`1: Super Admin`, `2: HR Admin` → `ADMIN`; `3: Manager`, `4: Karyawan` → `MEMBER`).
- Primary key 23 tabel EIMS tetap menggunakan **Integer Auto-Increment** (`EMP-001` pada UI).
