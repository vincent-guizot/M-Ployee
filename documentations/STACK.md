# Selected Stack Reference — M-Ployee

| Layer | Package / Version | Role in M-Ployee |
| --- | --- | --- |
| Language | TypeScript `~5.9.3` | Strict typechecking (`tsc --noEmit`) across `applications/core` & `applications/interface` |
| Backend | Express `^5.2.1` (`"type": "module"`) | HTTP API server on port `3315` under `/api` |
| ORM | Sequelize `^6.37.8` + `sequelize-cli` `^6.6.5` | PostgreSQL persistence (`src/database/` ESM + `.cjs` CLI config, migrations, idempotent seeders) |
| Database | PostgreSQL 17 (`postgres:17-alpine` / Neon PG 17) | Host port `2215` locally; `DATABASE_URL` (pooled) + `DIRECT_URL` (CLI) supported |
| Validation | Zod `^3.25.76` | Startup env validation + request `body` / `query` / `params` schemas |
| Auth | `jsonwebtoken` `^9.0.2` + `bcryptjs` `^3.0.2` | 15m access JWT (`{ sub, role, iat, exp }`) + rotated 7d refresh JWT |
| API Docs | `swagger-ui-express` `^5.0.1` | Interactive OpenAPI 3.0.3 documentation at `/api/docs` |
| Frontend | React `^19.2.6` + Vite `^8.0.13` + React Router `^7.18.0` | SPA interface on port `5515` using `createBrowserRouter` |
| Styling | Tailwind CSS `4.3.5` (`@tailwindcss/vite`) | 4-layer semantic design tokens in `src/styles/tokens.css` |
| Data Fetching | Axios `^1.13.0` + TanStack Query `^5.90.0` + Zustand `^5.0.9` | Centralized HTTP envelope client, query cache, and client session state |
| Linting & Tests | ESLint `^9.39.0` + `typescript-eslint` + `node:test` + Vitest `^3.2.4` | Flat ESLint config (`npm run lint`), backend HTTP/DB tests, and frontend Vitest suite |
