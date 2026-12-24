# Development checkpoint

## Owner-authorized final handover release (2026-12-24)

The owner approved all 82 paths in `docs/FRONTEND_PUBLIC_ALLOWLIST.txt`, including
the 58 original screenshots and all manifests/instructions, for the final
`docs: finalize frontend handover and preservation baseline` commit and
`frontend-handover-v1` tag on master. Licensing concerns are informational warnings
only for this handover; rights have NOT been verified or asserted. This notice
supersedes the earlier publication gate, not application behavior.

Release review: all 82 file structures/content categories inspected, all 58
screenshots visually reviewed against their isolated fictional/public-fixture
provenance, PNG metadata checked, manifest/asset/image hashes checked, and
public text scanned for credential/private-key/token/email patterns and long
private-import statement/reference matches. No real credentials, private
problem payload, hidden-test/reference contents or private participant records
were identified in the proposed changes. Visible names and demonstration access
labels are existing fictional source fixtures, not real accounts. Security
checks reduce risk but are not an absolute guarantee of secret detection.

All 316 protected source/asset/test/tool files still match exact baseline bytes.
No frontend code, test, runtime asset, design, animation or audio changed.
Existing package/lockfiles and all 48 runtime public assets remain in Git.
Root audio originals already have their served copies; the extra untracked
Conan source copy is not a missing runtime dependency.

A separate PRIVATE local ZIP outside this repository contains the existing
10-challenge import, its checksum manifest and handling instructions. It includes
hidden tests/reference solutions and must never be published. It is not encrypted;
use a secure private transfer. Credentials, environment files, browser exports
and unfinished backend implementation are deliberately not included.

Only the explicit 82-file documentation/evidence allowlist is authorized for
this release. Preserve all remaining local work, including backend WIP, examples/
Compose/local root tests, private challenge JSON, extra source audio and the
pre-existing Vite line-ending change. Inspect the staged diff before commit,
verify the commit/tree and protected files, then non-force push branch and tag.
No backend deployment or application feature implementation is included.

Receiving developer (after the tag is published):

```sh
git clone https://github.com/abdouuux71/C-ODE.git
cd C-ODE
git switch -c integration/external-backend frontend-handover-v1
```

Read CLAUDE.md, FRONTEND_HANDOVER/INVENTORY and the preservation baseline before
editing. Install root/frontend dependencies with committed lockfiles; the
frontend mock does not require backend secrets. Keep private authoring material
outside the public checkout. Real-service integration/manual-device verification
remains pending and must not be confused with completeness of this frontend
source/asset/documentation handover.

## Final preservation contract and baseline (2026-12-24, docs/evidence only)

Root `CLAUDE.md` now contains mandatory instructions: approved frontend is
authoritative and backend adapts. Preserve presentation/components/controls/
animations/audio/roles and all approved competition behavior. Outside necessary
connectivity, the only functional exception is the external developer's existing
execution system. Inspect his actual format/methodology/starters/tests/judge/
languages/DTOs before narrow Arena adaptation; assume neither function calls
nor stdin/stdout. Prior function-signature/type/harness/six-language/default-
limit and named-stack prescriptions below are historical, not requirements.
Competition scoring/penalties/cooldowns/timers/availability/ordering/tournament/
Sudden Death are never part of that exception. Other unavoidable changes need
explicit owner approval beforehand.

Updated AGENTS, handover/inventory, specification/architecture/contracts/roadmap,
README/installation and affected feature READMEs. Added
`docs/FRONTEND_PRESERVATION_BASELINE.md` and documentation-only
`docs/baseline/capture.mjs`; generated real isolated screenshot/hash/runtime-asset
evidence below `docs/frontend-baseline/`. Exact proposed documentation paths are
in `docs/FRONTEND_PUBLIC_ALLOWLIST.txt`; no bulk staging, commit or push.
Require a separate integration branch and visual/functional equivalence evidence
plus owner approval before merge. The external backend was not supplied/inspected
here, so no architecture or execution compatibility is asserted.

Final-task checks actually run: 166 baseline root tests passed, seven separate
championship-audio tests passed, frontend lint passed, frontend production build
passed (~13.3 s; same 3006.59 kB Arena warning). The 16-browser-regression pass
reported in the preceding audit is retained as prior evidence, not falsely
claimed as rerun for this documentation-only task. Screenshot captures observe
real current pages/cinematic states, not visual-equivalence tests or listening.
Initial protected manifest covers 316 source/asset/test/tooling files; read-only
verification found zero byte changes and zero line-ending differences.

Initial capture run: 52 genuine viewport images, six non-captures recorded in
its manifest (five zero-size root visibility waits, one prematurely tested
new-challenge control). No image was fabricated. The capture harness was then
corrected to wait for root attachment and the actual existing control, with
supplementary captures in a separate directory, retaining original evidence.
Final coverage: **58 genuine screenshots** (52 initial, five supplemental
hero/deck/intro images, one separate blank editor), 1440x900 on Chrome
159.0.8154.112; six ceremony stages reached via actual keyboard progression.
The supplemental editor setup also failed before a separate fresh-context
capture succeeded; all failures remain in their original manifests.
See baseline documentation/manifest for final coverage, actual failures and
manual/unverified states. Browser output is muted, external requests blocked,
and fresh contexts use fictional/public synthetic data only; no private import,
live browser profile, application code or runtime asset was modified.

Public/private boundary unchanged: exclude unfinished backend/Compose/root
backend tests, environment/credential files, private challenge import with
hidden tests/reference solutions, local storage/profile exports and unnecessary
source audio copies. Runtime assets are already tracked, but music/image/source
asset licensing/public redistribution must still be verified. Manual full-motion/
audio/device/responsive/reduced-motion/real-backend checks remain incomplete.

Final evidence review: allowlist has **82 exact, unique existing paths** (18
instruction/docs/tool files plus 64 documentation evidence files). All 58 PNG
hashes match their manifests; every generated evidence file is allowlisted.
Relative Markdown links and `git diff --check` pass. A credential-URL example
in optional installation notes was replaced with a noncredential placeholder;
no high-signal secret values are intended in the public allowlist.
Git HEAD remains `b4f4b24`; staging is empty; existing Vite responds HTTP 200.

## Frontend handover audit (2026-12-24, documentation only)

Backend implementation and online hosting now belong to another developer
independently. Previous stack/topology choices are historical proposals, not
requirements for him. `docs/FRONTEND_HANDOVER.md` is the current main entry point;
`docs/FRONTEND_INVENTORY.md` maps all JSX files and supporting modules. Main
specification/architecture/contracts/roadmap, README/installation/AGENTS and stale
admin/teams/projector/protocol READMEs now point to the audited interpretation.
Older entries below remain historical, not current status assertions.

Audit examined App routes/DEV guards, component source, mock adapter graph,
competition/ranking/bracket/settlement rules, storage/auth/presentation/audio
paths, imports/types/languages, tests, assets, 21 Git commits and uncommitted
changes at `b4f4b24df5fdfc615d9fbd449fb1efad8126b196` on `master`.
GitHub public API reported repository `abdouuux71/C-ODE` is public. No files
were staged/committed/pushed, no frontend source/design was changed, no browser
profile/data was reset and the existing localhost:3014 server was preserved.

Verification actually rerun:

- Root `npm test`: **177 passed, 0 failed**, including 11 local uncommitted
  backend foundation tests (not present in the pushed baseline).
- Frontend-focused root tests, excluding `tests/backend-*.test.js`:
  **166 passed, 0 failed**.
- Separate `node --test frontend/src/components/champion-reveal/championAudio.test.js`:
  **7 passed, 0 failed**; root test glob does not include these.
- Frontend `npm run lint`: passed; frontend `npm run build`: passed
  (Vite 6.4.6, 3606 modules, ~14.5 seconds), existing large-chunk warning;
  sharedArena JS 3006.59 kB minified / 784.27 kB gzip.
- Root `npm run test:browser`: **16 passed, 0 failed**, ~290 seconds, isolated
  Chrome contexts against existing localhost:3014; deterministic judging only.
- All 48 frontend public files tracked, all 12 configured ceremony recordings
  present; local literal asset reference checks found no missing required file.
  Generic hero/leaderboard previews still have external image dependencies.
- History filename and high-signal token/private-key/credential-URL pattern scans
  found no known real secrets; only historical env path was `.env.example`.
  This is not a guarantee of exhaustive credential detection. Synthetic
  hidden-test/reference fixtures already exist publicly; they must never be used
  for official secret problems.

Important gaps/conflicts recorded, not changed in code: production operational
routes fail closed/DEV-gated; mock auth is disconnected from roster; only
Python/C/C++ Arena languages versus six approved runtimes; challenge limit
override fields absent; scalar-only imports versus older array fixtures;
fixed-16 bracket versus configurable formats requirement; VS countdown cannot
pause in current stage mock; music resumes same local position rather than
shared server position; legacy manual-result/projector APIs remain but are not
target contracts; practice is unrouted; tournament-only projector changes lack
direct subscription; match-adjustment location conflicts with single-owner
guidance. Full manual ceremony, narrow-screen podium, auditorium audio and
real-backend/hosting/security/device acceptance remain pending.

Public handover allowlist is documentation only (see handover section 12).
Exclude the untracked private 10-challenge import (contains hidden tests and
reference solutions), any `.env`/real credentials, browser storage exports,
unnecessary root audio source copy and all unfinished backend/Compose/root
backend test changes. Existing runtime audio/assets are already tracked;
authorization for public redistribution still needs owner verification.
Frontend is ready to start backend integration, not competition-ready.

## Backend Phase 02 — Infrastructure and database foundation (2026-12-24, partial verification)

Proceeded after updating the approved decisions in `docs/BACKEND_CONTRACTS.md`
section 16, `docs/PROJECT_SPEC.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`,
`README.md` and `docs/installation.md`: initial executable languages (Python 3,
C, C++, Java, JavaScript, TypeScript); configurable durations/scoring; global
Phase One decay versus match-scoped knockout decay/scores; Sudden Death with no
points, penalties or decay; pause behavior; participant-only music
interruption/resume at shared position; one active session per account with
reconnect and no IP/MAC binding; default execution limits; fresh PostgreSQL
database with preserved browser-local data; persistent unseen presentations.

Implemented infrastructure only (no authentication, judging, scoring,
tournament services or frontend integration):

