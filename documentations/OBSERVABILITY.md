# Observability Module — M-Ployee

Diimplementasikan di `applications/core/src/observability/observability.router.ts` dan `activity-sources.ts`.

| Bagian | Rute | Akses | Sumber Data |
| --- | --- | --- | --- |
| Health | `GET /api/health` | Publik | `checkDatabase()` (`db.authenticate()`); tetap HTTP 200 saat `UP` maupun `DOWN` |
| Version | `GET /api/version` | Publik | `APP_NAME`, `APP_TYPE`, `APP_VERSION`, `GIT_COMMIT` |
| Public Info | `GET /api/public` | Publik | Nama aplikasi, environment, `docsUrl: "/api/docs"`, `serverTime` |
| Public Directory | `GET /api/public/employees` (+ `/:id`) | Publik | DTO allow-list karyawan aktif tanpa email/telepon, nama di-masking `maskName` |
| Monitoring | `GET /api/monitoring` | `ADMIN` | Versi Node, uptime, memori proses, dan latensi query PostgreSQL |
| Activities | `GET /api/activities` | `ADMIN` | Penggabungan maks. 30 aktivitas terbaru (5 per sumber: `AuditLog`, `ProfileChangeRequest`, `EmployeeDocument`) |
| Stats | `GET /api/stats` | `ADMIN` | Agregasi jumlah karyawan, pengajuan perubahan profil, dan dokumen |
