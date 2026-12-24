# C-ODE

## Frontend integration handover

Root [CLAUDE.md](CLAUDE.md) is the mandatory final preservation contract:
backend adapts to the approved frontend. The only functional exception is the
external developer's existing execution system, inspected before narrow Arena
adaptation; neither functions nor stdin/stdout is assumed. Arena presentation
and all competition rules remain protected. No other changes beyond necessary
connectivity without prior owner approval. Integrate on a separate branch and
compare genuine before/after evidence using
[the preservation baseline](docs/FRONTEND_PRESERVATION_BASELINE.md).

Start with [docs/FRONTEND_HANDOVER.md](docs/FRONTEND_HANDOVER.md) and
[docs/FRONTEND_INVENTORY.md](docs/FRONTEND_INVENTORY.md). Backend implementation
and online hosting are independently owned by the receiving developer; the
historical local backend/Compose stack below is optional, not a frontend
integration requirement. Most operational routes are still DEV-only mocks.
Repository visibility was public at the handover audit; never publish private
challenge imports, hidden tests, reference solutions or real credentials.

Frontend-only startup: `npm ci`, `npm ci --prefix frontend`,
`npm run dev:frontend`. No database/backend/environment secrets are needed for
the previews. Full audited commands and clean-clone test scope are in the handover.

C-ODE is a competitive-programming platform under development. This repository
contains cinematic and contestant UI previews and a minimal health API. The
earlier local backend foundation remains uncommitted and is not part of this
frontend release. Most competition behavior is still simulated in browser-local
previews; authentication, competition APIs, real judging and cross-device
synchronization are not implemented yet.

## Documentation

- [Project specification](docs/PROJECT_SPEC.md): authoritative requirements
  and remaining configuration decisions.
- [Backend contracts](docs/BACKEND_CONTRACTS.md): functional operation/event/
  ownership contracts, interpreted under the final preservation/exception rules.
- [Architecture](docs/ARCHITECTURE.md): stack, routes and integration boundaries.
- [Roadmap](docs/ROADMAP.md) and [progress checkpoint](docs/PROGRESS.md).
- [Installation and startup](docs/installation.md).
- [Development instructions](AGENTS.md).

## Quick start

Install dependencies separately at the repository root, in `frontend/`, and in
`backend/` using `npm install`. Copy `backend/.env.example` to `backend/.env`
for local backend runs; never commit secrets.

From the repository root:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start backend and frontend together |
| `npm run dev:frontend` | Start Vite (default port 3000) |
| `npm run start:backend` | Start Express (`localhost:5000`) |
| `npm run build:frontend` | Build frontend |
| `npm run lint` | Lint backend and frontend |
| `npm test` | Run committed root Node unit/mock tests (166 at the handover baseline) |
| `npm run test:browser` | Run isolated Chrome regressions against a fresh Vite server on `localhost:3014` (see `tests/browser/README.md`) |

## Historical local backend work (not included in the frontend tag)

The committed minimal backend provides `GET /api/health`. Separate unfinished
local work provides the following infrastructure, but is deliberately excluded
from `frontend-handover-v1` and is not required for frontend installation:

- `GET /api/health` — liveness, independent of the database.
- `GET /api/health/ready` — readiness; returns `200` when PostgreSQL responds
  and `503` when it is unavailable.
- Zod-validated environment configuration, structured Pino request logging
  with request IDs, and graceful shutdown.
- A Prisma 7 schema and initial migration for PostgreSQL. The only table is
  `schema_metadata`, an infrastructure connectivity probe; domain models are
  introduced by later phases.
- `compose.yaml` with PostgreSQL, a one-shot migration service and the API.

The following historical command applies only to that separate local work;
`compose.yaml` and the root environment example are not delivered in this tag:

```sh
cp .env.example .env   # set a local POSTGRES_PASSWORD, never commit .env
docker compose up --build -d
```

In that local proposal, `migrate` applies its migrations with
`prisma migrate deploy` before the API starts. No Docker, PostgreSQL server or WSL is installed on the current
Windows development host, so this stack and its migrations have not been
executed against a live database there; see `docs/PROGRESS.md` for the exact
verification status.

Competition, challenge, rules and tournament data in existing previews remains
browser-local mock state, not backend authority. Preview routes and their
development-only restrictions are listed in the architecture document. Check
`git status` before starting to identify local changes.