- Dependencies pinned in `backend/package.json`/lockfile:
  `@prisma/client@7.10.1`, `@prisma/adapter-pg@7.10.1`, `prisma@7.10.1`,
  `pino@10.4.0`, `pino-http@11.0.0`, `zod@4.6.7`; retained `express@5.3.0`,
  `helmet@9.0.0`, `cors@2.8.6`, `dotenv@18.0.10`.
- `backend/src/config/env.js` and `config/index.js`: Zod validation for
  `NODE_ENV`, `PORT`, `API_PREFIX`, `LOG_LEVEL`, required PostgreSQL
  `DATABASE_URL` and `DB_READINESS_TIMEOUT_MS`.
- `backend/prisma/schema.prisma`, `backend/prisma7.config.js`,
  `backend/prisma/migrations/20261224000000_init/migration.sql` and
  migration lock: Prisma 7 `prisma-client` generator, PostgreSQL datasource and
  only the `schema_metadata` infrastructure probe table. No domain schema yet.
- `backend/src/lib/prisma.js` and `services/database.js`: Prisma client via
  `PrismaPg` with timeout-guarded `SELECT 1` readiness check.
- `backend/src/lib/logger.js`, updated `app.js`: Pino structured logs,
  `pino-http` request logs, `x-request-id` response header, redaction of auth
  headers and DB URL; `GET /api/health` preserved as `{status:"ok",timestamp}`;
  added `GET /api/health/ready` (`200` database up, `503` down/not configured);
  structured `NOT_FOUND`/error envelope with `requestId`.
- `backend/src/server.js`: starts API, logs listening state, closes HTTP server
  and disconnects Prisma on SIGINT/SIGTERM with timeout fallback.
- `backend/Dockerfile` (build, `migrate`, runtime stages; Node 24.22.3;
  non-root runtime) and root `compose.yaml` (PostgreSQL `17.6-alpine`,
  one-shot `migrate` service running `prisma migrate deploy`, API gated on DB
  health and migration completion, ports bound to `127.0.0.1`). Root
  `.env.example`, `backend/.env.example`, `.dockerignore` and updated
  `.gitignore` added.
- `backend/scripts/migrate-test-db.js`: refuses missing `TEST_DATABASE_URL` or
  database names not ending in `_test`, then applies migrations with
  `DATABASE_URL` pointed at the test database.
- Tests added: `tests/backend-env.test.js`, `tests/backend-readiness.test.js`,
  `tests/backend-prisma.test.js` and guarded
  `backend/tests/db.integration.test.js` (skipped without `TEST_DATABASE_URL`).

Verification on this host (Windows, Node `v24.22.0`, npm `11.19.1`):

- `npm test` (root): **177 tests passed, 0 failed** (includes 11 new backend
  foundation tests alongside existing frontend unit tests).
- `npm run lint`: backend and frontend ESLint passed (exit 0).
- `cd backend && npm run db:validate`: schema valid (exit 0).
- `cd backend && npx prisma generate`: generated Prisma Client `7.10.1` into
  `backend/src/generated/prisma` (exit 0).
- `prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script`
  matches the committed initial `migration.sql`.
- `cd backend && npm test`: integration suite skipped explicitly because
  `TEST_DATABASE_URL` is unset; 0 integration tests executed.
- `npm run db:test:migrate` without env and with a non-`_test` database URL
  both refused with exit 1 as intended.
- Live smoke of `backend/src/server.js` on port 5000: `GET /api/health` returned
  `200 {"status":"ok","timestamp":...}`; `GET /api/health/ready` returned `503`
  `not_ready` with `DATABASE_UNAVAILABLE` because no PostgreSQL is running;
  unknown route returned structured `404 NOT_FOUND`. No `localhost:3014`
  process was stopped or changed.
- `npm audit`: 6 vulnerabilities reported (2 moderate, 4 high) in backend
  dependency tree; not remediated in this phase.

Blockers and remaining decisions:

- Docker is not installed, WSL is absent and no local PostgreSQL server/listener
  on port 5432 exists. Therefore Docker image builds, Compose startup, live
  `prisma migrate deploy`/`migrate dev`, and `tests/db.integration.test.js`
  have **not** been executed on a real database; run `docs/installation.md`
  commands on a Docker/PostgreSQL-capable host.
- Prisma engine install scripts were flagged by npm's install-script policy on
  this host; Prisma CLI reported schema engine available and generate/validate
  succeeded. Docker build runs `npm ci` then explicit `npx prisma generate`
  after installing dependencies; verify on Docker host.
- Still require confirmation/verification (see `BACKEND_CONTRACTS.md` section
  16): exact Judge0/isolate/runtime versions for the six initial languages and
  runtime compatibility with the default limits; compile-once batch versus
  per-test isolation; workstation identity provisioning without IP/MAC binding;
  final Conan asset authorization/version/loop metadata/drift threshold; and
  production LAN TLS/hostname, backup/restore and secret provisioning.
- No commit was created; existing untracked user files (`frontend/vite.config.js`
  line-ending change, `docs/test-stage-1-knockout-challenges.json`,
  `public/audio/conan-theme.mp3.mp3`) were left untouched.

## Backend Phase 01 — Architecture and contracts (2026-12-24, docs-only)

Completed the documentation-only architecture/contracts phase on checkpoint
`b4f4b24`. No backend code, Prisma schema, dependency, container, service,
frontend behavior or browser storage was changed; no infrastructure was
started.

- Added `docs/BACKEND_CONTRACTS.md` with the approved Node.js, Express 5,
  PostgreSQL, Prisma, Socket.IO, self-hosted Judge0 CE, Docker Compose and
  Nginx offline LAN topology; role/session boundaries; authoritative state
  ownership and Prisma entity outline; server-time and timer rules; submission
  acceptance/settlement/scoring ordering; automatic knockout finalization and
  direct Sudden Death; targeted VS Battle Intro and immediate BattleVictory;
  synchronized Conan music timeline/reconnect/cinematic recovery; read-only
  projector/local ceremony controls; Judge0 function-harness and hidden-test
  protection contract; REST and Socket.IO catalogs; transaction boundaries;
  frontend reuse map; implementation milestones; and a separate unresolved
  decisions list (section 16).
- Updated `docs/PROJECT_SPEC.md` to resolve conflicting manual result wording:
  knockout results finalize automatically with no manual confirmation control
  or API; tied matches go directly to Sudden Death; added explicit targeted
  VS Battle Intro, immediate BattleVictory, shared participant music timeline,
  read-only projector, function-harness/Judge0 privacy, and offline LAN stack
  requirements while preserving approved competition rules.
- Updated `docs/ARCHITECTURE.md` with the target backend architecture and
  integration boundary (current backend remains only `GET /api/health`; no
  manual result controls or mock projector methods become backend contracts).
- Updated `docs/ROADMAP.md` so backend phases reference the Phase 01 contract
  and clearly remain unimplemented pending authorization and resolution of the
  listed decisions.

Unresolved decisions are reported separately in `BACKEND_CONTRACTS.md` section
16 and referenced from `PROJECT_SPEC.md`: executable language versions/harness
coverage, final durations, exact scoring amounts, knockout scoring semantics,
regular-stage pause policy, shared-music cinematic pause scope/asset approval,
workstation binding, Judge0 limits/isolation, data initialization/migration,
and presentation retention. No new competition rules were introduced.

Verification for this documentation phase: document consistency and diff
checks only; no executable code changed, so frontend unit/lint/build/browser
suites were not rerun. Next work is confirmation of unresolved decisions, then
authorized backend implementation starting with the infrastructure skeleton and
identity/content milestones; no migration of browser-local mock data is
assumed.

## Stable frontend checkpoint (2026-12-24, before backend development)

This checkpoint covers the browser-local frontend only. No backend, database,
real judge or cross-device synchronization is implemented or claimed.

- Isolated the unfinished independent tournament simulator UI. Its source and
  dedicated CSS rule are preserved as non-executable text under
  `archive/unfinished-tournament-simulator/`; its lazy import, the
  `/dev/tournament-simulator` route and the Competition Control link were
  removed. Completed shared adapter work (match scoring, automatic closure,
  ordered settlement, stage finalization, Sudden Death and participant result
  playback) remains active and tested. No browser storage or live competition
  records were reset; the old simulator storage namespace was left untouched.
- Made participant-music mute policy updates idempotent in
  `frontend/src/features/music/participantMusic.js`: repeated `setMuted` calls
  with an unchanged policy no longer trigger redundant `audio.play()` calls or
  media events. Unlock, mute/pause, volume and stop-on-logout behavior and the
  single-element playback position are preserved and covered by
  `tests/participant-music.test.js`.
- Added root `npm run test:browser` and exact project devDependency
  `playwright-core@1.66.1`. All 16 isolated Chrome regressions under
  `tests/browser/` pass against a freshly started Vite server on
  `localhost:3014`. Tests use isolated browser contexts, never the user's live
  profile, and check preparation, Phase One expiry/rankings, knockout duration
  and expiry, automatic results, ordered settlement, Sudden Death, participant
  cinematics/audio, rules music continuity and bracket result delivery. Stale
  browser assertions/fixtures were updated for automatic result finalization,
  direct Sudden Death wording and completed historical playback markers.
- Operational note: restart the Vite server after frontend source edits before
  running `test:browser`. A long-running HMR session appends `?t=` module URLs;
  dynamic imports in tests then load a second adapter instance instead of the
  rendered app's instance. See `tests/browser/README.md`.

Verification on this checkpoint: `npm test` passed all 166 tests;
`npm run lint` passed; `npm run build:frontend` passed with the existing
large-chunk warning; `npm run test:browser` passed all 16 tests (about 287 s);
`http://localhost:3014` remains running for manual verification.

Limitations and pending work:

- Judging remains a deterministic frontend simulation. Contestant programs are
  not executed and real hidden tests are not evaluated. A secure backend judge
  is still required.
- Competition, challenge, rules, teams and tournament state is browser-local
  (`localStorage`, same-origin `storage` events and Web Locks coordination).
  There is no backend authority, authentication, secure role enforcement,
  database, or cross-device/projector synchronization. Client-side checks and
  locks are not security boundaries.
- Manual championship ceremony verification in the user's browser remains
  pending; no end-to-end ceremony completion is claimed here.
- The existing favicon 404 was observed in browser console output. An unused
  untracked `public/audio/conan-theme.mp3.mp3` duplicate and an unreferenced
  `docs/test-stage-1-knockout-challenges.json` import sample were left
  untouched and are excluded from this checkpoint.

## Immediate Sudden Death participant result delivery

