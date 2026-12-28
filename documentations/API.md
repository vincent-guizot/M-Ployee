# M-Ployee API Contract

Seluruh endpoint menggunakan awalan `/api` (tanpa segmen versi) pada `http://localhost:3315/api`. Dokumentasi interaktif Swagger tersedia di `http://localhost:3315/api/docs` (spesifikasi JSON: `/api/docs.json`).

## 1. Kontrak Respons (6-Key Envelope)

Setiap respons JSON memakai enam field standar berikut, dan menyertakan header `X-Request-Id`:

```json
{
  "success": true,
  "message": "Employee created",
  "data": { "id": 17, "createdId": 17 },
  "meta": null,
  "error": null,
  "requestId": "req_ab18cd2c-44f3-4f00-a009-78fc466831cc"
}
```

Respons gagal:

```json
{
  "success": false,
  "message": "Validation failed",
  "data": null,
  "meta": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [{ "path": "email", "message": "Invalid email" }]
  },
  "requestId": "req_b65fbfab-44d3-4995-aa63-9e96d0c1c132"
}
```

- `message` selalu berbahasa Inggris; `error.code` menggunakan konstanta `UPPER_SNAKE_CASE` yang dipetakan ke pesan Bahasa Indonesia di frontend melalui `applications/interface/src/lib/error-messages.ts`.
- Endpoint daftar (`GET /api/employees`, `GET /api/documents`, `GET /api/public/employees`) menerima `?page=1&limit=20&sort=-joined&q=keyword` dan mengisi `meta.pagination` = `{ page, limit, total, totalPages, hasNextPage, hasPrevPage }`.
- Endpoint `DELETE` mengembalikan HTTP `200` dengan `data: null`.

