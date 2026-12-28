# Changelog

## [1.0.0] - 2026-12-28

### Aligned with Lighthouse Project Contract (`b8e72119`)
- **Ports & Compose**: Standardized ports to API `3315`, UI `5515`, and PostgreSQL `2215` (`postgres:17-alpine` in `compose.yaml`).
- **Backend (`applications/core`)**:
  - Migrated to ES Modules (`"type": "module"`) with CommonJS Sequelize CLI artifacts (`config/config.cjs`, `config/password.cjs`, `models/index.cjs`, `migrations/*.cjs`, `seeders/*.cjs`) and `scripts/db-create.mjs` (auto-skipping `*.neon.tech`).
  - Implemented 6-key English response envelope (`{ success, message, data, meta, error, requestId }`), `X-Request-Id` middleware, centralized error mapping (`400 VALIDATION_ERROR` with field details, `200` with `data: null` on `DELETE`), and standard list pagination (`?page=&limit=&sort=&q=`).
  - Replaced stateful cookie sessions & `scrypt` with JWT Bearer authentication (`POST /api/auth/login`, `POST /api/auth/refresh`, `GET /api/auth/me`, `POST /api/auth/logout`) and `bcryptjs`, mapping EIMS roles (`Super Admin`, `HR Admin` → `ADMIN`; `Manager`, `Karyawan` → `MEMBER`) while preserving 4-tier EIMS domain permissions and integer primary keys.
  - Added standard observability router (`/api/health`, `/api/version`, `/api/public`, `/api/public/employees` with masked names and zero PII, `/api/monitoring`, `/api/activities`, `/api/stats`) and Swagger UI at `/api/docs`.
  - Refactored domain logic into plain-function modules (`modules/auth`, `modules/workspace`, `modules/employees`, `modules/documents`) and made demo seeding idempotent.
- **Frontend (`applications/interface`)**:
  - Replaced native `fetch` with Axios (`src/services/api.ts`) including `unwrapItem`/`unwrapList`/`unwrapPage`, Bearer token injection, deduplicated refresh-token retry, and authenticated binary blob helpers for avatars and documents.
  - Added TanStack Query v5 (`QueryClientProvider`, `features/workspace/hooks.ts`), shared `QueryState` component, `src/lib/error-messages.ts` (`toastMessageFor` mapping English error codes to Bahasa Indonesia), 4-layer semantic tokens in `src/styles/tokens.css`, `src/routes/` (`ProtectedRoute`), ESLint flat config, and Vitest test suites.