Kept the existing BattleVictory card-destruction animation, effects, sound and
winner/loser mapping unchanged. The participant pipeline now prioritizes a
committed current-stage Sudden Death result over older unseen match results.
Hidden tabs cannot claim playback or keep its exclusive participant lock while
animation frames are suspended; interrupted PLAYING events remain recoverable by
a visible tab. Conan is paused through the existing active-result lifecycle before
BattleVictory mounts and resumes through the same controller after completion.
Completed claims remain persisted to prevent replay on refresh/navigation.
No scoring, commitment, timer, bracket-routing or soundtrack assets were changed.

Added unit coverage for immediate commit delivery before timeout, both participants
only, persistent completion, current-result priority and lower-bracket elimination.
The isolated Chrome regression in `tests/browser/sudden-death-result-live.mjs`
passes: original loser-card fragments, explicit away-side winner, TRANSFERRED,
no unrelated/hidden-tab playback, completed refresh/navigation suppression and
observed Conan pause/resume position. It uses a fresh test context and does not
touch the user's profile. The browser-test dependency was installed only in the
approved temporary directory, not the project. User Chrome verification is pending.
Validation: 166 unit tests, the isolated Chrome regression, lint and frontend
build passed (existing chunk-size warning). localhost:3014 returned HTTP 200.

## Direct Sudden Death integration

Added the dedicated ADMIN Arena category/editor/import, Competition Control
duration (default 5 minutes), contextual start/pause/resume, Bracket tie notice,
and live scoreboard label. The existing tournament schedule persists attempts,
deadlines, original scores and separate tie-winner evidence; the existing bracket
builder routes that winner without altering score arrays. The shared submission
lock settles by acceptance sequence per match, commits once, and recovers after
failed writes/reload. No rewards, penalties or decay apply to Sudden Death.
Timeout keeps unsolved ties unresolved and requires a different challenge.
Next-stage starts remain blocked by unresolved ties and accepted pending work.

Tests cover reversed judgment completion, independent simultaneous matches,
nonzero tied scores, zero score effects, timeout/retry, participant restrictions,
pause/reload, failed persistence recovery, JSON import and challenge projections.
No real judge is added: verdicts remain explicitly simulated and client-side
filtering/locks are not authentication or cross-device authority. Live manual
verification in the user's Chrome is pending. No existing records were reset.
Verification: 164 tests passed, lint passed, frontend build passed with the
existing chunk-size warning. Connected-browser checks confirmed the new ADMIN
Arena category and unsaved creation form, the Competition Control 5-minute
default, and the existing TM-0001 waiting view after refresh. No runtime errors
were observed; favicon 404 remains. The connected profile is in preparation, so
no live Sudden Death match was started or claimed browser-verified.

## Arena footer scoreboard relocation

Moved the existing read-only scoreboard markup into a compact 340×56px footer
slot, outside the coding workspace flow. Navbar remains centered and music stays
right-aligned; narrower screens reserve stacked footer rows to avoid overlaps.
Paused knockout matches retain the scoreboard using their frozen pause time.
The footer is also visible while the paused Arena displays its waiting view.
Scoring, match identity and persisted competition data are unchanged. Manual
Chrome verification remains pending.

## Development tournament simulator lifecycle audit

The development-only tournament simulator now stores synthetic bracket, score,
and competition-context data under separate simulator-only localStorage keys.
Simulated contestant submissions use the competition adapter's acceptance and
ordered settlement methods, then verify persisted submission and transaction
records. Stage close calls the existing competition closure barrier and checks
the schedule's persisted COMPLETED result outcomes. Simulator paths no longer
inject winners or fabricate score transactions.

This remains incomplete and is not end-to-end verified. The official lifecycle
has no configured Extra Time duration, tie-breaker availability/authorization
state, or Sudden Death stop-on-first-Accepted operation. The simulator therefore
fails closed for a draw instead of bypassing result commitment. Point-decay
scenarios also require the existing published challenge scoring configuration
and are explicitly blocked rather than supplied fabricated amounts. Full 16-team
browser verification, tie-breaker/presentation coverage, and tournament ceremony
are outstanding. Automated checks currently pass: 153 tests, lint, and frontend
build; these do not establish tournament completion.

## TEAM Arena blank-screen hardening

Follow-up: the user confirmed disabling the scoreboard restores their Chrome
Arena. The exact integration defect is a call to nonexistent
`competitionAdapter.activeMatchScores`; the adapter exposes `matchScores`.
Restored the existing scoreboard design using that read-only projection,
validated active match/identity/score inputs, isolated initialization failures,
and added a scoreboard-only React error boundary. No scoring or storage
mutations were introduced. 156 tests, lint and frontend build passed (existing
chunk-size warning). Manual verification in the user's Chrome remains pending.
The earlier generic fallback investigation did not reproduce the user's error.

TEAM Arena rendering now tolerates incomplete persisted bracket, session, wave,
record, and competition snapshots. Missing match data produces the existing
waiting/empty state instead of throwing during shared arena projection.

## Knockout match-scoped challenge decay

Phase One decay keys include the persisted competition instance and challenge
ID. Knockout decay keys additionally include the exact match ID, isolating
simultaneous matches. Submission scoring preserves the first accepted timestamp
per key; later accepted submissions use that match's timer. Accepted knockout
scoring requires a match ID. Regression tests cover three simultaneous match
scopes and persisted reload.

## Judge limitation and reward hydration

The Arena execution path still uses `simulation.js`: it does not execute
contestant programs or evaluate hidden tests. Its Accepted output is not a
correctness guarantee; a secure backend judge is required. No real-judge fix
is claimed.

Shared Arena solved status now hydrates from persisted accepted submissions,
not solely the local editor cache. Solved submissions disable Submit and keep
the original earned amount. Scoring also checks accepted submissions and award
transactions when the legacy awarded index is missing. A regression covers
twenty persisted reloads with a missing index. The isolated browser ordered
settlement test now refreshes the TEAM editor twenty times and verifies Submit
stays disabled and scores do not change. Cross-device authority still requires
a backend. Full knockout and hidden-test execution verification is outstanding.

Updated 2026-12-24. Check `git status` and `git log` before continuing.

## Recoverable participant result playback

Automatic match commitment already records `confirmedAt`, which the existing
TEAM presentation component consumes. Result claims now use local storage and
a participant-scoped Web Lock, and committed events do not expire after ten
seconds. The existing isolated browser regression verifies winner and transfer
on different pages, a late second-match participant, and competing tabs for
that participant. A participant-scoped Web Lock is held while playback runs;
the persisted state is PLAYING until the animation completes, then COMPLETED.
An interrupted PLAYING event resumes from the beginning after reload. Existing
`1` claim markers remain completed for compatibility. Old per-tab
sessionStorage markers cannot be completely migrated across tabs.
`tests/browser/cinematic-reliability-live.mjs` verifies terminal elimination,
two ADMIN retries after an injected failed commitment, participant playback
states and actual audio pause/resume position in an isolated profile.
Development Strict Mode constructed two audio objects sequentially; the test
 observed one playing at a time. Cross-device coordination requires a backend.

## Direct publication on JSON import

The existing ADMIN JSON importer now defaults to draft import and offers an
Import & Publish mode. Published imports validate the complete batch, reject
invalid or conflicting records atomically, preserve assignments and challenge
data, and update the shared reduced published projection without exposing
reference solutions or hidden tests.

Existing draft imports can now be promoted with the contextual
`Publish Imported Batch` action. The action validates every draft and commits
the full batch atomically without unlocking waves or starting stages.

Added a development-only, explicitly confirmed `Rebuild 90 Test Challenges`
operation in the ADMIN Case Directory. It validates the generated registry
before resetting competition progress, preserves teams/rules/waves/settings,
and replaces the challenge registry with 20 Phase One and 70 knockout
published records. It is not executed automatically.

## Automatic knockout result commitment

The shared closure barrier now computes match scores under the score lock and
commits unequal results and tie outcomes to the tournament record in one
write. Completed stages with ties remain unable to start the next stage.
Existing bracket routing and result presentations read committed results.
Legacy sessions without the new lifecycle retain manual result handling.
`tests/browser/automatic-results-live.mjs` verifies manual closure, automatic
expiry, a persisted result and tie, and ADMIN/TEAM match inspection in an
isolated profile. Terminal elimination, multiple ADMIN tabs and interrupted
commit still require full browser regression coverage; the latter is covered
at the schedule adapter level. Browser-local locks do not provide backend
transactional authority.

## Stage closure coordination

Shared manual stage closure and deadline expiry now acquire the same Web Lock
as submission acceptance and settlement. New stages persist RUNNING; closure
persists CLOSING then SETTLING and only reaches READY_TO_FINALIZE after pending
judging is absent and the read-only score planner succeeds. Startup polling
resumes an interrupted closure, and score adjustments are closed after stage
end. Existing legacy sessions are not automatically migrated.
`tests/stage-closure-coordination.test.js` covers a shared-lock closure with
pending settlement. The existing isolated ADMIN/TEAM browser expiry regression
also passed, but does not exhaustively test concurrent end/submit races.

## Ordered submission settlement and recovery

TEAM Submit holds the shared score Web Lock across acceptance, synchronous
mock judging and settlement. The first write freezes the request and judge
inputs. The second saves submissions, score changes and pending removals
together before returning the verdict. Recovery on startup, storage changes,
page restore and visibility refresh uses the same lock and frozen inputs.
Settlement follows acceptance sequence within each phase/challenge across
matches because the first-solve decay clock is shared. A later ready verdict
waits behind an earlier request; unrelated challenges can proceed. Incomplete
legacy requests are marked requires-reconciliation and block their own queue.
No automatic match finalization was added. Browser coordination requires
shared origin/storage and Web Locks; it cannot provide server transactions.
`tests/browser/ordered-settlement-live.mjs` exercises concurrent TEAM Submit,
reversed adapter delivery, an interrupted score write, reload and ADMIN reads.

## Knockout match-scoped scoring integration

`knockoutMatchScores.js` projects match-scoped transactions through the shared
competition adapter. ADMIN can record audited match-only adjustments from the
shared bracket inspector; TEAM and ADMIN use the same score projection. New
submission transactions retain their match reference. Legacy transactions
without the required match reference fail closed rather than being reassigned.
Automatic finalization, extra time, hidden tie-breaker access and presentation
events remain unimplemented; existing manual result handling is unchanged.
Browser storage and locks are only a local simulation. A backend must provide
authoritative clocks, atomic acceptance and judging settlement, finalization
locks, durable bracket progression, secure hidden tests and authorized
presentation delivery.

## Shared knockout round duration

