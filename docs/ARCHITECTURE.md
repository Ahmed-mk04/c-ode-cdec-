# Architecture and integration boundaries

## Current handover and ownership

Root `CLAUDE.md` is the mandatory final contract: the approved frontend is
authoritative and backend adapts. All approved presentation/controls/animations/
audio/roles and competition behavior are protected; outside connectivity, changes
need explicit owner approval beforehand. The single exception is the external
developer's implemented execution system (format/methodology/starters/tests/
judge/languages/DTOs), inspected before narrow Arena adaptation. Do not assume
functions or stdin/stdout; preserve Arena appearance/Run/Submit/Results.
Work on a separate integration branch and compare the real baseline in
`FRONTEND_PRESERVATION_BASELINE.md` before merge.

[FRONTEND_HANDOVER.md](FRONTEND_HANDOVER.md) is the audited integration entry
point; [FRONTEND_INVENTORY.md](FRONTEND_INVENTORY.md) maps every source component.
Backend and online hosting are owned independently by the receiving developer.
The local infrastructure and stack-specific topology described below are
historical work/proposals, not technology requirements or verified deployment.
Approved behavior is transport/provider-neutral. Production operational routes
are still DEV-gated or fail closed; a passing build is not a live platform.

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

The single logical owners are Competition Control for lifecycle operations
(including shared knockout duration and Sudden Death controls); the shared
challenge directory/editor for challenges, waves and per-challenge scoring;
shared Leaderboard for adjustments and history; shared Bracket for tournament
configuration, seeding display, bracket inspection and read-only automatic
match results/tie state; shared Rules for editing and publication; Teams
administration for accounts and sessions; and Submissions for oversight. The
target Bracket has no manual match-result confirmation or score-entry control.
Audit records remain internal to these operation owners; there is no standalone
Activity Logs interface. Do not introduce standalone scoring, wave, settings,
activity-log or projector-control pages.

The implemented development Settings surface has exactly three sections:
Competition Control, Teams Management and Submissions. Challenge and Wave
Management lives in the shared Arena/Case Directory, Tournament Management in
the shared Bracket, manual score adjustments and Adjustment History in the
shared Leaderboard, and Rules Management in the shared Rules page.

## Stack and repository

- `frontend/`: React 19, Vite 6, JavaScript, scoped CSS, Lucide and Framer
  Motion; Monaco and resizable panels support the
  Arena. `frontend/public/` serves local images, fonts and audio.
- `backend/`: Node.js 24.22, Express 5, Helmet, CORS, Zod, Pino and Prisma
  7.10.1 with `@prisma/adapter-pg` for PostgreSQL. The implemented Phase 02
  infrastructure exposes `GET /api/health` (liveness) and
  `GET /api/health/ready` (PostgreSQL readiness), validates environment
  configuration, logs structured requests and shuts down gracefully. The only
  Prisma model is the `schema_metadata` infrastructure probe. There is no
  authentication, competition API, Socket.IO server or judging implementation
  yet. The earlier proposed stack is Node.js, Express 5, PostgreSQL, Prisma,
  Socket.IO, self-hosted Judge0 CE, Docker Compose and Nginx, with detailed
  API/event/transaction contracts in `BACKEND_CONTRACTS.md`.
- `tests/`: Node unit/validation tests plus isolated Chrome regressions under
  `tests/browser/` (Playwright-core against Vite on `localhost:3014`). The
  browser suite launches its own Chrome contexts and never touches a user's live
  browser profile.
- `archive/unfinished-tournament-simulator/`: non-executable preservation of
  the unfinished simulator UI and its removed CSS rule. It is not imported,
  routed, built, or reachable from ADMIN navigation; its old browser-storage
  namespace is left untouched.
- `docs/`: project documentation and installation guide.
- Root infrastructure: `compose.yaml` (PostgreSQL 17.6, one-shot `migrate`
  service, API on `localhost:5000`), `backend/Dockerfile` (build, migrate and
  runtime stages), root `.env.example` and `backend/.env.example`.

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
scaffolds with a unified editor and a protected canonical declaration, but does
not execute code yet. These execution conventions describe the current mock,
not requirements for the external judge. Inspect and map his actual submission/
starter/test/language/DTO conventions under the single exception. Private
competition data must not leak to TEAM/PROJECTOR clients. Its decay preview
starts from a browser-local first
acceptance, not a synchronized global server event. Direct Sudden Death is
integrated through the shared adapters and scheduled attempts, with simulated
judging only. The preview still contains legacy manual Bracket result controls
and local projector mock methods; these are not target backend contracts and
are replaced during backend integration.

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

## Backend Phase 02 infrastructure (implemented foundation)

The Phase 02 foundation is implemented in `backend/` and `compose.yaml`:

- **Configuration:** `src/config/env.js` validates `NODE_ENV`, `PORT`,
  `API_PREFIX`, `LOG_LEVEL`, `DATABASE_URL` and `DB_READINESS_TIMEOUT_MS` with
  Zod; startup fails with an explicit error on invalid values.
