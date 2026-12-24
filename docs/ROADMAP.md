# Roadmap

## Current workflow (2026-12-24)

Root `CLAUDE.md` is the final preservation contract. The approved frontend is
authoritative; backend adapts. Preserve all approved presentation/control/audio
and competition behavior. Outside connectivity the only functional exception is
the inspected external execution implementation; solution/submission/starters/
tests/judge/languages/DTOs may adapt as necessary without changing Arena design,
Run/Submit/Results or any competition rule. No other change without prior owner
approval. Use a separate integration branch and genuine before/after baseline
evidence under `FRONTEND_PRESERVATION_BASELINE.md` before merge.

Another developer independently owns backend implementation and online hosting.
Use [FRONTEND_HANDOVER.md](FRONTEND_HANDOVER.md) as the integration plan and
[FRONTEND_INVENTORY.md](FRONTEND_INVENTORY.md) as its source map. Earlier backend
stack/topology/migration phases below are retained historical proposals, not
mandatory implementation choices or authorization for further work here.
This handover does not advance backend phases or redesign any approved UI.

Next: agree neutral auth/API/DTO/event contracts; replace mock authority through
adapters; connect authenticated production routes; verify real judge, timers,
cross-device recovery, durable presentations and shared music timeline; complete
manual ceremony/audio and online deployment/security acceptance. Current
frontend tests/build pass at the mock level; production readiness remains blocked
by those integrations. Private challenge imports and credentials must be
transferred separately, never added to the public handover commit.

Phases are plans, not claims of backend implementation. The current frontend
checkpoint is verified at the browser-local mock level described in
`PROGRESS.md`; real judging and cross-device synchronization remain unstarted,
and manual championship ceremony verification is pending.

**Backend Phase 01 (architecture and contracts) is documentation-complete** in
`BACKEND_CONTRACTS.md`. **Backend Phase 02 (infrastructure and database
foundation) is partially verified**: environment validation, Prisma/PostgreSQL
configuration and initial migration, readiness endpoint, structured logging,
graceful shutdown, Docker/Compose definitions and unit tests are implemented.
Live Docker Compose startup, PostgreSQL migration execution and database
integration tests are blocked on the current Windows host because Docker, WSL
and PostgreSQL are not installed. Authentication, competition services,
scoring, judging, Socket.IO and frontend integration remain unimplemented.
Approved Phase 02 decisions (initial languages, configurable durations/scoring,
global versus match-scoped decay, pause behavior, shared music interruption,
single-session accounts with reconnect, default limits, fresh database with
preserved browser-local data, and presentation retention) are recorded in
`PROJECT_SPEC.md` and `BACKEND_CONTRACTS.md` section 16; remaining decisions
are listed there and must be confirmed before dependent milestones.

## Phase 00 — Architecture specification

The unified-role architecture, operation ownership, team-specific state and
targeted stage events are approved target requirements in `PROJECT_SPEC.md`.
This documentation step changes no application code. The existing previews are
not yet the target architecture. Route names, concrete migration design and
implementation sequencing remain proposals requiring approval.

## Phase 01 — Challenges Management, Bulk Import and Starter Code Generator

Visually approved Admin mock combines challenges and test cases, JSON v1
import and a 20-language template registry. In development its records persist
in browser-local mock storage, not a backend. See `PROGRESS.md` for verified
coverage and limitations; do not infer official behavior from the mock.

## Phase 02 — Coding Arena Upgrade

Visually approved function-based Arena preview with browser-local mock scoring
and public results. Verdicts are simulated in the frontend; real code execution,
authoritative judging and secure hidden tests remain unstarted. See
`PROGRESS.md`.

## Phase 03 — Competition and Scoring Administration