Competition Control owns a persisted shared knockout round duration. All new
shared knockout sessions use that duration; previously recorded session timing
is unchanged. Identical configured legacy values are used automatically;
differing legacy values require an explicit choice before the next stage.
An unresolved legacy conflict may be resolved after a stage has started
without changing its deadline. Once chosen for an active tournament the value
is locked, and competition reset preserves it. The shared Bracket displays
the value read-only and no longer offers per-stage duration editing.
Browser-local timing remains a development simulation.

## ADMIN Arena phase navigation refinement

The ADMIN Case Directory now uses styled phase and wave/stage selectors,
displays all seven stages even when empty, and preselects the chosen
assignment when creating a challenge. Phase Two hides wave controls. TEAM
directory grouping remains unchanged.

## Enabled roster completeness for official rankings

Ranking completeness now uses the shared Teams Management roster, not the
presence of score records. An enabled team with zero points, zero submissions,
no login session or no accepted submission remains eligible and is included
with zero-valued criteria. If an older confirmed snapshot contains only 15 of
16 enabled teams, it remains untouched but Competition Control and Bracket
offer the existing explicit Reconfirm Phase One rankings path. Reconfirmation
adds the missing enabled team and applies the approved tie-break/draw rules;
generation still rejects incomplete or unconfirmed rankings. The regression
`tests/missing-team-ranking.test.js` covers a persisted 15-record/16-roster
case and verifies all 16 seeds. The user’s browser storage was not reset.

## Official Phase One tie-breaking and bracket seeding

One shared ranking projection now orders eligible teams by points, distinct
Phase One solves, official incorrect submissions, and earlier last accepted
Phase One submission. Complete ties share a provisional rank until ADMIN
confirms; confirmation performs a recorded, persisted equal-chance draw only
within fully tied groups. TEAM/ADMIN standings, PROJECTOR ranking, leader
reveal and Bracket seeds use the frozen confirmed order. Bracket generation
no longer rejects equal scores after official confirmation and does not need
knockout challenge assignments. Legacy confirmed rankings remain untouched
until explicit re-confirmation in Competition Control before bracket generation;
already generated brackets cannot be silently reseeded. The approved Tie
Breaker text is available through the existing Rules publishing workflow,
without overwriting a custom published Rules section.
`tests/browser/official-ranking-live.mjs` verifies all-zero ties through
confirmation, shared views, bracket generation and refresh in an isolated
browser context. The real user's browser storage was not changed.

## Knockout stage automatic expiration

The shared stage schedule already supplied one countdown, match start and
deadline to all assigned matches, along with Pause/Resume and manual End Stage.
The local development mock now marks an expired stage ended under a cross-tab
lock without changing its original deadline, match scores or results.
Run/Submit requests close at the shared deadline (and after early End Stage);
accepted pre-deadline submissions settle once after expiry and block Bracket
result confirmation until resolved. The existing Bracket confirmation remains
the sole source of winner/transfer/elimination presentations, and the next
stage still requires all prior results. `tests/browser/knockout-expiry-live.mjs`
exercises Start Stage, VS, pause/resume, refresh, expiration, pending settlement,
result presentation, next-stage gate, manual end and reset. Browser-local time,
storage and locks are simulation only; a backend must own authoritative timing,
durable judging recovery and transactional cross-device settlement.

## Direct Preparation → Phase One lifecycle

ADMIN Competition Control now starts Phase One directly from Preparation with
the existing Start Phase One confirmation. The redundant Open Waiting Room and
Play Opening actions and their state transitions were removed. TEAM Waiting
Room already derives PRE_COMPETITION from Preparation and Arena already keeps
official challenges locked; navigation and the session-scoped logo intro stay
independent. Start continues to unlock the first wave containing a published
Phase One case and starts the configured shared clock. Duration lock, pause,
resume, early end, expiration and reset are unchanged. Browser regression
`tests/browser/preparation-live.mjs` covers the existing login preview,
pre-competition waiting/navigation and locked Arena, direct start, synchronized
timer and reset. First-wave assignment remains covered by unit tests. The
preview login is not production authentication.

## Phase One automatic expiration

The existing duration editor and shared countdown already locked settings
after start and preserved remaining time on pause/resume. The shared local
mock now detects the deadline in each browser tab under a cross-tab lock and
uses the same End Phase One transition as the confirmed ADMIN early-end action.
Run/Submit and wave unlocks close at the deadline; Arena returns to its
existing transition Waiting Room. Accepted pending submissions persist in the
local mock, finish once after expiry while judging remains active, and block
rankings confirmation until settled. Browser close/reload during the simulated
judging delay can strand a pending record; recovery requires the future backend
judging queue. Rankings and knockout are not advanced automatically. Browser
regression `tests/browser/phase-one-expiry-live.mjs` checks pause, refresh,
resume, ADMIN/TEAM expiry, manual confirmation and reset. The future backend
must provide authoritative time, judging recovery and transactional
cross-client enforcement; browser storage/locks are development simulation.

## PROJECTOR Phase One Leader reveal

The existing Phase One Leader projector page now waits for confirmed Phase One
standings and resolves rank one against the shared team roster. It passes the
official name, emblem, rank, points and solved count to the approved reveal,
with its independent sound controls enabled. The isolated demo query cannot
present demo standings as official. A competition reset removes the reveal,
including after refresh. The existing ADMIN End Phase One and Confirm Phase
One rankings actions remain the only controls; TEAM pages are unaffected.
Browser regression `tests/browser/phase-leader-live.mjs` exercises the
confirmation, waiting state, official projector page, unaffected TEAM page,
reset and demo isolation.

## Shared TEAM match-result cinematic

Confirmed bracket results now open the existing BattleVictory cinematic on both
participating TEAM clients, on any TEAM page. The shared `confirmedAt` clock
and match outcome determine the 10-second presentation, actual dossiers and
scores. Upper-bracket defeats with a `dropTo` slot show TRANSFERRED TO LOSERS
BRACKET, while terminal unplaced defeats show ELIMINATED; placements are not
misidentified as eliminations. Conan pauses and resumes at its prior position,
and per-team/match session acknowledgement prevents replay after navigation
or refresh. Existing Arena/Waiting Room wrappers retain the participant
opening but no longer duplicate the shared VS or result scenes. Browser
regression `tests/browser/result-live.mjs` confirms W1 and L1 via the existing
ADMIN Bracket action against two TEAM pages and an unrelated client.

## Shared TEAM VS Battle Intro

The existing VS Battle Intro now lives above the TEAM page outlet, so the
shared tournament stage's assigned opponents see it regardless of their
current page. The existing Start Stage action persists the 10-second intro
clock; the original BattleIntro handles its animation, sound and countdown.
The shared matchStart timestamp opens official Arena access and starts the
stage timer without a client-side timer mutation. The soundtrack pauses during
the intro and resumes at its prior position. Session-scoped per-team/match
acknowledgement prevents replay on refresh; results and other cinematics
remain on their existing paths. Browser regression `tests/browser/vs-live.mjs`
exercised ADMIN Start Stage 4, two opponents (Home and Rules), unrelated
My Team, countdown, Arena access, music pause/resume and refresh. Run it with
Vite on 3014, Chrome and playwright-core available via NODE_PATH.

## TEAM participant music integration

The supplied ID3/MP3 file was found at `public/audio/conan-theme.mp3.mp3`
(3,743,555 bytes). Vite runs from `frontend`, so that repository-level folder
was not served; the exact file bytes are now available as
`frontend/public/audio/conan-theme.mp3`. Browser request verification confirms
HTTP 200 `audio/mpeg`, not the SPA fallback. TEAM routes share the participant
music control/controller and reuse the admin global/team mute policies;
participant mute and volume preferences persist. Browser verified the track
request, controls and route persistence. PROJECTOR and ceremony audio remain
separate. The mock global ADMIN policy defaults to muted, so playback requires
ADMIN to enable participant music and a permitted participant gesture.

## TEAM soundtrack navigation persistence

Moved the single participant controller/control outside page-specific route
renders and made it stable across the in-app Home, Arena, Waiting Room,
Brackets, Leaderboard, Rules and My Team outlets. Route changes no longer run
audio cleanup, reset playback position, or recreate/reload the element.
Participant preferences remain stored; global/team mute and cinematic-audio
signals continue to apply to the same element. TEAM navigation preserves its
team query parameter. PROJECTOR routes continue to bypass participant audio.

## Rules route soundtrack continuity

Rules previously nested the player under `RulesOriginGate`, causing React to
unmount it and call `stop()` on entry and exit. The player now occupies the
same sibling position as on Leaderboard. The gate still wraps Rules and its
navigation. `tests/browser/rules-music.mjs` verifies the original audio clock
advances for over ten seconds on Rules and through returns from Ranking and
My Team. Run separately with Chrome, playwright-core and Vite on port 3014.

## Home paper carousel Back control

Restored the historical Back to deck control styling and placement on the
embedded Home carousel. It pauses rotation, smoothly folds the cards back to
the original stack, and allows reopening without leaving Home or affecting
document scrolling.

## Home carousel visual restoration

Compared the embedded Home deck against the original carousel implementation
in Git history. Restored its distinct blue radial background, matching field
colors and portrait paper dimensions/arrangement rather than inheriting the
fixed Hero canvas. Preserved the in-place opening/rotation and page scrolling;
the non-embedded carousel remains unchanged.

## TEAM Start Investigation route

The existing Home hero button now uses the SPA navigation path to open the
unified `/arena` route while preserving the current browser/team context.
It performs no competition transition, timer start, wave unlock, or scoring
mutation; Arena continues to derive preparation, active, paused, eligibility
and elimination behavior from the shared competition state.

## Home paper animation and scroll lock correction

The embedded Home paper interaction now keeps the existing bundle in its
section and activates the existing individual-card Mobius animation in place,
instead of mounting the prior full-screen gallery view. The modal-like view
and its page-blocking path are bypassed for Home, so document scrolling remains
available while the papers open and rotate. Repeated clicks cannot remount or
restart the transition.

## TEAM logo intro lifecycle

The existing logo intro is now marked in `sessionStorage` when it completes,
so route navigation and refreshes in the same authenticated browser session do
not replay it. The existing Team Login reset path clears that marker, allowing
a fresh intro after logout and a subsequent mock login. The intro remains
separate from competition cinematic presentation state.

## Home paper interaction refinement

Kept the existing Home Page paper/deck animation and assets, prevented repeated
clicks from restarting an active opening transition, and removed the
interaction's Back button so the deck remains in place. Browser verification
confirmed the TEAM Home page stays on the same route, opens one carousel view,
and has no Back control.

