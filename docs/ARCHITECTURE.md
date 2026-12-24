# Architecture and integration boundaries

## Approved unified architecture

C-ODE is one platform with ADMIN, TEAM and PROJECTOR roles. ADMIN and TEAM
share approved pages, components and data wherever practical; authorized Admin
editing controls appear in the relevant shared context. Dedicated Admin
contexts remain for genuinely administrative operations. The projector has
three independent local presentation pages and must not modify competition
timers, results or participation.

Keep global competition, tournament stage, individual match and individual
team participation state distinct. Teams may be active, waiting, awaiting the
final, eliminated or finished independently. Teams retain access to authorized
informational pages; eligibility and the active context determine official Run
and Submit permissions. Practice is separate.

All matches assigned to a stage start together, but the stage operation and
its VS, countdown, challenge access, victory, defeat and elimination events
target only the relevant teams. Unrelated teams remain unaffected. The backend
must authoritatively enforce these boundaries and restore state on reconnect.
Existing display props, mock bracket participants and local subscriptions are
not targeted event delivery or authorization.

The single logical owners are Competition Control for lifecycle operations;
the shared challenge directory/editor for challenges, waves and per-challenge
scoring; shared Leaderboard for adjustments and history; shared Bracket for
tournament configuration and match confirmation; shared Rules for editing and
publication; Teams administration for accounts and sessions; and Submissions
for oversight. Audit records remain internal to these operation owners; there
is no standalone Activity Logs interface. Do not introduce standalone scoring,
wave, settings, activity-log or projector-control pages.

The implemented development Settings surface has exactly three sections:
Competition Control, Teams Management and Submissions. Challenge and Wave
Management lives in the shared Arena/Case Directory, Tournament Management in
the shared Bracket, manual score adjustments and Adjustment History in the
shared Leaderboard, and Rules Management in the shared Rules page.

## Stack and repository

- `frontend/`: React 19, Vite 6, JavaScript, scoped CSS, Lucide and Framer
  Motion; Monaco and resizable panels support the
  Arena. `frontend/public/` serves local images, fonts and audio.
- `backend/`: Node.js, Express 5, Helmet and CORS. The currently wired API is
  the health endpoint, `GET /api/health`; there is no competition API or
  database implementation.
- `tests/`: Node unit/validation tests plus isolated Chrome regressions under
  `tests/browser/` (Playwright-core against Vite on `localhost:3014`). The
  browser suite launches its own Chrome contexts and never touches a user's live
  browser profile.
- `archive/unfinished-tournament-simulator/`: non-executable preservation of
  the unfinished simulator UI and its removed CSS rule. It is not imported,
  routed, built, or reachable from ADMIN navigation; its old browser-storage
  namespace is left untouched.
- `docs/`: project documentation and installation guide.

The frontend runs with `npm run dev:frontend` from the repository root or
`npm run dev` in `frontend/` (Vite defaults to port 3000). The root also defines
`npm run dev`, `npm run lint`, `npm run build:frontend`, `npm test`, and
`npm run test:browser`. Scripts operate on the current working tree, including
uncommitted changes. Browser regressions expect a freshly started Vite server
on `localhost:3014` (`npm run dev -- --host localhost --port 3014 --strictPort`
from `frontend/`): long-running HMR sessions add `?t=` module URLs that can
create a second module instance for dynamic test imports.

## Frontend organization

`frontend/src/App.jsx` contains the current lightweight pathname routing and
lazy imports. `frontend/src/components/` contains shared navigation, homepage,
investigation deck and cinematic components. Feature-specific previews and
models live under `frontend/src/features/`.

Other relevant paths: `frontend/src/assets/` holds imported branding;
`frontend/src/routes.js` lists main navigation labels; `backend/src/` contains
the Express app, health route and middleware; `tests/` holds Node test files.
Existing feature READMEs document component contracts.

The project contains a Monaco Arena, shared Leaderboard, Bracket, Rules,
Waiting Room, Team match presentations and admin settings. In development the
mock competition, teams, challenges, rules and tournament adapters persist
under browser `localStorage` keys and share state across same-origin tabs via
`storage` events and `navigator.locks`. This is browser-local preview
persistence only, not a backend or cross-device synchronization. The Arena
persists mock drafts/state and simulates verdicts with deterministic frontend
code: it does **not** execute submitted code, evaluate real hidden tests, or
serve as an official scoring service. Admin Teams uses a browser-local mock
adapter with fictional credential issuance; it is not connected to Login or a
backend.

The Arena uses named-argument examples and generated Python/C/C++ function
scaffolds with a unified editor and a protected first signature line, but does
not yet integrate the Phase 01 scalar-only registry or execute code. Its
in-progress decay preview starts from a browser-local first acceptance, not a
synchronized global server event. Direct Sudden Death is integrated through
the shared adapters and scheduled attempts, with simulated judging only.

Reusable admin elements include `AdminUI.jsx` (tables, filters, forms, dialogs
and feedback), shared Settings styling and operation-specific components. Do
not introduce a second admin layout.

## Preview routes

Preview URLs are standalone and do not imply production integration.

| Area | Routes | State |
| --- | --- | --- |
| Login | `/preview/login` | Committed mock UI |
| My Team, Waiting Room, Rules | `/preview/my-team`, `/preview/waiting-room`, `/preview/rules` | Committed; development-only routes |
| Cinematics / event displays | `/preview/battle-intro`, `/preview/battle-victory`, `/preview/phase-leader`, `/preview/champion`, `/preview/leaderboard-cinematic`, `/preview/live-display`, `/preview/bracket` | Committed previews |
| Arena | `/preview/arena-layout`, `/preview/arena-editor` | Mock previews |
| Leaderboard variants | `/preview/leaderboard`, `/preview/leaderboard-c-ode` | Previews |
| Admin | `/settings?role=admin` | Development-only unified Settings surface with Competition Control, Teams Management and Submissions |
| Projector | `/projector/login`, `/projector/live-ranking`, `/projector/phase-one-leader`, `/projector/championship` | Local mock session and presentations; no cross-device synchronization |

Other preview routes in `App.jsx` are `/preview`, `/preview/c-ode`,
`/preview/navbar`, `/preview/navbar/c-ode`, `/preview/hero`,
`/preview/hero-c-ode`, `/preview/mobius`, and `/preview/mobius-c-ode`.
The ordinary `/` homepage and `/arena`, `/brackets`, `/leaderboard`, `/rules`, and
`/team` navigation labels do not currently establish the full production
workflows. Verify actual route code before making integration assumptions.

## Future boundaries

The development-only mock uses shared competition, teams, challenges, rules and
tournament adapters that persist to browser-local storage and are read by the
shared operation pages within one browser origin. Same-origin tabs share writes
through `storage` events and Web Locks for score acceptance, settlement, stage
closure and Sudden Death commitment; these locks are coordination only, not
authentication or authoritative transactions. Projector pages use local
adapters and cannot synchronize with another device. Reloading rehydrates from
the browser's stored preview data; Reset Competition is an explicit user
operation. The unfinished tournament simulator UI is archived outside the
application build and is not an active integration path. Nothing here is
backend authoritative state.

Backend services must own team credentials and session enforcement; role-based
authorization; challenge/test privacy and secure execution; competition
timers, scoring and state; projector synchronization; and published rules.
Preview state and permissions are visual contracts, not security controls.
Use one authoritative settings source for eventual published rules. The Admin
challenge preview uses browser-local adapter persistence, versioned JSON
import, a contestant-shaped projection and starter templates; these are not
backend storage, authorization or a judging engine. Never send hidden tests or
reference solutions to contestant clients in the eventual backend.
