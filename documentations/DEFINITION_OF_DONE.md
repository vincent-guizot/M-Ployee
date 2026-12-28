# Definition of Done: M-Ployee

## Purpose and Agreed Scope
Enterprise Information Management System (EIMS) For Employee Web Applications, diselaraskan dengan Lighthouse Project Contract (`b8e72119`) dengan keputusan arsitektur yang disepakati:
1. Mempertahankan struktur monorepo `applications/core`, `applications/interface`, dan `documentations/`.
2. Mengadopsi JWT Bearer (`jsonwebtoken` + `bcryptjs`) sambil mempertahankan 4 peran domain EIMS (`Super Admin`, `HR Admin` → `ADMIN`; `Manager`, `Karyawan` → `MEMBER`) dan 20 akun demo aktif (5 akun wajib + 15 akun eksisting `@mail.com`/`@mployee.com`, kata sandi `123`).
3. Mempertahankan Integer Auto-Increment Primary Key pada 23 tabel relasional EIMS dengan modul per-tabel berbasis class.
4. Koneksi PostgreSQL 17 lokal diarahkan ke `localhost:1000`.

## Checklist Status
- [x] Purpose, agreed scope, exclusions and observable acceptance criteria are documented.
- [x] API responses, request ids, validation, pagination and error codes follow `documentations/CONVENTIONS.md`; actual endpoints are documented in Swagger (`/api/docs`).
- [x] Authentication and role restrictions pass full success and rejection tests (`401` anonymous, `403` MEMBER, `200` ADMIN for `/api/monitoring` and `/api/activities`).
- [x] Database setup, schema changes, rollback (`db:migrate:undo:all`) and idempotent seed behavior verified against live PostgreSQL 17.10 (`localhost:1000`).
- [x] Environment values are validated at startup with Zod; secrets and personal data are excluded from public responses and logs.
- [x] Applicable loading, empty, error, retry and success states work through shared `QueryState` UI primitive.
- [x] Components use semantic design tokens (`src/styles/tokens.css`, 0 raw hex in `.tsx`); Axios lives strictly in `src/services/api.ts`.
- [x] Build, typecheck, lint and full test commands pass; exact commands and results are recorded below.
- [x] README documents reproducible setup, environment configuration, chosen local ports (`3315` / `5515` / `1000`) and architectural decisions.

## Verification Record

| Criterion | Command | Result | Evidence |
| --- | --- | --- | --- |
| Live DB create, migrate, seed & idempotency (`localhost:1000/mployee`) | `npm run db:setup && npm run db:seed` | Passed (exit 0) | Created `mployee`, migrated 23 tables, seeded 20 active `bcryptjs` users with 0 duplicates on repeat seed |
| Full monorepo test suite (Frontend Vitest + Live PostgreSQL `mployee_test` E2E) | `npm test` | Passed (exit 0) | `@mployee/interface`: 2 files, 8/8 passed; `@mployee/core`: 21/21 passed (0 failed) across `config.test.ts`, `http-contract.test.ts`, `contract.test.ts`, `workflows.test.ts` |
| Workspace TypeScript strict check | `npm run typecheck` | Passed (exit 0) | `@mployee/interface` and `@mployee/core` `tsc --noEmit` clean |
| Workspace ESLint flat-config check | `npm run lint` | Passed (exit 0) | 0 errors, 0 warnings across both workspaces |
| Production build (Frontend Vite 8 + Backend ESM `tsc`) | `npm run build` | Passed (exit 0) | `applications/interface/dist` and `applications/core/dist` compiled cleanly |