## Final Coding Arena corrections

Moved the TEAM development mock notice below the arena controls so it no
longer overlaps language/font-size controls. Phase One now automatically
unlocks only the first wave when it contains a published Phase One challenge;
later waves remain manual. Existing wrong-submission scoring already deducts
the configured penalty through the shared competition adapter and remains
unchanged. Added coverage for penalty synchronization data and first-wave
initialization behavior. 115 tests, lint and the frontend build pass.

## Reset Competition

ADMIN Competition Control now provides a confirmed Reset Competition action.
It resets shared competition progress, scores, submissions, adjustments,
challenge progress, wave unlocks, bracket/session results, timers,
presentations and contestant mock drafts while preserving teams, challenge
definitions/private data, wave definitions, timing/scoring/rules configuration,
music preferences and audit history. The reset is persisted through the
existing shared adapters and is development-only mock behavior.

## ADMIN Challenge Management — deletion safeguards

ADMIN challenge records and waves can now be deleted from their existing edit
dialogs with confirmation. Official submissions/results block challenge
deletion, and non-empty waves explain that challenges must be removed or
reassigned first. Published-preview-only legacy challenges can be removed
without fabricating unavailable reference solutions or hidden tests. No
original JSON import file containing the Missing Evidence or Secret Code full
records exists in the repository, so those private records were not
reconstructed.

## Correction 02 — Competition initialization and timing

The development competition mock preserves fresh Preparation state and
existing persisted active state. Phase One now has a persisted, editable
hours/minutes duration in Settings → Competition Control; it is locked after
Phase One starts. Start, pause/resume and manual end continue to use the
shared persisted clock. Tournament stage duration remains owned exclusively
by Bracket → Edit Stage. Inactive countdowns no longer render placeholder
dashes. Browser verification confirmed the duration controls, reload
persistence, and shared ADMIN/TEAM data path; 112 tests, lint and the
frontend build pass. This remains development-only mock timing.

## ADMIN Challenge Editor — development mock persistence

Full ADMIN challenge records now persist in the browser's shared localStorage
mock key, including reference solutions and hidden tests. The separate
published preview remains allowlisted and excludes both fields; drafts remain
absent from TEAM-facing challenge data. Existing full records in this tab's
legacy sessionStorage are copied to shared storage only when missing, without
deleting legacy data. Published-preview-only records with no full record cannot
recover lost reference solutions or hidden tests; ADMIN is told explicitly
rather than opening a fabricated record. The browser profile inspected before
the fix had no pre-existing challenge records; one test draft was created,
edited, published, and reopened in another tab and after reload with private
fields intact.

**Security limitation:** This is a development-only browser mock, not an
authorization boundary. Any same-origin browser tab, including a simulated
TEAM tab, can read localStorage directly; it must not be used with real secret
tests or solutions. A backend with authenticated, server-side private storage
and a real judge is required before production use.

## ADMIN Arena — Case Directory restoration

ADMIN Arena now renders the checkpoint-styled Case Directory in normal page
flow, with the existing challenge and wave controls. The TEAM popover keeps
its original layout. Full-page captures on `localhost:3014` verified the
empty directory and five desktop columns with temporary in-memory card
fixtures. All 109 tests, lint and the frontend build passed.

## Waiting Room cleanup and simulation setup

Waiting Room no longer renders its redundant Available Resources navigation;
Rules, My Team and Rankings remain available from the shared Navbar. The
development roster now contains exactly 16 fictional teams in the existing
shared team adapter, with two members and a unique workstation per team.
Development-only simulation metadata exposes isolated mock URLs/credentials
and short manual-testing stage guidance without persisting credentials.
Official competition state still initializes in Preparation with zero scores,
no submissions, timers or bracket; no phase, wave, bracket or result is
advanced automatically. The mock remains browser-local and is not production
authentication or backend synchronization.

## Phase 06.5 — Final Admin Integration and Legacy Cleanup

Admin Settings now contains exactly three sections: Competition Control, Teams
Management and Submissions. The standalone Activity Logs interface was removed;
the underlying audit records remain attached to competition, scoring, team and
other sensitive operations. Manual score adjustments and Adjustment History
remain owned by the shared Leaderboard.

The obsolete standalone Admin website was removed from routing and the
unreferenced Admin Shell, Dashboard, navigation model, dashboard projections,
Competition Modules, Scoring Center and Projector Control components/styles
were deleted. Required ownership remains in the shared pages: Competition
Control in Settings; Teams and Submissions in Settings; challenges and waves in
Arena; tournament configuration and result confirmation in Bracket; score
adjustments/history in Leaderboard; and rules editing/publication in Rules.
Projector pages and participant interfaces were not changed.

Browser verification on `localhost:3014` confirmed ADMIN Settings exposes only
the three requested sections, TEAM Settings fails closed, ADMIN and TEAM use
the same `/arena` site, shared Arena standby behavior remains available,
Bracket, Leaderboard Adjustment History, Rules editing and all three projector
pages remain reachable, and `/preview/admin` now returns Page not found.
Production `/settings?role=admin` continues to show Administrative settings
unavailable. No temporary state was created. Browser console output contained
only the pre-existing missing `/favicon.ico` request.

All **109 tests**, lint and the frontend build passed. Vite still reports the
existing large-chunk warning. This remains a browser-local development preview:
role checks, audit persistence, timers, scoring and synchronization are not
backend enforcement. No commit was made; awaiting approval before the next
phase.

## Phase 06.4 — Submissions Management finalization

Admin Settings now monitors read-only official mock submissions directly from
the shared Coding Arena. It shows total, accepted and unsuccessful counts,
identity search, verdict/phase/stage/language filters, and newest-first
pagination. The drawer shows highlighted submitted source, competition
context, score impact and its linked transaction when present, public test
statuses and aggregate hidden test counts. Metrics are labeled as simulated and
shown only when recorded. Legacy records can lack source or result details.
Source persists in development submission records and stays out of scoring
transactions and activity logs. Practice and legacy sample fixtures remain
separate; manual score adjustments remain in Leaderboard.

Browser verification on `localhost:3014` used one temporary published case and
nine submissions through TEAM Arena (eight accepted, one wrong answer).
Verified counters, search, filters, empty results, two pages, cross-tab updates,
source highlighting and refresh persistence, the award and penalty records,
and that a Practice submission left official storage unchanged. TEAM Settings
access was denied and the production preview on port 4175 failed closed.
Knockout match display was covered by a unit test; the browser fixture exercised
Phase One. Temporary data and tabs were removed.

All 111 tests, lint and the frontend build passed. Vite still reports the
existing large-chunk warning. This remains a browser-local development preview:
judging is simulated, role checks do not provide real authorization, and
same-origin storage does not provide source confidentiality or cross-device
synchronization. Awaiting approval before Phase 06.5.

## Phase 06.2 — Competition Control finalization (approved)

Historical checkpoint (superseded by direct Preparation → Phase One above):
Competition Control previously offered Open Waiting Room and Play Opening
before Start Phase One, End Phase One, Start Stage, End Stage and Finish
Competition. Actions followed the then-current mock phase; the
shared timer, active stage and Pause/Resume sit together. The pre-competition
opening reuses the approved cinematic for enabled teams and can return to the
Waiting Room before Phase One without clearing waves or records. Phase One
countdowns and tournament stage countdowns/matches pause and resume through the
same shared timers.

Stage starts derive participants from the confirmed bracket and active stage
configuration. Only assigned teams receive their match intro/result
presentations and official Arena cases; unrelated teams keep their independent
Waiting Room states. Waiting Room and Arena continue to switch automatically
from shared state. Finish Competition requires all match results and placements
to be confirmed; an incomplete final stage points back to Bracket.

Settings also exposes the persisted global participant-music mute policy,
Practice Mode switch and announcements from the existing shared source.
Practice is an isolated local workspace at `/practice`; disabling it revokes
the route. Individual team music controls remain in Teams Management. No
projector, challenge-assignment, scoring, wave-unlock or tournament-duration
control was added to Settings.

Browser-verified on `localhost:3014` with isolated temporary fixtures:
ADMIN-only access and TEAM denial, Waiting Room opening, cinematic opening,
return without record loss, ten-second opening gate, Start Phase One pause and
resume (including refresh), shared announcement, automatic Arena/Waiting Room
switching, targeted knockout intro/result, stage pause/resume and end, and a
completed competition only after confirmed results and placements. Practice
enabled and then became unavailable when disabled; participant-music policy
labels followed the global toggle. Production `/settings?role=admin` failed
closed with no Settings icon. Temporary storage was cleared back to default
Preparation state.

All **101 tests**, frontend lint and production build passed; Vite reports its
existing large-chunk warning. Remaining limits: mock state, permissions and
timers are not backend enforcement or cross-device synchronization. The global
participant-music control is a persisted policy with no contestant background
track configured, so it does not produce audible playback; projector audio is
unchanged and independent. Legacy preview routes remain available. No commit
was made; approved before Phase 06.3.

## Phase 06.3 — Teams Management finalization

Teams Management now completes the existing unified Settings surface. Team
creation, identity edits (name, emblem, exactly two members and workstation),
one-time fictional password reset, simulated session disconnection, account
enable/disable and guarded deletion reuse the shared mock teams adapter and
persist roster changes in browser localStorage. No password, hash or real
session is stored. Workstation reassignment remains only in Edit team
information; the separate reassign path was removed.

Official points, ranks and record protection are derived from the shared
competition and tournament sources without being copied into team storage.
Manual score adjustments remain in Leaderboard; Teams displays those points
read-only. Teams with competition records cannot be deleted, while unused mock
teams can be removed from the shared registry. Team and competition changes
propagate across open shared pages/tabs, audit entries omit passwords and
emblems, and the global participant-music policy overrides per-team music.

Fixed clipping/overlap and excess table space in the registry, including
row-menu placement above the fixed bottom navbar. Admin dialogs and toasts now
render through a document body portal so the bottom navbar cannot cover modal
actions in narrow/short viewports.

Browser-verified on `localhost:3014`: clean initial state; create, duplicate
name/workstation rejection, edit members/name/workstation/emblem, simulated
music, password reset one-time card (cleared and absent from storage),
connected team disconnect, account disable/enable, protected deletion and safe
unused-team deletion; refresh persistence and cross-tab updates to `/team`,
`/leaderboard` and `/waiting-room`; read-only official points on Teams with a
Leaderboard-admin adjustment; global music mute overriding an unmuted team;
TEAM denial at `/settings?role=team`; and audit entries without secrets.
Production `/settings?role=admin` failed closed on `localhost:4175` with no
Settings nav entry. Temporary storage was cleared back to the clean
seven-team default.