The development mock follows the approved shared-page ownership for
competition, teams, submissions, leaderboard, bracket, rules and Arena
challenge/wave operations. State persists in the browser and same-origin tabs
coordinate with `storage` events and Web Locks; this is not backend authority or
cross-device synchronization. The unfinished separate tournament simulator UI
is archived, not routed or built. Audit records remain internal infrastructure
rather than a standalone Activity Logs page. See `PROGRESS.md` for verified
coverage and limitations.

## Phase 04 — Projector and Audio Integration

Keep the existing three Projector presentation pages independently operated on
the projector computer. Connect approved presentation data and audio without
granting projector control over official timers, results or participation.
Contestant music and match cinematics are integrated browser-locally; projector
data is not synchronized across devices. Verify supplied asset authorization.

## Phase 05 — Backend and Database

**Backend Phase 02 foundation implemented; domain backend not started.**
Implemented: Zod environment validation, Prisma 7.10.1 + `@prisma/adapter-pg`
with the initial `schema_metadata` migration, live/ready health endpoints,
Pino structured request logging and request IDs, graceful shutdown,
`compose.yaml` (PostgreSQL 17.6, one-shot migration service, API) and guarded
database integration tests. Compose/migrations have not been run on a
Docker-capable host yet, and unit tests cover readiness behavior without a
live database. See `PROGRESS.md`.

Remaining: implement the broader approved Prisma domain models/migrations,
account/session/role enforcement, immutable challenge/test versions and
published rules, and authoritative competition/stage/Sudden Death clocks.
Browser-local mock storage, manual Bracket result controls and hard-coded
credentials are not substitutes.

## Phase 06 — Code Execution and Judging Engine

Not started at this checkpoint. Implement the official submission pipeline
(three-second cooldown, one in-flight, idempotency, ordered acceptance,
settlement barrier, append-only score ledger and automatic knockout result
finalization with direct Sudden Death), using the external developer's existing
execution system with private-data protection. The
present Arena simulator only returns deterministic simulated verdicts and is
not an execution or judging engine.

Execution-specific language/limit/test/starter/DTO conventions follow the actual
external implementation, not the historical function-based/six-language/default-
limit proposal. Inspect before choosing an architecture. Phase One decay is global; knockout decay
and scores are match-scoped; Sudden Death has no points, penalties or decay.
Pausing freezes timers/decay/countdowns and rejects new Run/Submit requests
while accepted submissions continue judging.

## Phase 07 — Real-Time Integration

Not started at this checkpoint. Implement authenticated Socket.IO role/team
rooms and outbox publication for targeted VS Battle Intro (actual opponent,
synchronized countdown), immediate BattleVictory after official settlement,
phase/stage/Sudden Death state, rankings/placements and the shared Conan music
timeline with reconnect/cinematic recovery. Projector receives read-only data
only; six-step ceremony controls and audio stay local. Existing Web Lock
coordination is same-origin, browser-local only and does not provide this.

### Unified page ownership

Settings owns Competition Control, Teams Management and Submissions. Shared
Rules, Leaderboard, Bracket and Arena own their administrative operations.
Projector remains independent and read-only. Legacy standalone Admin routes
and the Admin Shell/Dashboard were removed in Phase 06.5; this does not claim
backend authorization.

## Phase 08 — Testing and Deployment

Validate security boundaries, interoperability, performance, accessibility,
device/audio behavior, operations and deployment before production use. The
frontend checkpoint has unit, lint, build and isolated Chrome regressions;
manual verification of the championship ceremony and real-device/backend
coverage remain pending. Backend acceptance adds concurrency/race tests for
submissions/scoring/finalization, Socket.IO reconnect and targeted-room tests,
external execution-adapter/hidden-data isolation tests, synchronized music recovery tests
and offline LAN load/backup/restore drills. Phase 02 unit tests and Prisma
validation/generation have run; live PostgreSQL migrations, Compose health
checks and database integration tests still need a Docker-capable host.

Phase ordering is the requested planning structure, not an authorization to
implement now. Existing approved UI milestones are listed in `PROGRESS.md`.
