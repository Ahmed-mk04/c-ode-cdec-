# C-ODE

C-ODE is a competitive-programming platform under development. This repository
contains cinematic and contestant UI previews, plus Admin and Arena preview
work. Most competition behavior is simulated; there is no
production competition backend, authentication, database, or judging engine.

## Documentation

- [Project specification](docs/PROJECT_SPEC.md): authoritative requirements
  and unresolved decisions.
- [Architecture](docs/ARCHITECTURE.md): stack, routes and integration boundaries.
- [Roadmap](docs/ROADMAP.md) and [progress checkpoint](docs/PROGRESS.md).
- [Installation and startup](docs/installation.md).
- [Development instructions](AGENTS.md).

## Quick start

Install dependencies separately at the repository root, in `frontend/`, and
in `backend/` using `npm install`. Copy the backend example environment file
to a local environment file and configure it for your environment; never
commit secrets.

From the repository root:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start backend and frontend together |
| `npm run dev:frontend` | Start Vite (default port 3000) |
| `npm run start:backend` | Start Express |
| `npm run build:frontend` | Build frontend |
| `npm run lint` | Lint backend and frontend |
| `npm test` | Run Node unit and adapter tests |
| `npm run test:browser` | Run isolated Chrome regressions against a fresh Vite server on `localhost:3014` (see `tests/browser/README.md`) |

The currently implemented backend endpoint is `GET /api/health`. Competition,
challenge, rules and tournament data in development is browser-local mock state,
not backend authority. Preview routes and their development-only restrictions
are listed in the architecture document. Check `git status` before starting to
identify local changes.