All 105 tests, frontend lint and production build passed; Vite reports its
existing large-chunk warning. Remaining limits: localStorage/shared adapters,
simulated sessions/accounts, role checks, cross-tab Web Locks and audit logs
are development mocks, not authentication, authorization, credential security,
session enforcement, authoritative scoring or cross-device synchronization.
Official records and retention still require a backend. The global
participant-music control persists policy only; no participant track is
configured, and projector audio remains independent. Legacy preview routes
remain. No commit was made; awaiting approval before Phase 06.4.

## Phase 06.1 — unified Admin Settings (approved)

Phase 05 is approved. The existing Navbar exposes `/settings` only in explicit
ADMIN development mode. Settings uses the existing Competition Control, Teams
Management, Submissions and Activity Logs components without the legacy sidebar.
Challenge, tournament, ranking and Rules controls stay on their shared pages.
The old preview routes and independent projector remain available. Shared mock
submission metadata and competition audit events now survive browser refresh;
submission source is excluded from shared persistence.

Browser-verified on `localhost:3014`: ADMIN Navbar entry, the TEAM-hidden icon
and denied direct route, all four sections, opening the Waiting Room, a mock
team creation visible in a separate dossier and the legacy registry, a
shared zero-point submission and its read-only dialog, and audit history after
refresh. Production Settings failed closed and temporary data was removed.
All 99 tests, lint and build passed, with a Vite chunk-size warning.
Approved before Phase 06.2.

## Phase 05.2 — shared Waiting Room and team participation

Final requirement: `/arena` now switches between Waiting Room and the official
workspace according to the selected team's eligibility and case availability.
There is no manual Waiting Room link. On `localhost:3014`, browser verification
confirmed standby before a case unlocked, automatic editor entry after unlock,
automatic Waiting Room on pause (including after refresh), and editor recovery
on resume. The URL remained `/arena` and the Navbar stayed available throughout.
Temporary records were removed. All 98 tests, lint, and build passed.

Phase 05.1 is approved. `/waiting-room` reuses the approved design and reads the
shared competition, team, tournament, and announcement data. My Team and Arena
share the team match assignment rules. Waiting Room and Arena display assigned
match presentations without navigating away; the Navbar stays available. The
shared stage persists the approved ten-second mock intro interval before opening
match access. Refresh uses the saved timestamps, and opening either route after
the intro ends does not replay it. Pause closes official Arena access; resume
continues the same match. Only confirmed results trigger the targeted result
presentation, and a loss with an onward bracket path is not called elimination.
The projector and standalone design previews remain independent.

Browser verification on `localhost:3014` used temporary 16-seed fixtures.
Competition Control started a shared stage and broadcast a persisted message.
Shadow and Phantom received their L9 intro; the finalist and previously
eliminated team did not. Observed the approved countdown during L13. Verified
refresh during and after intro, pause/access removal, resume/access restoration,
free Navbar navigation and the confirmed 3–1 result presentation. The finalist
and eliminated team had no unrelated official case workspace. `?practice=1`
enables the isolated mock Practice route; its Submit left the official standings
unchanged. Production Waiting Room failed closed. Temporary browser data was
removed.

All 98 tests, lint, and build passed; Vite reported a chunk-size warning.
Backend and WebSocket integration remain outside this phase. Awaiting approval
before Phase 06.

## Phase 05.1 — shared My Team

Phase 04 is approved. The `/team` Navbar route renders the approved read-only
dossier from the shared mock roster, standings, published challenges, and
tournament adapter. Explicit development mock identities use the `team` query
parameter, which follows Navbar links. The page shows current rank, points and
submission totals, known opponents and schedules, confirmed history, and
team-specific participation independently of the global phase. Unknown
opponents, unconfirmed outcomes, and unavailable per-case attempt counts are
not filled with example data. Production fails closed. Waiting Room is unchanged.

Browser-verified on `localhost:3014` from the Navbar with Cipher Works and
Shadow: identity and workstation, free navigation with the selected team,
cross-tab score and ranking updates and refresh persistence. A temporary shared
16-seed tournament fixture verified Waiting, In Match, Awaiting Next Stage,
Awaiting Final, Eliminated, and Finished, including opponent, score orientation,
and final placement after refresh. The fixture and score adjustment were cleaned
up. The production route showed the unavailable state. All 94 tests, frontend
lint and the production build passed; Vite reported a chunk-size warning.
Awaiting approval before Phase 05.2.

## Phase 04.3 — Coding Arena integration

Final end-to-end recheck on the existing `localhost:3014` server used two
temporary published cases, the TEAM Navbar, and a separate shared Leaderboard
tab. Verified the published Case File and Python/C/C++ starters, locked-case
restrictions, Previous/Skip/Case Directory navigation, and distinct drafts by
team, case and language after refresh. Simulated Run showed untested, failed and
passed results without a score change. The open Leaderboard updated from 6,840
to 6,833 after a failed Submit, then to 7,013 on first acceptance; repeat
acceptance awarded zero, and 7,013 survived refresh. Test data was removed.
All 91 tests, lint, and build passed. Real execution and backend integration
remain outside this phase. Awaiting approval before Phase 05.

Competition state follow-up: the shared Arena no longer reads the isolated
editor preview countdown. Competition Control starts the existing two-hour mock
duration on the Phase One transition; its deadline and paused remaining time
persist in the shared competition adapter. ADMIN Wave unlock stays disabled
outside active Phase One. Existing saved competitions without a deadline stay
untimed on reload. The duration is a development fixture, pending confirmation
of official timing.

Browser-verified on `localhost:3014` with Competition Control and separate ADMIN
and TEAM Arena tabs: no countdown and no Wave unlock before Phase One, matching
shared clocks after start, eligible TEAM access after unlock, disabled unlock
during pause, the same paused time after refresh, access restored after resume,
and the clock stopped at End Phase One. Temporary records were removed. All 91
tests, frontend lint, and the production build passed.

Phase 04.2 is approved. The shared Arena uses the published statement, examples,
constraints, starter, and public test arguments in the existing editor and
results layout. The declared function stays protected while imports, helpers and
solution code can be edited in the same buffer. Code drafts remain separate by
team, case, and language. A code or language change clears the previous Run
result. Run is simulated and does not change the score. Submit uses the existing
mock scoring adapter, rechecks eligibility before recording a result, and applies
the published penalty or first-acceptance reward. The published penalty is a
mock scoring rule; hidden tests and reference solutions remain private. Older
shared publications that predate the penalty field use zero until republished
with their saved configuration.

Browser verification started from the actual Navbar and used two temporary
published ADMIN challenges in separate waves. TEAM saw the second case disabled
and could not skip to it until unlock. Verified Case Directory, Previous/Skip,
Python/C/C++ starter switching, protected declaration, an editable Python import
and C helper, independent draft restoration after refresh, and isolation from a
second mock team. Public test results showed untested, failed and passed states
with named inputs and both outputs. A failed simulated Submit deducted 7 points,
an accepted Submit awarded 180, and repeat acceptance awarded zero. The case
reward did not fall on the penalty. The final refresh check retained a Run result.
Production remained fail-closed, and temporary browser challenges, waves, drafts
and transactions were removed.

All 89 tests, frontend lint, and the production build passed. Vite reported a
chunk-size warning. Awaiting approval before Phase 05.

## Phase 04.2 — Challenge Editor finalization

Phase 04.1 was functionally approved. The existing editor saves Phase One
assignments by Wave ID and Knockout assignments by Tournament Stage. Version 1
JSON resolves legacy Wave references such as `"1"` against the existing Wave
names, never their order. Unknown and ambiguous references are rejected with an
import validation message. Legacy records with unresolved references remain
editable in the Admin Unassigned group and do not create participant waves.
Wave renames preserve assignments by ID. Generated C and C++ Arena starters
protect both the include and the function declaration.

Browser verification covered manual creation, draft save and reopen, editing
and publication, Python/C/C++ starter previews, examples, invalid public and
hidden test types, missing reference solutions, and saving scoring settings
including a penalty. Also verified numeric import, unknown and ambiguous import
rejection, explicit ID import, Stage 1 publication, cross-tab Wave rename and
unlock, and persistence after refresh. Team received published data without
hidden tests, reference solutions, or penalties. Knockout eligibility and
per-challenge penalties were verified with simulated verdicts in regression
tests; no code execution was added. Production remained fail-closed, and
temporary browser records were removed.

All 88 tests, frontend lint, and the production build passed. Vite reported a
chunk-size warning.

## Phase 04.1 — shared Arena Case Directory

Manual-test follow-up: the shared adapters now refresh after tab restoration and
visibility changes as well as on storage events. Removing the persisted
competition context also clears cached waves. An unassigned Knockout draft
previously saved successfully but had no directory group; it now remains
reopenable by Admin. The challenge editor marks invalid fields and opens the
relevant tab, and an empty directory says “No waves yet.”

Verified on separate Admin and Team Arena tabs using an isolated development
origin: created a wave, created a challenge in the editor, saved and reopened
its draft, saved a tournament stage assignment, reassigned it to the wave and
published it. Team saw the wave and a disabled published case before unlock,
then the playable case after unlock. Both waves retained their state across
refresh and the first stayed available when the second unlocked. Verified no
private payload in Team, checked the production unavailable screen, and removed
the temporary records. All 84 tests, lint and the production build passed.

Development `/arena` uses the approved Arena editor, results and Case Directory.
The Admin preview links to `/arena?role=admin`; the bottom Navbar links to the
Team view. Admin can create, import and edit challenges and create, edit and
unlock waves. The existing adapters share competition phase, waves and an
allowlisted published challenge projection with same-origin tabs. Hidden tests,
reference solutions and drafts stay in the originating Admin session; another
Admin tab can see published cards but cannot edit their private records. Mock
progress and code drafts are scoped to the selected mock team.

Browser checks covered both navigation paths, Admin controls, JSON import as a
draft, publication through the challenge editor, wave creation and cross-tab
rename and unlock, Team visibility and refresh, and production fail-closed
behavior. The Team tab had no Admin controls or private session records. The
published payload excluded hidden tests and reference solutions. All 82 tests,
frontend lint and the production build passed; Vite reported a chunk-size warning.

