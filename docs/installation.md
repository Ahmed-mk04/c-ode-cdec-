# Installation and startup

## Frontend handover workflow

Read root `CLAUDE.md` first. Preserve approved frontend presentation/behavior
and work on a separate integration branch. The only execution exception follows
the inspected external judge, not a prescribed function methodology or stack.
Use `FRONTEND_PRESERVATION_BASELINE.md` to reproduce source/assets/screenshots
and compare before/after integration. No environment/credential file belongs
in the public documentation commit.

Backend and online hosting are owned independently; no local database or
historical backend stack is required to run the frontend mock.
See [FRONTEND_HANDOVER.md](FRONTEND_HANDOVER.md) for audited setup, routes,
clean-clone test scope, API/asset boundaries and deployment prerequisites.

From the repository root: `npm ci`, `npm ci --prefix frontend`, then
`npm run dev:frontend`. Default Vite port is 3000; isolated browser regressions
expect localhost:3014. Use `npm run lint --prefix frontend` and
`npm run build:frontend` for frontend verification. Root tests currently include
local uncommitted backend tests; the handover documents how to run the 166
baseline tests plus the separate seven championship audio tests without them.

The backend environment/migration/Compose instructions below describe earlier
optional local work, not required technology for the receiving developer.
Those unfinished infrastructure files, commands and extra backend tests are
not delivered by `frontend-handover-v1`; they cannot be assumed present in a
clean frontend clone. Use the frontend-only setup above for this handover.

See the root [`README.md`](../README.md) for installation and startup instructions.

## Quick reference

| Task | Command |
|------|---------|
| Install everything | `npm install` (root), then `npm install` in `frontend/` and `backend/` |
| Start both servers | `npm run dev` |
| Start backend only | `npm run start:backend` |
| Start frontend only | `npm run dev:frontend` |
| Build frontend | `npm run build:frontend` |
| Lint | `npm run lint` |
| Format | `npm run format` |
| Run root unit + backend foundation tests | `npm test` |
| Run backend package tests | `cd backend && npm test` |
| Run isolated Chrome regressions | start a fresh Vite server on `localhost:3014`, then `npm run test:browser` |

## Backend environment variables

Copy `backend/.env.example` to `backend/.env` and adjust:

| Variable | Default | Notes |
|---|---|---|
| `PORT` | `5000` | Backend API port; Vite preview port `3014` is unrelated |
| `NODE_ENV` | `development` | `development`, `test` or `production` |
| `API_PREFIX` | `/api` | Must start with `/`; trailing slashes are removed |
| `LOG_LEVEL` | `info` | `fatal`, `error`, `warn`, `info`, `debug`, `trace` or `silent` |
| `DATABASE_URL` | — | Required PostgreSQL URL (`postgresql://...`) |
| `DB_READINESS_TIMEOUT_MS` | `2000` | Readiness check timeout in milliseconds (100–30000) |

Startup fails with a clear error when required configuration is invalid.
Request and response headers are logged only with redaction; never commit
`backend/.env` or a root `.env`.

## Database migrations and tests

Prisma 7 uses `backend/prisma7.config.js`, `backend/prisma/schema.prisma` and
`backend/prisma/migrations/`. Run commands from `backend/`:

```sh
npm run db:validate        # validate the schema
npm run db:generate        # generate the client into src/generated/prisma
npm run db:migrate:dev     # create/apply a development migration (needs a live DB)
npm run db:migrate:deploy  # apply committed migrations
npm run db:migrate:status  # show migration status
```

Database integration tests require a dedicated database whose name ends with
`_test`; the test migration wrapper refuses other database names:

```sh
# PowerShell example
$env:TEST_DATABASE_URL = '<dedicated test database URL from private configuration>'
npm run db:test:migrate    # applies committed migrations to the *_test database
npm run test:db            # runs PostgreSQL/Prisma integration tests
```

Without `TEST_DATABASE_URL`, the integration suite is skipped explicitly and
does not report a pass. Unit tests under the repository root (`npm test`) do
not need PostgreSQL or Docker.

## Docker Compose (PostgreSQL and API)

`compose.yaml` at the repository root defines PostgreSQL 17.6, a one-shot
`migrate` service and the API (Node 24.22.3). It is intended for local Linux
development and offline LAN deployment:

```sh
cp .env.example .env       # set POSTGRES_PASSWORD and other root values
docker compose up --build -d
docker compose ps
docker compose logs api migrate
docker compose down        # add -v only when intentionally deleting the DB volume
```

Root `.env` variables used by Compose: `POSTGRES_USER`, `POSTGRES_PASSWORD`
(required), `POSTGRES_DB`, `POSTGRES_PORT`, `API_PORT`, `LOG_LEVEL`,
`DB_READINESS_TIMEOUT_MS`. PostgreSQL and the API bind to `127.0.0.1` only in
the Compose file; production LAN exposure through Nginx/TLS remains a later
milestone.

The current Windows host has no Docker, WSL or local PostgreSQL server, so the
Compose stack, migration service and live integration tests have not been
executed there. Run the commands above on a Docker-capable host to verify them.