| HTTP | `error.code` | Arti |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR`, `BAD_REQUEST`, atau domain code | Validasi input gagal |
| 401 | `UNAUTHORIZED` | Token tidak ada, kedaluwarsa, atau kredensial salah |
| 403 | `FORBIDDEN` | Terautentikasi tetapi peran tidak diizinkan |
| 404 | `NOT_FOUND` | Endpoint atau data tidak ditemukan |
| 409 | `CONFLICT` | Duplikasi data atau konflik status |
| 413 | `PAYLOAD_TOO_LARGE` | Ukuran unggahan melebihi 5 MB |
| 422 | `UNPROCESSABLE` | Referensi relasi tidak valid |
| 429 | `RATE_LIMITED` | Batas percobaan login terlampaui |
| 500 | `INTERNAL_ERROR` | Kesalahan internal server |

## 2. Autentikasi JWT & Pemetaan Peran

- Header autentikasi: `Authorization: Bearer <accessToken>`
- Payload `accessToken` (15 menit): `{ sub: <userId>, role: "ADMIN" | "MEMBER", iat, exp }` (tanpa email/nama di dalam token).
- `refreshToken` (7 hari): dirotasi setiap `POST /api/auth/refresh` dan dicabut saat `POST /api/auth/logout` atau saat karyawan diarsipkan.
- Pemetaan peran EIMS ke peran kontrak:
  - `1` (`Super Admin`) & `2` (`HR Admin`) → `ADMIN`
  - `3` (`Manager`) & `4` (`Karyawan`) → `MEMBER`

## 3. Daftar Endpoint

### Observability
| Metode | Rute | Akses | Fungsi |
| --- | --- | --- | --- |
| GET | `/api/health` | Publik | Status aplikasi & probe koneksi PostgreSQL (HTTP 200 saat UP maupun DOWN) |
| GET | `/api/version` | Publik | Nama, tipe, versi, dan commit aplikasi |
| GET | `/api/public` | Publik | Metadata publik aplikasi & URL Swagger |
| GET | `/api/public/employees` | Publik | Direktori publik terpaginasi tanpa PII (tanpa email/telepon, nama di-masking `maskName`) |
| GET | `/api/public/employees/:id` | Publik | Ringkasan publik karyawan ter-masking berdasarkan ID |
| GET | `/api/monitoring` | `ADMIN` | Metrik Node.js, penggunaan memori, dan latensi database |
| GET | `/api/activities` | `ADMIN` | Gabungan maksimal 30 aktivitas terbaru lintas sumber data |
| GET | `/api/stats` | `ADMIN` | Statistik agregat karyawan, pengajuan perubahan, dan dokumen |

### Auth & Workspace
| Metode | Rute | Akses | Fungsi |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | Publik | Login dengan `{ email, password }` (`bcryptjs`), mengembalikan pasangan JWT + profil user |
| POST | `/api/auth/refresh` | Publik | Rotasi `{ refreshToken }` menjadi pasangan token baru |
| GET | `/api/auth/me` | Login | Profil user aktif `{ id, employeeId, email, name, role, roleId, roleName }` |
| POST | `/api/auth/logout` | Publik / Login | Mencabut refresh token aktif |
| GET | `/api/workspace` | Login | Snapshot konsisten direktori, profil, kompetensi, dokumen, pengajuan, notifikasi & audit sesuai peran |
| PATCH | `/api/notifications/seen` | Login | Menandai seluruh notifikasi pengguna sebagai sudah dibaca |

### Employees, Profile, Competencies & Documents
| Metode | Rute | Akses | Fungsi |
| --- | --- | --- | --- |
| GET | `/api/employees` | Login | Daftar karyawan terpaginasi (`?page=&limit=&sort=&q=`) |
| GET | `/api/employees/:employee` | Login | Detail satu karyawan |
| POST | `/api/employees` | HR / Super Admin | Tambah karyawan baru dan riwayat penempatan awal |
| PUT / PATCH | `/api/employees/:employee` | HR / Super Admin | Perbarui profil dan riwayat karier karyawan |
| PATCH | `/api/employees/:employee/archive` | HR / Super Admin | Arsipkan/aktifkan karyawan (mencabut sesi akun saat diarsipkan) |
| PUT / PATCH | `/api/employees/:employee/access` | Super Admin | Kelola email login, kata sandi (`bcryptjs`), peran (1–4), dan status akun |
| POST | `/api/employees/:employee/requests` | Pemilik Profil | Ajukan perubahan nomor telepon / bio |
| PATCH | `/api/employees/:employee/requests/:id` | HR / Super Admin | Setujui atau tolak pengajuan perubahan profil secara transaksional |
| POST | `/api/employees/:employee/details/:table` | Pemilik / HR | Tambah catatan (`educations`, `work_experiences`, `certifications`, `dependents`, `emergency_contacts`, `employee_addresses`) |
| DELETE | `/api/employees/:employee/details/:table/:id` | Pemilik / HR | Hapus catatan profil (`200` dengan `data: null`) |
| PUT | `/api/employees/:employee/skills` | Pemilik / HR | Tambah atau perbarui tingkat kompetensi (1–5) |
| PATCH | `/api/employees/:employee/skills/:id/verify` | Manager Atasan / HR | Verifikasi kompetensi anggota tim |
| DELETE | `/api/employees/:employee/skills/:id` | Pemilik / HR | Hapus kompetensi (`200` dengan `data: null`) |
| GET | `/api/employees/:id/photo` | Login | Unduh biner foto profil |
| POST | `/api/employees/:employee/photo` | Pemilik / HR | Unggah foto profil (`multipart/form-data`, field `file`, JPG/PNG/WebP ≤ 5 MB) |
| POST | `/api/employees/:employee/documents` | Pemilik / HR | Unggah dokumen (`multipart/form-data`, `file`, `category`, `expiry`) |
| PATCH | `/api/employees/:employee/documents/:id/verify` | HR / Super Admin | Verifikasi dokumen karyawan |
| DELETE | `/api/employees/:employee/documents/:id` | Pemilik / HR | Hapus dokumen (`200` dengan `data: null`) |
| GET | `/api/documents` | Login | Daftar metadata dokumen terpaginasi |
| GET | `/api/documents/:id` | Pemilik / HR | Pratinjau atau unduh (`?download=1`) berkas dokumen |

## 4. Contoh Pemanggilan via Terminal

```bash
API=http://127.0.0.1:3315/api

TOKEN=$(curl -sS -H 'Content-Type: application/json' \
  -d '{"email":"vincent@owner.com","password":"123"}' \
  "$API/auth/login" | node -e "process.stdin.on('data',d=>console.log(JSON.parse(d).data.accessToken))")

curl -sS -H "Authorization: Bearer $TOKEN" "$API/auth/me"
curl -sS -H "Authorization: Bearer $TOKEN" "$API/monitoring"
curl -sS -H "Authorization: Bearer $TOKEN" "$API/employees?page=1&limit=5"
```