Browser-local state and simulated participation are development-only. A backend
is required for authorization, authoritative eligibility, judging and durable
cross-device synchronization.

## Phase 03 — shared Tournament Bracket preview

Stage editing now changes duration only; phase-specific wave or tournament-stage
assignment belongs to the challenge editor, and the bracket displays published
assignments read-only. Existing stage challenge IDs are retained as a legacy
fallback until a challenge is explicitly reassigned. Browser verification
confirmed assignment in the same tab and duration across refresh. Challenge
records and assignments were in-memory at this checkpoint; see Phase 04.1 for
the subsequent development-only published projection.

Development `/brackets` renders the approved board from the existing shared
tournament schedule, with Admin-only generation, stage configuration and
result confirmation. Seven teams cannot seed an official 16-team bracket.
`?role=admin&demo=1` uses separately stored fictional tournament fixtures;
Competition Control remains the only owner of stage lifecycle actions.
Tournament mock state persists in browser storage and synchronizes between
same-origin tabs. Confirmed Phase One rankings are persisted with competition
scores. Tied mock standings are not used to invent an official tie-break.
A backend is required for authoritative challenges, authorization, atomic
cross-device tournament state and durable audit. Visual approval is pending.

## Phase 02 — unified Leaderboard development preview

`/leaderboard` uses the approved participant presentation with the existing
competition and team adapters; the seven-team roster is not padded. Mock Admin
(`?role=admin`) can make audited manual adjustments, while Team sees the same
standings without controls. Teams and score transactions persist in browser
storage and synchronize between same-origin tabs. Shared adapter adjustments and
simulated verdicts use the same Web Lock and refresh before writing; stale
adjustment previews are rejected. Browsers without Web Locks cannot write scores.
The isolated scoring sandbox remains independent. Browser storage and Web Locks
cannot coordinate devices or uncooperative writers and are not authorization or
durable audit. A backend must enforce authorization and atomic score, transaction
and audit writes with concurrency control and cross-device synchronization.
The separate 16-team design fixture
and projector presentation remain independent. Production standings fail closed.
Browser checks covered score add/deduct, reason validation, negative scores,
ranking, history, refresh, same-origin Team updates and creation of a team.
Visual approval for this phase remains pending.

## Phase 01 — unified Rules preview

Development `/rules` now renders the approved `ProtocolPage` for both TEAM
and the explicit mock ADMIN role (`?role=admin`). Admin navigation and the
legacy Admin Rules URL lead to this shared page. The existing browser-local
rules store keeps drafts separate until mock publication; participant rendering
uses only the published document. The approved directory and page design remain
in place, with editing controls added for the mock Admin and the existing
participant navigation available. This role switch is not authentication or
authorization, and production continues to fail closed until a backend supplies
an authorized published document. The shared Rules appearance is visually
approved. Browser verification covered editing, cancellation, draft persistence
across refresh, publication, and the published-only TEAM view. The reported
Edit failure did not reproduce in the development preview; local storage errors
now surface instead of silently accepting nonpersistent changes, and saves and
publication refresh stored drafts before writing. The user confirmed the Rules
publication fix and approved Phase 01.

Rules navigation investigation reproduced an origin mismatch: `localhost` and
`127.0.0.1` use separate browser storage, although both Navbar paths render
`PublicRules` and `ProtocolPage`. Fresh development Rules visits on `127.0.0.1`
now redirect to `localhost`; existing loopback Rules data stays untouched and
the page warns that both roles must use the same host and port. Browser checks
used actual Admin and participant navigation and verified draft isolation,
publication, cross-tab updates, refresh, and navigating away and back. The
original test regulation was restored. This does not synchronize existing
conflicting origin data, different ports, devices, or browsers. The user has
confirmed the fix in manual testing.

## Phase 00 — approved architecture specification

The approved target is one platform with ADMIN, TEAM and PROJECTOR roles;
ADMIN and TEAM share approved pages and data where practical, with a single
logical owner for each administrative operation. PROJECTOR keeps its three
independently operated presentation pages. The authoritative ownership and
participation requirements are in `PROJECT_SPEC.md`.

Global competition, stage, match and team participation state must be separate.
All matches within a stage start together, but only assigned teams receive the
stage's participation effects and the relevant VS, countdown, challenge access
and outcome events. Authorized informational navigation remains available
while official Run/Submit depend on eligibility and context; practice is
separate. These are approved requirements, **not implemented behavior**.

Current work remains a mix of in-memory Admin/Projector mocks, isolated
participant fixtures, browser-local Arena and Rules state, and a backend with
only a health endpoint. Per-team targeted delivery, authoritative permissions,
secure judging and cross-device synchronization are missing. Existing code,
routes, components and tests remain unchanged by this documentation milestone.
Exact shared URLs, concrete migration details and the proposed page-by-page
refactoring sequence remain subject to approval. Unresolved rules and settings
are listed in `PROJECT_SPEC.md`; none are settled by this architecture update.

The older Phase 03 entries below record historical checkpoints, not the current
target. In particular, the superseded Broadcast Studio route and its remote
control framing are not part of the approved architecture; remnants of its
source and mock APIs still exist. Prior claims that presentation completion
gates stage starts describe that older studio flow, not the current
`startTournamentStage` implementation. Refer to the latest entries and actual
source before relying on historical status.

## Dashboard data alignment

The existing Admin Dashboard panels now project session-only competition,
roster, challenge and tournament data instead of the independently selected
fixture snapshot. Quick Actions navigate to management views; the standalone
Settings sidebar entry was an unimplemented placeholder and has been removed.
Activity Logs remains available. The dashboard displays an unavailable value
for unconfigured progress and timers; tournament timing remains mock only.
Browser checks covered the dashboard, a shortcut and Activity Logs. These
adapters are not backend synchronization or authoritative competition state.

## Rules Management preview

`/preview/admin/rules` provides seven written-rule sections with compact editing,
local drafts, explicit mock publication and a link to the approved public rules
preview. `/preview/rules` and development `/rules` read the same published mock
document; drafts do not appear until published. Browser-local storage allows
reload and same-origin tab updates, but is not authentication, authorization,
an official publication service or cross-device synchronization. Production
`/rules` fails closed pending an authorized backend. Browser checks covered
draft isolation, publication and participant preview; 64 tests, lint and the
frontend build passed. Visual approval remains pending.

## Projector ceremony closing

The local championship ceremony now includes the existing approved CASE CLOSED
scene after the final podium, with six manually navigated stages. The existing
audio controller keeps champion music through the podium and fades it on
closing without a closing announcement. Browser verification used isolated demo
placements and covered the complete sequence, both closing logos, the held
closing screen and the return to podium. Browser autoplay restrictions and
the previously noted unfinished studio cleanup still apply.

## Projector demo authentication fix

Development-only `?demo=1` now survives the mock login redirect and returns
the operator to the requested Projector page. The return path is restricted
to the three Projector pages. Navigation preserves demo mode; the fictional
leader and completed bracket remain separate from competition adapters.
Browser checks exercised the championship login redirect, both demo reveals,
navigation between them, and both normal waiting states. Mock authentication,
session-only data, audio autoplay restrictions, and the previously noted
unfinished studio cleanup remain limitations.

## Phase 03 — historical administration sandbox checkpoints

Tournament Control now has an uncommitted, session-only seven-stage scheduler
at `/preview/admin/tournament`. It reuses the approved 16-team bracket, previews
seeds without manual ID entry, and configures stage durations and challenges
in per-stage dialogs. The original public bracket board is shared with the
administrator view, including tracing, connections and clickable match
inspection. Competition Control operates the mock stage timer; the superseded
studio previously held presentation and audio state. The current stage-start
method no longer requires simulated VS/countdown completion; the local
Projector ceremony requires confirmed placements outside isolated demo mode.
These controls do not synchronize devices,
play or control real cinematics, persist results or provide an authoritative
clock. An isolated demo supplies 16 ranked sample teams and sample challenges;
shared seeding is unavailable until confirmed Phase One rankings for 16
eligible teams are provided. Other tournament sizes remain unresolved.

Submissions Monitoring has an isolated 24-record development demo with sample
verdicts, source and execution data; a separate view retains access to shared
mock submissions. Demo data never enters the shared scoring adapter. Browser
checks covered both populated previews, stage start and match confirmation,
submission search, filtering, pagination, details and data isolation.

Leaderboard Management has an uncommitted administrator-only redesign at
`/preview/admin/leaderboard`, pending visual approval. Compact podium cards and
the ranking table read shared mock team scores; manual adjustments use the
existing transaction method and appear in a history drawer. Ties retain input
order for display only; official tie-break policy remains unresolved. Browser
checks covered search, positive and negative adjustments, validation, ranking,
history, shared Teams scores and mobile layout. All data remains session-only.

Competition Control now has an uncommitted mock command-center redesign at
`/preview/admin/competition`, pending visual approval. Connected teams,
published challenges in unlocked waves, and mock submissions use the shared
adapters. Countdown and progress remain unconfigured because authoritative
timing and pause policies are unresolved. The mock state machine tracks the
simulated opening acknowledgements in central state; it does not play or
observe a real cinematic. The obsolete presentation mock remains in the
adapter, while the Projector ceremony operates locally. The existing end-competition transition
remains in the adapter but is not exposed by the requested knockout
command-center view; the finished view therefore cannot currently be reached
through that UI. Announcements and all controls remain local-only.

Historically, Projector Control had an uncommitted broadcast-studio redesign at
`/preview/admin/projector`. That route and sidebar entry are now retired, though
studio source and mock APIs remain. The superseded design combined ten scene
buttons with separate 16:9 Preview and simulated On Air monitors, a simulated
connection badge, `Show on Projector`, Black Screen/Restore, context-specific
matchup/result selectors and projector-only audio controls. Approved Waiting
Room, Opening, Live Leaderboard, Phase One Leader Reveal, Bracket, VS Battle
Intro, Victory/Elimination and championship ceremony components are reused
inside the monitors. Preview remains silent and does not change On Air state.
The merged ceremony uses centralized stage order
(third → second → champion → podium → closing), confirms all three placements,
requires the current stage to finish before advancing, and drives one on-air
`ChampionReveal` with existing local audio, fades, announcer and speech
ducking. VS and countdown completion gate official stage starts in Competition
Control; replays never reset an official timer. The separate Championship
Control sidebar entry is removed. Connectivity and remote control remain
explicitly simulated; no backend, real projector connection or cross-device
synchronization exists. Browser checks covered the ten scenes, preview/on-air
isolation, Black Screen/Restore, the full seven-stage flow through Case Closed,
and desktop/mobile layout. `npm test` (58 passing), lint and the frontend
build passed; visual approval is pending.

