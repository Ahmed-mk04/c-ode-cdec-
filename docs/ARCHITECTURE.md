# Architecture and integration boundaries

## Stack and repository

- `frontend/`: React 19, Vite 6, JavaScript, scoped CSS, Lucide and Framer
  Motion; Monaco and resizable panels support the
  Arena. `frontend/public/` serves local images, fonts and audio.
- `backend/`: Node.js, Express 5, Helmet and CORS. The currently wired API is
  the health endpoint, `GET /api/health`; there is no competition API or
  database implementation.
- `tests/`: health, bracket, Arena mock scoring and Teams validation tests.
- `docs/`: project documentation and installation guide.

The frontend runs with `npm run dev:frontend` from the repository root or
`npm run dev` in `frontend/` (Vite defaults to port 3000). The root also defines
`npm run dev`, `npm run lint`, `npm run build:frontend`, and `npm test`.
Scripts operate on the current working tree, including uncommitted changes.

## Frontend organization

`frontend/src/App.jsx` contains the current lightweight pathname routing and
lazy imports. `frontend/src/components/` contains shared navigation, homepage,
investigation deck and cinematic components. Feature-specific previews and
models live under `frontend/src/features/`.

Other relevant paths: `frontend/src/assets/` holds imported branding;
`frontend/src/routes.js` lists main navigation labels; `backend/src/` contains
the Express app, health route and middleware; `tests/` holds Node test files.
Existing feature READMEs document component contracts.

The project also contains a Monaco Arena preview,
Arena layout, leaderboard variants, Admin Shell/Dashboard, and Teams
Management. The Arena persists mock drafts/state in browser storage and
simulates results; it does **not** execute submitted code. Its preview scoring
helpers and configuration are not an official scoring service. Admin Teams
uses an in-memory mock adapter and transient fictional credential issuance;
it is not connected to Login or a backend.

The Arena now uses named-argument examples and generated Python/C/C++ function
scaffolds with a unified editor and a protected first signature line, but does not yet integrate the Phase 01
scalar-only registry or execute code. Its in-progress decay preview starts from a
browser-local first acceptance, not a synchronized global server event.

Reusable admin elements include `AdminShell.jsx`,
`AdminUI.jsx` (tables, filters, forms, dialogs and feedback) and
`AdminDashboard.jsx`. Teams Management
reuses the shell and those components. Do not introduce a second admin layout.

## Preview routes

Preview URLs are standalone and do not imply production integration.

| Area | Routes | State |
| --- | --- | --- |
| Login | `/preview/login` | Committed mock UI |
| My Team, Waiting Room, Rules | `/preview/my-team`, `/preview/waiting-room`, `/preview/rules` | Committed; development-only routes |
| Cinematics / event displays | `/preview/battle-intro`, `/preview/battle-victory`, `/preview/phase-leader`, `/preview/champion`, `/preview/leaderboard-cinematic`, `/preview/live-display`, `/preview/bracket` | Committed previews |
| Arena | `/preview/arena-layout`, `/preview/arena-editor` | Mock previews |
| Leaderboard variants | `/preview/leaderboard`, `/preview/leaderboard-c-ode` | Previews |
| Admin | `/preview/admin`, `/preview/admin/teams`, `/preview/admin/challenges` | Development-only mock previews |

Other preview routes in `App.jsx` are `/preview`, `/preview/c-ode`,
`/preview/navbar`, `/preview/navbar/c-ode`, `/preview/hero`,
`/preview/hero-c-ode`, `/preview/mobius`, and `/preview/mobius-c-ode`.
The ordinary `/` homepage and `/arena`, `/brackets`, `/leaderboard`, `/rules`, and
`/team` navigation labels do not currently establish the full production
workflows. Verify actual route code before making integration assumptions.

## Future boundaries

Backend services must own team credentials and session enforcement; role-based
authorization; challenge/test privacy and secure execution; competition
timers, scoring and state; projector synchronization; and published rules.
Preview state and permissions are visual contracts, not security controls.
Use one authoritative settings source for eventual published rules. The Admin
challenge preview uses an in-memory adapter, versioned JSON import, a
contestant-shaped projection and starter templates; these are not backend
storage, authorization or a judging engine. Never send hidden tests or
reference solutions to contestant clients in the eventual backend.
