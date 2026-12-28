# Architecture — M-Ployee

```mermaid
flowchart LR
  U([User]) --> UI["React 19 + Vite 8 · applications/interface · :5515"]
  UI -- "6-key JSON envelope · /api · Bearer JWT" --> API["Express 5 (ESM) · applications/core · :3315"]
  API -- "Sequelize 6" --> DB[("PostgreSQL 17 · :2215")]
  API -. "/api/docs" .-> SW[Swagger UI]
```

## 1. Repository Layout
```text
M-Ployee/
├─ applications/
│  ├─ core/                  # Express 5 (ESM) + Sequelize 6 + Zod + JWT + Swagger
│  └─ interface/             # React 19 + Vite 8 + Tailwind CSS 4 + Axios + TanStack Query + Zustand
├─ documentations/           # Project contract, API, DBML schema, design system, observability, DoD
├─ compose.yaml              # PostgreSQL 17 (postgres:17-alpine) mapped to 127.0.0.1:2215:5432
├─ eslint.config.mjs         # Shared flat ESLint configuration
├─ CHANGELOG.md
├─ README.md
└─ package.json              # Delegating workspace scripts
```

## 2. Backend Request Lifecycle (`applications/core`)
1. `requestIdMiddleware` sets `req.requestId` and `X-Request-Id` response header first.
2. `helmet(...)`, `cors({ origin })`, and `express.json({ limit: "64kb" })`.
3. Swagger UI mounted at `/api/docs` (raw spec at `/api/docs.json`).
4. `optionalAuthenticate` + `createObservabilityRouter` under `/api` (`/health`, `/version`, `/public`, `/public/employees`, `/monitoring`, `/activities`, `/stats`).
5. Per-table domain modules under `/api`: `/api/auth`, `/api/workspace`, `/api/notifications`, `/api/audit-logs`, `/api/profile-requests`, `/api/skills`, `/api/employees` (plus nested table sub-routers), and `/api/documents`.
6. Class-based controllers (`*Controller`) read validated `req.valid` values, delegate to class-based services (`*Service`) backed by per-table models in `src/database/models/`, and respond exclusively through `sendSuccess` / `sendCreated` / `sendPaginated` / `sendDeleted`.
7. `notFoundHandler` answers unknown `/api` routes with `404 NOT_FOUND`; `errorHandler` maps all exceptions into the 6-key error envelope last.

## 3. Frontend Data Flow (`applications/interface`)
1. Routes in `src/routes/index.tsx` (`createBrowserRouter` + `ProtectedRoute`) render thin page compositions in `src/pages/index.tsx`.
2. Domain features consume TanStack Query hooks (`src/features/workspace/hooks.ts`) and client session state (`src/stores/session.ts`).
3. Hooks call `src/services/workspace.service.ts`, which delegates HTTP and binary blob calls exclusively to `src/services/api.ts` (Axios).
4. `src/services/api.ts` injects `Authorization: Bearer <accessToken>`, performs deduplicated refresh-token rotation on `401`, and unwraps envelopes via `unwrapItem` / `unwrapList` / `unwrapPage`.
5. Errors become `ApiError` and are localized into Bahasa Indonesia via `src/lib/error-messages.ts` (`toastMessageFor`).
6. `src/components/QueryState.tsx` renders uniform loading, empty, and error states.