Teams Management has an uncommitted, visually approved compact preview at
`/preview/admin/teams`. It retains the in-memory team adapter, validation,
credential issuance and session actions, adds an editable workstation and a
mock per-team music preference, and reads team points from the same session
scoring adapter as Leaderboard Management. Existing fixture scores initialize
that adapter. Music, connection, credentials and session controls do not affect
real devices or enforce authentication; one-active-session enforcement remains
future backend work. Refresh still resets mock records. A browser flow covered
creation, duplicate-computer validation, edit, mock music, reset, disconnect,
enable/disable/delete and shared score adjustment.
Final corrections remove the duplicate workstation action and place the row
menu outside the scrolling table to avoid clipping and extra table space.

Challenges Management simplification is in progress at
`/preview/admin/challenges`, uncommitted and pending visual approval. It now
groups records in collapsible waves, keeps unknown or empty wave assignments
in Unassigned without changing their stored names, and provides wave creation,
rename, reordering, confirmed unlock and safe empty-wave deletion. Individual
scoring remains in the challenge editor with intervals displayed in minutes;
the underlying stored unit remains seconds. JSON import accepts unassigned
drafts, while publication still requires a wave.
The Wave cards now show assigned-record counts independent of search, compact
actions and styled challenge rows. A temporary toast replaces the large status
banner. The latest check passed 48 tests, lint, build and a browser smoke test
covering cards, collapse, filtered counts and the five scoring fields; visual
approval is still pending.

The separate Challenge Waves and Scoring Settings navigation entries have been
removed. The Challenge Editor contains all five per-challenge scoring fields;
the prior scoring preview remains reachable by its direct development URL and
its underlying session data has not been deleted. Global/profile management
is not part of the simplified editor. Existing mock waves and challenge records
are session-only, and unlock is permitted during mock Phase One.

Scoring Settings now has an uncommitted Scoring Control Center at
`/preview/admin/scoring`, pending visual approval. The overview, reusable
profiles, searchable challenge scoring matrix, bulk profile/default/override
updates, individual drawer, penalty summary and isolated simulator are mock
interfaces. Challenge scoring updates use the Challenges Management adapter;
editing scoring in the Challenge Editor marks an individual override.
Precedence is explicit: individual override, assigned profile, global
defaults. Existing scoring records without source metadata are treated as
individual overrides. Global defaults are unconfigured until entered.

Current redesign limitations: all penalized verdicts share the existing single
wrong-submission penalty; per-verdict penalty settings are not implemented.
Editing a profile assigned to challenges is blocked until they are reassigned;
it does not propagate profile edits automatically. Global and profile
application preserves each challenge's existing penalty field. Profile/default
and Challenge Editor changes are session-memory mock operations; they are not
connected to the Arena or a server. The simulator uses a separate local mock
and never modifies competition scores. There is no persistence or concurrency
control, and browser-side protection is not a security boundary.
Redesign verification: 47 Node tests, lint and frontend build passed. A browser
smoke test imported a challenge, created and assigned a profile, ran the
isolated simulator and verified the Challenge Editor saw the updated points.
Bulk override and restore controls are implemented but have not received full
browser interaction coverage; the build still reports the Arena chunk warning.

Phase 02 was checkpointed at `e475223`. Phase 03 is **not complete** and
remains uncommitted. Development-only Admin previews now include
`/preview/admin/competition`, `/scoring`, `/waves`, `/submissions`,
`/leaderboard`, and `/activity` (all under `/preview/admin`).

A shared in-memory mock supports guarded Phase One state transitions, local
announcements, configurable default scoring and a reward preview, wave
creation and manual unlock, mock submission filtering, reasoned score
adjustments, and local audit events. The mock verdict adapter reuses the Arena
reward calculation and tests first acceptance, independent decay, repeated
penalties, negative totals, duplicate awards, practice and infrastructure
errors. No real judging queue, clocks, authentication or synchronization
exists. Refresh resets the in-memory sandbox. The current Dashboard and several
Admin previews use shared module-level adapters, while the Arena and Team
previews remain separate. Existing Team and Challenge actions do not yet
produce these competition audit events.

At that historical checkpoint the following were still missing: match controls and tournament progression, configurable timing
and pause policies, practice and waiting-room controls, full wave editing,
assignment and scheduling, challenge-specific scoring overrides, real
submission integration, comprehensive audit filtering, Rules Management,
General Settings, and cross-module consistency. Some later mock previews now
exist, as described above; none are production-ready.

Verification: 45 Node tests, lint and the frontend build passed. Browser smoke
covered the new competition route, transitions, wave unlock, scoring preview,
negative score adjustment, submissions view and audit; existing Admin (32
checks), Teams (30), Challenges and Arena smoke checks passed. The known large
Arena chunk warning remains. Full requested Phase 03 verification is pending.

## Phase 02 — approved Arena preview checkpoint

Phase 01 was verified and checkpointed at `2006554`. The user approved the
Phase 02 visual design. The Arena mock reward calculation starts decay at a
locally recorded first acceptance, shows full points before
that event, freezes earned points, adds directory difficulty labels and
removes individual simulated hidden-test results. Legacy unlock-decay state is
preserved under its original browser-storage key; the revised mock uses a new
key. Run now exposes only public tests, and a browser-local submission gate
blocks concurrent submissions and applies a three-second mock cooldown across
case navigation. This is not server enforcement or a synchronized global timer.

Targeted corrections add generated Python/C/C++ function scaffolds, a unified
editor with its first signature line protected, editable bodies and helpers,
named-argument examples and color-coded public-case tabs. Unified editor drafts
use a new key; previous body/helper and full-program drafts remain intact.
These Arena
fixtures use a separate array-capable scaffold; Phase 01's registry currently
supports scalar types only. The projection/backend integration is not complete.
The first-line-only signature rule places editable C++ includes after the
signature; a future execution harness must supply type declarations before
compilation. The current UI does not compile code.

Still required: full Phase 01 language and challenge integration, reset
confirmation, complete mock verdicts, negative team scoring and penalties,
server-enforced signatures and full end-to-end integration verification. The
approved preview is not a complete production implementation.

Verification so far: 37 Node tests, lint and the frontend build passed. Browser
smoke confirmed the Arena route, initial full-points state, difficulty display,
submission pending/cooldown states and hidden-result presentation; fresh and
legacy-draft browser sessions checked the generated signature, editable body,
language switching and public tabs. A fresh browser check exercised signature
replacement, deletion and cutting; editable body/helpers; and all four case
color states. Final checks also covered independent case/language drafts, case
navigation, both keyboard resize controls and the submission gate across case
navigation. Eight existing preview-route checks also passed. The known large
Arena chunk warning remains. Check `git status` and `git log` for checkpoint status.

## Phase 01 — Challenge Management preview

Development-only `/preview/admin/challenges` adds a session-memory challenge
list and editor, JSON v1 import with conflict detection, validation and draft
publishing, plus a starter template registry for 20 target languages. Public
and hidden tests are administered together; contestant-shaped preview data is
projected separately. No code execution, backend storage or authentication is
implemented. Refresh loses mock records. Import takes `{version: 1, challenge}`
or `{version: 1, challenges: [...]}`; use the downloadable template for shape.

Only integer, string and boolean types are supported. Unordered comparison
is selectable but cannot be published until collection types are supported.
Templates are uncompiled scaffolds; custom overrides are not syntax-checked and
protected editor regions are not enforced. No language has a tested execution
harness. The browser-side projection is not a security boundary. The user has
approved the Phase 01 visual design.
Tests are edited as JSON arrays rather than individual form fields; duplicate
and delete actions operate on individual entries. Import correction is in the
JSON editor. Publication and scoring are simulated, not competition controls.

Verification: 31 Node tests, lint and frontend production build passed.
Browser checks covered manual creation, editing and publication; public and
hidden test duplication/deletion; scoring validation; preview; actual JSON
template download, multi-import and identifier conflicts. Invalid JSON import
was checked separately. Existing Teams (30 checks) and Admin (32 checks)
passed; the latter used the updated sidebar-count expectation. The build
retains the Arena chunk warning. Template tests check generation for all 20
languages and type rejection, not compilation or execution.

## Phase 00 — stabilization

- Updated the authoritative specification and supporting project documents;
  corrected the outdated root README and installation link.
- Teams mock validation now enforces exactly two required members, unique
  normalized team names and workstations, and required create-account fields.
  The mock remains in-memory and does not implement real authentication,
  credentials, persistence or session enforcement.
- Verified Admin and Teams mock interactions using temporary browser scripts:
  32 Admin, 30 Teams and 22 additional Teams checks passed. The latter script
  required an updated fixture to include the now-required account status.
- `npm test`, `npm run lint`, and the frontend production build passed after
  the validation changes. Browser route smoke checks passed for Admin,
  Waiting Room, Rules, My Team, Login, Arena, Bracket and Champion. The first
  Arena smoke check used an incorrect selector; a corrected run passed.
- Phase 00 is committed as `dc9ff5d`.

## Current Git and work in progress

The consolidated Phase 00 checkpoint includes Admin, Teams, Arena, homepage
and leaderboard preview work and their required frontend dependencies.
Supplied design kits and root-level source asset copies remain outside the
checkpoint; preserve them. Check the actual status for the latest state.

Recent committed UI milestones:

| Commit | Scope |
| --- | --- |
| `5f483ee` | Competition Protocol preview and hint removal |
| `f4a34ee` | Waiting Room preview |
| `00391d0` | My Team preview |
| `83a1c8f` | Team Login preview |
| `1525c06` | Championship ceremony and audio controls |

## Limitations and issues

- Most competition interfaces are previews, not integrated production
  workflows. The backend exposes health/readiness endpoints and the Phase 02
  database infrastructure; no authentication, competition API or judging
  implementation exists yet.
- Arena execution is simulated; the in-progress first-acceptance calculation is
  browser-local and not authoritative. Do not treat fixture values as official
  or send hidden tests to contestants.
- Admin Teams is not approved as a production interface; no backend session
  enforcement exists.
- The frontend build reports a large Arena chunk (~3 MB minified); investigate
  code splitting in a later optimization task. Prior visual
  review found possible narrow-screen podium label truncation; auditorium
  audio still requires listening.

## Next checkpoint

Do not start Phase 03 without a separate request. Preserve the existing
untracked kits and root asset copies; outstanding Arena integration work remains
documented above.
