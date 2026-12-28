# M-Ployee API v1

Semua endpoint di bawah memakai awalan `/api/v1`. Untuk pengembangan, panggil melalui proxy Vite atau lewat `http://127.0.0.1:4000/api/v1`. Metode POST, PUT, PATCH dan DELETE mewajibkan header `X-Mployee: 1`. Gunakan `Content-Type: application/json` untuk JSON. Biarkan klien mengatur boundary untuk multipart.

## Kontrak respons

Respons JSON memuat lima field berikut. ID permintaan juga tersedia pada header `X-Request-Id`. Endpoint unduh mengembalikan konten biner jika berhasil. Kegagalan unduh tetap mengembalikan JSON.

| Field | Tipe | Arti |
| --- | --- | --- |
| `success` | boolean | Menandai keberhasilan operasi |
| `message` | string | Pesan yang dapat ditampilkan di UI |
| `data` | object atau null | Hasil operasi. Bernilai null saat gagal atau saat keluar |
| `error` | object atau null | Kode masalah serta daftar field opsional |
| `requestId` | string | UUID untuk menghubungkan permintaan dengan log |

Contoh ketika profil baru berhasil dibuat, HTTP 201

```json
{
  "success": true,
  "message": "Profil disimpan",
  "data": {"id": 17, "createdId": 17},
  "error": null,
  "requestId": "ab18cd2c-44f3-4f00-a009-78fc466831cc"
}
```

Contoh ketika validasi gagal, HTTP 422

```json
{
  "success": false,
  "message": "Periksa isian email.",
  "data": null,
  "error": {"code": "VALIDATION_ERROR", "fields": ["email"]},
  "requestId": "b65fbfab-44d3-4995-aa63-9e96d0c1c132"
}
```

| HTTP | Kode | Penanganan klien |
| --- | --- | --- |
| 400 | INVALID_INPUT | Perbaiki isi atau format input |
| 401 | UNAUTHORIZED | Masuk kembali |
| 403 | FORBIDDEN | Periksa hak akses, header dan origin |
| 404 | NOT_FOUND | Periksa ID atau rute |
| 409 | CONFLICT | Muat ulang data dan periksa konflik |
| 413 | TOO_LARGE | Perkecil berkas atau badan permintaan |
| 422 | VALIDATION_ERROR, INVALID_REFERENCE | Koreksi field atau relasi yang tidak ditemukan |
| 429 | RATE_LIMIT | Tunggu sebelum mencoba lagi |
| 500 | SERVER_ERROR | Hubungi pengelola dengan requestId |

## Endpoint

Ganti `:employee` dengan ID karyawan dan `:id` dengan ID record yang dituju. Server menentukan peran melalui sesi.

| Metode | Rute | Fungsi dan izin |
| --- | --- | --- |
| GET | `/health` | Periksa koneksi database |
| POST | `/auth/login` | Masuk dengan email dan password |
| POST | `/auth/logout` | Cabut sesi dan hapus cookie |
| GET | `/workspace` | Ambil direktori, profil, kompetensi, dokumen, pengajuan, notifikasi dan data administrasi sesuai hak akses |
| PATCH | `/notifications/seen` | Tandai seluruh notifikasi milik pengguna sebagai dibaca |
| POST | `/employees` | Tambah profil dan penempatan awal. HR atau Super Admin |
| PUT | `/employees/:employee` | Perbarui profil dan riwayat penempatan. HR atau Super Admin |
| PATCH | `/employees/:employee/archive` | Alihkan status aktif atau arsip. Pengarsipan mencabut akses akun |
| PUT | `/employees/:employee/access` | Ubah role, email, kata sandi opsional dan status akses. Khusus Super Admin terhadap akun lain |
| POST | `/employees/:employee/requests` | Ajukan perubahan profil sendiri |
| PATCH | `/employees/:employee/requests/:id` | Tinjau sekali dalam transaksi. HR atau Super Admin |
| POST | `/employees/:employee/details/:table` | Tambah catatan milik sendiri atau oleh HR |
| DELETE | `/employees/:employee/details/:table/:id` | Hapus catatan |
| PUT | `/employees/:employee/skills` | Buat atau ubah kompetensi |
| PATCH | `/employees/:employee/skills/:id/verify` | Verifikasi oleh atasan langsung berperan Manager atau oleh HR |
| DELETE | `/employees/:employee/skills/:id` | Hapus kompetensi |
| GET | `/employees/:id/photo` | Tampilkan foto profil |
| POST | `/employees/:employee/photo` | Unggah foto sendiri atau oleh HR |
| GET | `/documents/:id` | Lihat berkas sendiri atau sebagai HR. Tambahkan `?download=1` untuk mengunduh |
| POST | `/employees/:employee/documents` | Unggah dokumen pribadi atau oleh HR |
| PATCH | `/employees/:employee/documents/:id/verify` | Verifikasi dokumen oleh HR |
| DELETE | `/employees/:employee/documents/:id` | Hapus dokumen milik sendiri atau sebagai HR |

