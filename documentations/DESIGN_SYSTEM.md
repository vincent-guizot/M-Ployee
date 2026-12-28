# Design System & Interface Architecture — M-Ployee

Single source of truth for tokens: `applications/interface/src/styles/tokens.css`.

## 1. Four-Layer Token Architecture
1. **Brand scale**: `--color-brand-50` .. `--color-brand-900` (M-Ployee primary brand `#F65A20`, accessible high-contrast sign-in CTA `--color-brand-700: #C43C0B`).
2. **Semantic tokens**: `primary`, `secondary`, `accent`, `background`, `foreground`, `surface`, `card`, `muted`, `border`, `success` (`#107557`), `warning` (`#A76009`), `destructive` (`#BD3B30`), `info` (`#365BBC`), plus `-hover`, `-light`, and `-foreground` variants and department semantic tags (`--tag-*`).
3. **Typography**:
   - `--font-display`: **Plus Jakarta Sans** (`Jakarta`, bundled locally in `public/jakarta.woff2`)
   - `--font-body`: **Plus Jakarta Sans** / `Inter` fallback
   - `--font-mono`: **JetBrains Mono**
4. **Shape**: `--radius: 0.75rem`, `--shadow-sm`, `--shadow-md`.

## 2. Rules
- React components consume semantic tokens only (`0` raw hex colors in `.tsx` files).
- Dark mode overrides semantic tokens under `:root[data-theme="dark"]`.

## 3. Data & UI State Flow
- **Routing (`src/routes/`)**: Defined in `src/routes/index.tsx` with `createBrowserRouter` and `src/routes/ProtectedRoute.tsx`, rendering thin page compositions from `src/pages/index.tsx`.
- **HTTP Client (`src/services/api.ts`)**: Exclusive Axios client handling `Authorization: Bearer` headers, bounded refresh-token rotation, envelope unwrapping (`unwrapItem`/`unwrapList`/`unwrapPage`), and authenticated binary blob helpers (`src/services/workspace.service.ts`).
- **State & Error Mapping**: TanStack Query v5 (`src/lib/query-client.ts`, `src/features/workspace/hooks.ts`) + Zustand (`src/stores/session.ts`); English `error.code` constants map to Indonesian UI copy via `src/lib/error-messages.ts` (`toastMessageFor`).
- **Shared Query States**: `src/components/QueryState.tsx` standardizes loading, empty, and error/retry UI states.