- **Database access:** `src/lib/prisma.js` creates the generated Prisma 7.10.1
  client with `@prisma/adapter-pg`. `src/services/database.js` checks
  connectivity with `SELECT 1` under a timeout. `prisma/schema.prisma`,
  `prisma7.config.js`, `prisma/migrations/20261224000000_init` and
  `scripts/migrate-test-db.js` define the baseline schema/migration workflow.
  `schema_metadata` is only an infrastructure probe, not a domain model.
- **HTTP behavior:** `GET /api/health` remains liveness-only and returns
  `{status:"ok", timestamp}`. `GET /api/health/ready` returns `200` with
  database status/latency when PostgreSQL responds and `503` when it does not
  or is not configured. Unknown routes return a structured `NOT_FOUND` error
  envelope with the request ID.
- **Logging/shutdown:** Pino and `pino-http` emit structured JSON logs with a
  per-request `x-request-id` (incoming IDs are accepted when short). Health
  liveness probes are not auto-logged; secrets and auth/cookie headers are
  redacted. SIGINT/SIGTERM close the HTTP server and disconnect Prisma.
- **Container topology:** `compose.yaml` starts PostgreSQL 17.6, runs
  `prisma migrate deploy` in a one-shot `migrate` service, then starts the API
  image with Node 24.22.3. Both host ports bind to `127.0.0.1`; Vite on
  `localhost:3014` is untouched.
- **Verification status:** unit tests, lint, Prisma schema validation and
  client generation run on the current Windows host. Docker, WSL and a local
  PostgreSQL server are absent, so live migrations, Compose startup and the
  guarded database integration tests have **not** been executed there.
- **Data policy:** initialize a fresh PostgreSQL database. Existing
  browser-local preview data is preserved and never silently imported into
  official storage.

## Historical backend architecture proposal (later phases not implemented)

`BACKEND_CONTRACTS.md` defines the approved contract for remaining backend
development, interpreted with the technology-neutral handover. The current local
backend implements only the infrastructure foundation
above; authentication, competition APIs, Socket.IO, judging workers, Nginx and
the broader Prisma domain schema do not exist yet.

- **Offline LAN topology:** Linux Docker Compose host with Nginx LAN TLS,
  static frontend, Express 5 + Socket.IO API, worker processes, application
  PostgreSQL, and self-hosted Judge0 CE with isolate on internal networks.
  Only Nginx is reachable from the 16 team PCs, admin PC and projector PC; no
  runtime internet dependency.
- **Server authority:** accounts/sessions/roles, one active session per account
  for TEAM, ADMIN and PROJECTOR,
  challenge versions and test privacy, competition/stage/Sudden Death clocks,
  submission acceptance/ordering, scoring ledger, automatic knockout result
  finalization, rankings/draws, placements and presentation deliveries are
  durable backend state (database/ORM choice independent). Clients render server deadlines and state; they do
  not mutate authority through browser storage or Web Locks.
- **Targeted realtime:** REST owns mutations and snapshots; Socket.IO emits
  committed outbox events to role/team rooms only. VS Battle Intro at each
  knockout stage targets each match's two teams with the actual opponent and
  synchronized server countdown. Finalized match results immediately deliver
  the existing BattleVictory cinematic to both participants only. Reconnect
  fetches an authoritative snapshot and resynchronizes; events are at-least-
  once with deduplication/version gap detection.
- **Automatic results and direct Sudden Death:** no manual match-result
  confirmation, score-entry dialog, placement override or winner-picker API.
  After stage closure and pending submission settlement, the backend computes
  match scores from match-scoped official records and commits non-tied results;
  ties require Sudden Death, using acceptance order and settling other matches
  independently. Decisions and timers survive restart.
- **Synchronized participant music:** all participant PCs follow one
  server-maintained Conan playback timeline (track/anchor/state/revision) with
  reconnect recovery. A participant cinematic interrupts music only for the
  affected participants, who resume at the current shared playback position;
  other participants continue following the timeline. Local mute/volume
  preferences remain local; global/per-team mute policies are server-enforced.
  Projector ceremony audio is independent.
- **Read-only projector:** dedicated projector sessions receive read-only
  official ranking/reveal/placement data. Six-step ceremony navigation, black/
  fade state and audio remain local; no remote projector-control API exists.
- **External execution exception:** the existing external judge governs formats,
  methodology/starters/tests/evaluation/languages and execution DTOs. The earlier
  Judge0/function-harness/six-language/default-limit plan is superseded. Adapt
  only necessary Arena execution functionality, preserve presentation and
  competition rules, and keep private tests/reference data out of clients/public
  artifacts. Internal/infrastructure errors never incur contestant penalties.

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
timers, scoring, submission ordering and automatic result finalization;
synchronized participant music; projector data feeds; and published rules.
Preview state, manual result controls, mock projector control methods and
browser permissions are visual/development contracts, not security controls.
Use one authoritative settings source for eventual published rules. The Admin
challenge preview uses browser-local adapter persistence, versioned JSON
import, a contestant-shaped projection and starter templates; these are not
backend storage, authorization or a judging engine. Never send hidden tests or
reference solutions to contestant/projector clients or public logs/bundles.
See `BACKEND_CONTRACTS.md` for the complete endpoint, Socket.IO event, entity,
transaction and unresolved-decision contract.