Semua fungsi HR juga tersedia bagi Super Admin. Data tanggungan, alamat, kontak darurat, dokumen dan pengajuan dibatasi per karyawan untuk akun non-HR. Hanya Super Admin yang mendapatkan daftar akun dan peran. Riwayat aktivitas hanya tersedia bagi HR dan Super Admin.

## Mencoba dari terminal

Gunakan contoh ini dalam terminal Bash pada instalasi lokal berisi data demo. File cookie berisi sesi. Hapus setelah selesai.

```bash
API=http://127.0.0.1:4000/api/v1
COOKIE=$(mktemp)
curl -sS -c "$COOKIE" -H 'Content-Type: application/json' -H 'X-Mployee: 1' \
  -d '{"email":"vincent.santoso@vsg.example","password":"Mployee-demo-17!"}' "$API/auth/login"

curl -sS -b "$COOKIE" "$API/workspace"

curl -sS -b "$COOKIE" -H 'Content-Type: application/json' -H 'X-Mployee: 1' \
  -d '{"name":"Indah Sari","email":"indah@example.org","phone":"081234567890","bio":"Desainer produk","dept":"Design","job":"Product Designer","location":"Jakarta","kind":"Tetap","manager":9,"joined":"2025-01-15"}' \
  "$API/employees"

curl -sS -b "$COOKIE" -X POST -H 'X-Mployee: 1' "$API/auth/logout"
rm "$COOKIE"
```

## Bentuk payload

| Operasi | Isi |
| --- | --- |
| Profil | Gunakan semua field contoh di atas. `manager` bisa null. `kind` menerima Tetap, Kontrak, Magang, atau Paruh waktu. Saat edit, pertahankan `joined` dan pilih `effective` untuk tanggal awal penempatan baru |
| Akses | `{"email":"nama@example.org","enabled":true,"role":4,"password":"ganti-dengan-nilai-unik"}`. Angka 1–4 mewakili Super Admin, HR Admin, Manager dan Karyawan |
| Ajukan perubahan | `{"phone":"08123456789","bio":"Bio terbaru"}` |
| Tinjau | `{"approve":false,"note":"Periksa nomor telepon"}`. Catatan wajib saat menolak |
| Catatan | `{"title":"Universitas Contoh","detail":"S1 Informatika","start":"2018-07-01","end":"2022-07-01"}`. Kedua tanggal boleh null |
| Kompetensi | `{"name":"React","category":2,"level":4}`. Level yang diizinkan 1 hingga 5 |
| Foto | Multipart dengan field `file` JPG, PNG, atau WebP hingga 5 MB |
| Dokumen | Multipart dengan `file`, `category` dan `expiry` opsional. PDF atau format foto hingga 5 MB |

Nilai `:table` dipilih dari `educations`, `work_experiences`, `certifications`, `dependents`, `emergency_contacts` atau `employee_addresses`. Skema validasi berada di `applications/core/src/helpers/schema.ts`. Cookie sesi HttpOnly berakhir setelah 8 jam secara bawaan. Login berikutnya pada akun yang sama menggantikan sesi terdahulu.
