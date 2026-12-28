# Port Scheme — M-Ployee

Format: `[3 | 5 | 2] + category + NN`

| Service | Workspace | Assigned Port | URL / Mapping |
| --- | --- | --- | --- |
| Backend API | `applications/core` | `3315` | `http://localhost:3315/api` (Swagger: `/api/docs`) |
| Frontend UI | `applications/interface` | `5515` | `http://localhost:5515` |
| PostgreSQL 17 | `localhost:1000` / `compose.yaml` | `1000` | Host `localhost:1000` (Docker mapping `1000` → `5432`) |
