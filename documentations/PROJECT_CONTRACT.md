# Project Contract — M-Ployee

Aligned from Lighthouse config `b8e72119` (`2026-12-28`) with agreed project architectural decisions.

## 1. Project Information
| Field | Value |
| --- | --- |
| Project Name | M-Ployee |
| Purpose | Enterprise Information Management System (EIMS) For Employee Web Applications |
| Version | `1.0.0` |
| Workspaces | `applications/core` (API) · `applications/interface` (UI) · `documentations/` |
| Ports | API `3315` · UI `5515` · PostgreSQL `2215` (`postgres:17-alpine`) |

## 2. Agreed Architectural Decisions
1. **Workspace Layout**: Preserves `applications/core`, `applications/interface`, and `documentations/` at the monorepo root while adopting the contract's internal module boundaries.
2. **Authentication & Roles**: Uses JWT Bearer (`jsonwebtoken` + `bcryptjs`) on `/api/auth/login`, `/api/auth/refresh`, `/api/auth/me`, and `/api/auth/logout` (`accessToken` 15m `{ sub, role, iat, exp }`, rotated `refreshToken` 7d). Maps 4-tier EIMS business roles (`1: Super Admin`, `2: HR Admin` → `ADMIN`; `3: Manager`, `4: Karyawan` → `MEMBER`) so platform observability requires `ADMIN` while EIMS workflows retain full 4-role granularity.
3. **Database Identity**: Retains **Integer Auto-Increment Primary Keys** (`EMP-001`) across all 23 EIMS relational tables (`documentations/mployee.dbml`).

## 3. Where the Contract Lives
| Contract Surface | Path |
| --- | --- |
| 6-Key Envelope & Errors | `applications/core/src/common/contract/response.ts` + `common/middlewares/error-handler.ts` |
| Request ID | `applications/core/src/common/middlewares/request-id.ts` |
| Zod Validation & Async Wrapper | `applications/core/src/common/middlewares/validate.ts` |
| Pagination | `applications/core/src/common/pagination/pagination.ts` |
| Boot Env Validation | `applications/core/src/common/config/env.ts` |
| Constants & Error Codes | `applications/core/src/constants/index.ts` |
| Sequelize Persistence | `applications/core/config/config.cjs`, `models/index.cjs`, `migrations/*.cjs`, `seeders/*.cjs`, `src/database/` |
| JWT Auth Middleware | `applications/core/src/common/middlewares/auth.ts` |
| Observability Module | `applications/core/src/observability/observability.router.ts` |
| Swagger OpenAPI 3.0.3 | `applications/core/src/docs/openapi.ts` (`/api/docs`) |
| UI Axios Client | `applications/interface/src/services/api.ts` |
| UI Routing & Guard | `applications/interface/src/routes/index.tsx` + `ProtectedRoute.tsx` |
| UI Page Composition | `applications/interface/src/pages/index.tsx` |
| UI Error Code Localization | `applications/interface/src/lib/error-messages.ts` |
| UI Shared Query State | `applications/interface/src/components/QueryState.tsx` |
| UI Design Tokens & Vitest | `applications/interface/src/styles/tokens.css` + `applications/interface/tests/` |
