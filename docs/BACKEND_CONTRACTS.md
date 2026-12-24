# Backend Phase 01 — architecture and contracts

## Final preservation and single execution exception (controlling)

Root `CLAUDE.md` and `FRONTEND_PRESERVATION_BASELINE.md` control integration.
The approved frontend is authoritative; backend adapts, preserving every approved
page/component/control/visual/animation/audio/role experience and competition
behavior. Outside necessary connectivity, no change is authorized without
explicit frontend-owner approval beforehand. Use a separate integration branch
and demonstrate visual/functional equivalence before merge.

The external developer's existing execution system is authoritative for
submission/solution format, starters/execution conventions, compilation, tests/
evaluation, judge/languages and execution DTOs. Inspect it first; assume neither
function calls nor stdin/stdout. Prior function signatures, scalar type/schema,
harness/comparator, language/default-limit proposals and execution-specific
payload fields below describe the old mock/proposal ONLY, not mandatory
integration constraints. Arena design/editor/controls/Run/Submit/Results remain
protected. Competition points/penalties/cooldowns/timers/access/order/bracket/
Sudden Death remain unchanged. No backend technology stack is prescribed.

## Current interpretation: independent backend and online hosting

Read [FRONTEND_HANDOVER.md](FRONTEND_HANDOVER.md) first. The receiving developer
chooses backend language/framework, database/ORM, transport, judge and hosting.
All Node/Express/PostgreSQL/Prisma/Socket.IO/Judge0/Compose/Nginx references,
SQL/locking recipes, room names, topology and paths below are earlier concrete
proposals, **not mandatory technology choices or implemented domain APIs**.
Preserve functional permissions, privacy, idempotency, authoritative time,
ordered settlement, exact bracket, durable presentation semantics and visual
behavior using equivalent implementation choices.

Section 10 is an operation/DTO catalog, section 11 a logical event catalog and
section 12 an atomicity checklist; map them to the receiving backend. Online
hosting supersedes the old offline-only deployment assumption; agree any
retained offline requirement separately. Secure isolated judging is mandatory,
the named provider is not.

Current status: Phase 01 was docs-only; local uncommitted Phase 02 implements
health/readiness/config/logging and an infrastructure-only database baseline.
It has no domain services and has not run on a live database here. It is not
part of the pushed frontend checkpoint. See PROGRESS for historical results.

Known contract corrections: durations remain configurable but current intro/
result UI uses fixed preview constants. Language/limit/editor adaptations follow
the inspected external system, not the prior six-runtime plan. Manual result
control APIs remain forbidden.
Presentation acknowledgments must not let `seen`/`dismissed` skip unfinished
result playback; only completed playback becomes terminal, interrupted playback
restarts. Team-specific/role-filtered streams need scoped revision handling or
snapshot resync; not every client receives every global event. Challenge test/
reference data in synthetic source fixtures is already public; official content
must stay private and must never be copied into such fixtures.

Historical Phase 01 status: **documentation-only architecture baseline**. No backend service,
database schema, dependency, container, or frontend behavior is implemented by
this phase. Its original concrete stack proposal is historical only; the
functional contract now follows the final preservation/exception decision above.

Normative sources:

1. `docs/PROJECT_SPEC.md` (requirements, as reconciled below).
2. Existing frontend tests and verified behavior at checkpoint `b4f4b24`,
   used as behavioral reference where they do not conflict with the latest
   approved requirements.
3. This contract for backend boundaries, API, events and transactions.

Preview fixtures, browser `localStorage`, Web Locks, simulated verdicts and
mock projector methods are not authority and must not be migrated into
production state implicitly.

## 1. Approved behavior baseline and conflict resolutions

These decisions resolve conflicting text in older documentation and preview
implementations:

- **Automatic knockout result finalization.** There is no manual match-result
  confirmation control, endpoint, score-entry dialog, or administrator action
  that chooses a winner or changes a final result. When a stage closes and all
  accepted submissions have settled, the backend computes official match scores
  from official match-scoped records and commits every non-tied result. Tied
  matches are marked `TIE_BREAKER_REQUIRED` and cannot advance a team.
- **Direct Sudden Death.** Tied knockout matches go directly to Sudden Death;
  there is no extra time. The first valid Accepted request by official
  acceptance order wins that match after earlier pending requests for the same
  match settle. Other tied matches continue independently. No points, decay or
  penalties apply. Unresolved matches require a new attempt with a different
  challenge; never choose a random winner.
- **Targeted VS Battle Intro at every knockout stage.** Every assigned match
  gets its own intro targeted only to its two teams, showing the actual
  opponent and the same server-synchronized countdown. Unrelated teams receive
  no intro, challenge access or stage clock side effects.
- **Immediate BattleVictory presentation.** The existing BattleVictory
  cinematic is queued for both participants in the same transaction that
  finalizes their match result, and is pushed immediately after commit. It does
  not wait for unrelated matches, ties or manual confirmation.
- **Synchronized Conan music.** All participant PCs follow one server playback
  timeline for the authorized track, including reconnect and recovery after a
  participant cinematic. Local mute/volume preferences remain local; global and
  per-team administrator mute policies are server state.
- **Read-only projector.** The projector account receives read-only official
  data. Its six ceremony stages, left/right arrow navigation, black/fade state
  and ceremony audio remain local to the projector computer. No remote
  projector-control API exists.
- **No redundant admin controls.** Operations retain one logical owner. In
  particular, the target API has no manual match-result confirmation, placement
  override, Sudden Death winner picker, or remote projector-control endpoint.
- **Secure external judging.** The external implementation governs execution
  architecture, formats/tests/languages under the narrow exception. Keep
  private judging content out of TEAM/PROJECTOR clients, public bundles/logs
  and handover artifacts, irrespective of the private service architecture.
- **Hosting independence.** The external developer owns online hosting.
  Preserve private-service isolation; agree any retained offline availability.
- **Phase 02 competition clarifications.** All durations/scoring values
  remain configurable through existing admin controls; Phase One decay is
  global while knockout decay/scores are match-scoped and Sudden Death has no
  points, penalties or decay; pause freezes VS countdowns, competition/decay/
  Sudden Death timers, rejects new Run/Submit requests, lets accepted
  submissions continue judging and leaves active cinematics playing; cinematics
  interrupt music only for affected participants who resume at the current
  shared position; one active session per TEAM/ADMIN/PROJECTOR account with
  competing logins rejected and no IP/MAC binding; initialize fresh official
  storage using the chosen backend while preserving browser-local development data;
  unseen result presentations persist until competition completion or reset,
  interrupted playback restarts and completed playback never repeats, with no
  additional admin presentation controls.

Preserved rules: one ADMIN/TEAM/PROJECTOR platform; approved pages, designs,
assets, animations and audio; separate phase/stage/match/team states; targeted
  stage participation; the preserved Arena experience; three-second official
submission cooldown; one-in-flight official submission; append-only auditable
score transactions; challenge decay starting at first official acceptance;
wrong-verdict penalties charged to team total; Phase One tie-break order and
frozen audited draw; direct Sudden Death; no hints; practice
and Run do not affect official state.

## 2. Historical optional offline LAN topology (not a mandate)

The earlier proposal below used Linux/Compose and a private judge. The external
developer independently owns online hosting, stack and execution system; this is
not a production prescription. Preserve isolation/auth/privacy/synchronization
requirements with his chosen implementation and agree any retained offline need.

```text
16 TEAM PCs ─┐
ADMIN PC ────┼─ HTTPS/WSS ─> Nginx (LAN TLS, static frontend, /api, /socket.io)
PROJECTOR PC ┘                          │
                                        ├─ api: Express 5 + Socket.IO
                                        ├─ worker: timers, finalization, judge jobs
                                        ├─ PostgreSQL (application database)
                                        └─ Judge0 CE stack (internal network only)
                                             ├─ judge0 server + workers
                                             ├─ Judge0 PostgreSQL + Redis
                                             └─ isolate sandbox runtimes
```

- The frontend is a prebuilt static bundle served locally by Nginx; assets,
  fonts, images and audio are local. No CDN or internet access is required.
- Only Nginx exposes ports to the LAN. Application PostgreSQL, Redis, Judge0
  API and sandbox workers are on internal Docker networks unreachable from
  team/admin/projector PCs.
- `api` owns REST commands, authentication and Socket.IO rooms. `worker`
  (one or more processes) owns due-timer transitions, outbox publication
  retries, judge dispatch/polling and recovery. Both share PostgreSQL; all
  transitions are idempotent and safe under competing workers.
- One PostgreSQL server clock is authoritative. Optionally sync the host with
  an offline LAN time source; clients never supply authoritative time.
- Images are pulled/built before the event; the competition can start with
  external connectivity removed. Backups and a fresh-initialized database
  procedure are defined before competition use.
- Judge0 must never be exposed to team/admin/projector client networks.

## 3. Identity, sessions and authorization

### Roles and accounts

- **ADMIN**: administrator accounts with separate credentials from projector
  accounts. Each administrator account has at most one active session;
  competing logins are rejected. Sessions are individually revocable and
  audited.
- **TEAM**: exactly two members, one shared account, one assigned workstation,
  at most one active session. Administrators create accounts and passwords,
  enable/disable accounts, reset passwords, revoke sessions, and edit roster
  identity. Contestants cannot edit team identity.
- **PROJECTOR**: dedicated account(s) with read-only access to official data;
  separate login from ADMIN. Each projector account has at most one active
  session; competing logins are rejected. No public registration exists.

### Sessions

- Opaque random session token stored hashed at rest (`Session.tokenHash`),
  sent only in an `HttpOnly`, `Secure`, `SameSite=Lax` (or stricter) cookie.
- Sessions have `role`, `accountId`, optional `teamId`, `workstationId`,
  `createdAt`, `lastSeenAt`, `expiresAt`, `revokedAt`, revocation reason and
  audit actor. Sessions are invalidated by logout, password reset, account
  disable or explicit administrative revoke.
- One active session per account (TEAM, ADMIN and PROJECTOR) is enforced
  transactionally with an account row lock and a PostgreSQL partial unique
  index on active sessions. A competing login for an account with an active
  session is rejected; the existing session is not replaced. Logout or revoke
  removes only that session.
- Transient network or Socket.IO disconnection does not revoke a session.
  Reconnecting with the same active session cookie requires no new login.
  Authorized administrative session revocation disconnects the account; a new
  login is then required. There is no fixed IP or MAC address binding.
- Workstation assignment is verified server-side at team login and recorded on
  the session; reconnects are not tied to an IP/MAC address. The provisioning
  method for supplying the authorized workstation identity remains a separate
  decision (section 16).
- Login rate limiting, origin validation, CSRF token (returned by session
  bootstrap/login and required on cookie-authenticated mutations), Helmet
  headers, no-store caching for private responses, and structured audit logs.
  Passwords use Argon2id; plaintext passwords are never logged or persisted.
- Every REST request and Socket.IO handshake validates the session cookie,
  role, account/team status, revocation and (for TEAM) active workstation.
  Clients never supply authoritative `teamId`, role, score, timestamps, hidden
  test data or stage identifiers.

### Authorization matrix

| Capability | ADMIN | TEAM | PROJECTOR |
| --- | --- | --- | --- |
| Own session/logout | yes | yes | yes |
| Competition lifecycle and lifecycle config | yes | no | no |
| Challenge/wave/rules administration | yes | no | no |
| Published challenges, own drafts/Run/Submit | preview/read as needed | own authorized access | no |
| Own team state and submissions | all (oversight) | own only | no |
| Score adjustments with reason | yes | no | no |
| Manual match-result confirmation | **does not exist** | no | no |
| Tournament configuration/seed/start stages | yes | no | no |
| Sudden Death start/pause/resume | yes | no | no |
| Read-only official projector data | yes (same data) | own authorized views | yes |
| Projector ceremony arrows/audio | local only | no | local only |

All official Run/Submit requests additionally require an eligible, enabled
team and an active competition/match/attempt context. Waiting, eliminated and
finished teams retain authorized informational pages and published rules.

## 4. Data model and authoritative ownership

Historical model sketch (names/storage technology are proposals). Execution
fields are examples of the current mock, not required formats for the external
judge. Preserve functional competition associations/versioning/privacy.

### Identity and policy
- `Account` — credentials hash, role, enabled status, audit fields.
- `Team`, `TeamMember`, `Workstation` — roster identity, assigned computer,
  enabled status, team music mute policy.
- `Session` — hashed token, role, account, optional team/workstation,
  revocation and expiry.
- `RuleDocument` / `RuleVersion` — draft and immutable published versions
  (ordering, content, publishedAt, publisher).

### Content
- `Challenge` — current identity/status/assignment/phase; editable draft.
- `ChallengeVersion` — immutable snapshot used for judging once published or
  attached to an accepted submission; includes statement, examples, function
  signature, types, scoring, comparator, public/hidden tests and templates.
- `TestCase` — belongs to a version; `visibility: public | hidden`; typed `args`
  and `expected` remain server-side. Hidden tests are never included in any
  contestant projection.
- `ReferenceSolution` — private admin/reference data; never sent to TEAM/
  PROJECTOR clients or public artifacts. Private-service flow follows the
  inspected external execution architecture.
- `Wave` — ordered Phase One waves with unlock state; `Challenge`/version
  carries `waveId` or `tournamentStage` assignment. Sudden Death challenges
  require phase `sudden-death` and zero scoring.

### Competition and timing
- `Competition` — single active competition row with `phase`
  (`preparation`, `phase-one`, `phase-one-paused`, `phase-one-ended`,
  `knockout`, `completed`), `stateVersion`, settings and tournament relation.
- `PhaseOneClock` — duration, `endsAt` or `remainingMs`, `pausedAt`,
  `pausedDurationMs`, pause/resume history; serialized with competition row.
- `Tournament` — seeded team order, configuration, frozen Phase One draw.
- `TournamentStage` — `index` 0..6, challenge assignments, countdown, match
  start/deadline, pause/remaining state, `status` (`pending`, `running`,
  `paused`, `ended`) and `lifecycle` (`RUNNING`, `CLOSING`, `SETTLING`,
  `READY_TO_FINALIZE`, `COMPLETED`).
- `Match` — bracket identity (`W1`...`W15`, `L1`...`L13`), participants,
  round, stage index, routing (`dropTo`, placements).
- `MatchOutcome` — per match in a stage: scores, `READY`/`TIE_BREAKER_REQUIRED`/
  `FINALIZED`, winner, `confirmedAt`.
- `SuddenDeathAttempt` and participants — attempt ID, stage, one shared
  published sudden-death challenge, all unresolved match IDs, start/deadline,
  paused state/remaining, status, used-challenge uniqueness per stage.
- `Placement` — confirmed first/second/third derived from finalized bracket
  results.
- `CeremonyReadiness` — derived server flag (`ceremonyReady`) once all stage
  results and three placements are finalized.

### Submissions, scoring and audit
- `Submission` — `requestId` (client idempotency key), team, challenge
  version, phase, match/attempt/stage references, language, code, verdict,
  `receivedAt` (authoritative), `acceptanceSequence` (monotonic unique),
  `official`, judging status, public result details, hidden aggregate, judge
  metrics, `finalizedAt`. Unique `(teamId, requestId)`; duplicate keys return
  the existing record without re-penalizing.
- `SubmissionRun` — non-official Run job/result (public tests only), never
  enters official ledger, decay or presentation.
- `JudgeJob` — unique per official submission; provider token, attempts,
  timestamps, sanitized provider status; leased by workers.
- `ScoreTransaction` — append-only immutable ledger: id, competition, phase,
  team, challenge, match/attempt, type (`award`, `penalty`, `adjustment`,
  `match-adjustment`), amount, before/after projections or reason, actor,
  submission link, `dedupeKey` unique. Awards and penalties are keyed so
  duplicate settlement cannot double-apply.
- `DecayClock` — unique per scope: Phase One `(competition, challenge)`;
  knockout `(competition, match, challenge)`; stores `firstAcceptedAt`,
  `pausedDurationMs` or equivalent derived timing. Sudden Death has no decay.
- `SubmissionOrder`/acceptance sequence — PostgreSQL sequence or equivalent,
  assigned only inside the acceptance transaction.
- `AuditEvent` — immutable audit record attached to its producing operation;
  no standalone admin Activity Logs module.
- `OutboxEvent` — transactionally written with mutations, unique sequence/ID,
  room targeting, payload and `publishedAt`/attempt tracking.

### Presentation, music and synchronization
- `PresentationDelivery` — unique per team/event (`vs-intro` per stage/match,
  `match-result` per match), payload references, priority, state
  (`PENDING`, `PLAYING`, `COMPLETED`, `EXPIRED`), lease owner/expiry,
  `completedAt`. One active playing lease per team is enforced transactionally.
- `ParticipantMusicTimeline` — competition singleton: track key/URL/duration,
  loop, state (`playing`/`paused`), `anchorPositionMs`, `anchorServerTime`,
  `revision`, pause reason/scope.
- `ParticipantMusicPolicy` — global mute plus per-team mute; effective policy
  is union with participant local preference and cinematic pause.

Hidden tests and reference solutions are stored only in private tables and
returned only through authenticated ADMIN challenge-management endpoints.
Every TEAM/projector payload uses explicit allowlisted projections.

## 5. Authoritative time, phases and invariants

- All instants are integer Unix epoch milliseconds from the server. Responses
  and snapshots include `serverTime` and `stateVersion`. Clients derive
  countdowns from authoritative `endsAt`/`matchStart`/`remainingMs`, never from
  their own clock as authority. Socket events include a monotonically
  increasing `stateVersion`/`eventId`.
- Paused clocks freeze remaining time for competition/stage timers, VS
  countdowns, decay and Sudden Death timers. Resume shifts affected deadlines
  by the paused interval: `endsAt = serverNow + remainingMs` and
  `matchStart = serverNow + remainingIntroMs`; decay accounting excludes paused
  intervals. While paused, new Run and Submit requests (official and
  non-official) are rejected with `PAUSED`; previously accepted submissions
  continue judging and settlement, and active cinematics continue playing.
  Timers are persisted; close/restart/reconnect does not restart or extend a
  deadline.
- **Phase One**
  - Duration is editable only in `preparation` through the existing
    Competition Control; no fixed value is mandated by this contract.
  - `Start Phase One` transitions directly to `phase-one`, starts the clock,
    and unlocks the first configured wave containing a published Phase One
    challenge. Subsequent waves unlock manually during Phase One.
  - Pause/resume is allowed while active and freezes the Phase One deadline,
    decay and VS countdowns; expiry or confirmed `End Phase One` closes official
    acceptance and wave unlocking. Accepted pre-deadline submissions still
    finish judging once.
  - Rankings cannot be confirmed until Phase One has ended and no pending
    Phase One official submission remains. Confirmation freezes the official
    order and audited tie draws for seeding. It never starts knockout.
- **Phase One ranking order**: higher total points; more distinct solved
  challenges; fewer official incorrect submissions (penalized verdicts only,
  excluding Run/practice/internal errors); earlier last accepted submission;
  then an equal-chance auditable random draw for completely tied teams.
  Missing acceptance times tie consistently. Draws use server CSPRNG and are
  recorded; provisional ties never receive an invented order.
- **Knockout stages**: seven fixed stages from the approved 16-team bracket.
  Only the next stage index can start, only after all prior stage matches are
  finalized and no ties or pending work block it. All stage matches start
  together on one shared clock: `stage.start` -> VS intro/countdown window
  (`matchStart = introStart + introDurationMs`) -> official match window
  (`endsAt = matchStart + durationMs`). The stage duration is configurable
  through the existing Competition Control. Knockout decay and scores are
  match-scoped and used for match finalization. Stage pause/resume/end affects
  only assigned teams' official access/clock; unrelated teams retain independent
  state. Pausing is allowed while the stage is active, including during the VS
  countdown; it freezes the VS countdown, stage timer, match-scoped decay and
  any Sudden Death timer, rejects new Run/Submit requests, and lets accepted
  submissions continue judging. Active cinematics continue playing. Expiry or
  early `End Stage` closes acceptance; it does not choose winners or start
  another stage.
- **State separation**: global competition phase, stage state, match state and
  each team's participation state remain distinct. Eliminated, waiting,
  awaiting-final, finished and unrelated enabled teams keep authorized
  informational access and are not mutated by another stage's targeted events.

## 6. Submissions, scoring and ordering

### Acceptance transaction

Official `POST /api/team/submissions` is the only acceptance path; the server
determines `receivedAt` inside the transaction after acquiring the competition
and team locks. Client timestamps or client-computed acceptance times are never
trusted.

Checks, all before insert:
- authenticated enabled TEAM session and assigned workstation;
- the relevant competition, stage or Sudden Death attempt is not paused; new
  Run and Submit requests are rejected with `PAUSED` while paused. Previously
  accepted submissions continue judging and settling;
- idempotency: existing `(teamId, requestId)` returns that submission/result,
  never a second penalty or award;
- competition phase and exact context: Phase One challenge unlocked and phase
  active; knockout match active, team a participant, challenge assigned to the
  current stage; Sudden Death attempt running for that match/team;
- `receivedAt` strictly before the authoritative acceptance deadline (normal
  stage deadline, Phase One deadline, or attempt deadline) — race ordering is
  defined by the lock acquisition order, not client clocks;
- three-second (`3000 ms`) cooldown from the team's previous official
  submission and no other official submission currently in flight/judging;
- published immutable challenge version exists with execution metadata valid
  for the inspected external system (no mandatory function signature),
  tests, comparator and scoring.

The transaction persists `Submission` with `PENDING` status, unique
`acceptanceSequence`, frozen challenge/version/scoring inputs, `JudgeJob`, audit
and `OutboxEvent`, then commits. Judge dispatch happens only after commit. A
submission accepted before a deadline remains eligible to finish and score
after closure.

### Settlement transaction and verdicts

- Workers settle results under locks for the submission, team, decay scope and
  match/attempt as needed. A later acceptance in the same phase/challenge scope
  (or same Sudden Death match) cannot settle ahead of an earlier unresolved
  acceptance in that scope; unrelated scopes proceed independently.
- Verdicts: `accepted`, `wrong-answer`, `compilation-error`, `runtime-error`,
  `time-limit-exceeded`, `memory-limit-exceeded`, `internal-error`.
- Official penalized verdicts are wrong-answer, compilation-error,
  runtime-error, time-limit-exceeded and memory-limit-exceeded. Internal
  server/Judge0 infrastructure errors never penalize and are retried or
  surfaced as non-official failure.
- Run and practice results are non-official: no score transaction, decay,
  penalty, presentation, pending-state block or official record.
- **Accepted award**: one award per team per challenge per applicable scoring
  scope. Phase One decay is global per challenge: the first accepted submission
  in that challenge starts one shared decay timer at its authoritative
  acceptance time, and awards are computed from the decay value at the
  acceptance timestamp and frozen when settled. Knockout decay and scores are
  match-scoped: each match/challenge has its own decay clock and match score.
  Opening/skipping/failing never starts decay. Previously earned points are
  never reduced by later decay. Sudden Death awards zero and never creates
  decay or penalty.
- **Penalty**: official penalized verdicts subtract the configured penalty from
  the team total in Phase One, never from the challenge value; in knockout the
  penalty is charged to the match-scoped score. Repeated wrong submissions
  incur repeated penalties; negative totals are allowed. All competition
  durations and challenge scoring values remain configurable through the
  existing admin controls; no preview values are official defaults.
- Every score mutation appends a `ScoreTransaction` and audit event; derived
  team counters and match scores are projections rebuildable from the ledger.
- Match scores for finalization are computed only from official match-scoped
  `award`, `penalty` and `match-adjustment` transactions for the two
  participants and the stage's assigned challenge set. Invalid, duplicate,
  wrong-team or misassigned records fail closed and block finalization for
  investigation rather than being ignored silently.

## 7. Automatic knockout finalization and Sudden Death

### Stage closure and automatic finalization

1. Deadline scheduler or ADMIN early `End Stage` transaction sets stage
   `endedAt`, closes acceptance, persists `status: ended` and
   `lifecycle: CLOSING`. Accepted submissions remain pending.
2. When the worker sees no unresolved official submissions for that stage, the
   closure barrier advances (`CLOSING` -> `SETTLING` -> `READY_TO_FINALIZE`)
   and computes a finalization plan. If pending work remains, finalization
   stays blocked and ADMIN cannot confirm/override match results.
3. One idempotent finalization transaction (under competition/stage locks)
   recomputes each match score, then writes all outcomes and non-tied results:
   - non-tied -> `FINALIZED`, scores stored, `confirmedAt = serverNow`, bracket
     routing updated;
   - tied -> `TIE_BREAKER_REQUIRED`, scores stored, no team advances.
   It marks lifecycle `COMPLETED`, creates `PresentationDelivery` rows for both
   participants of each newly finalized match, appends outbox events and
   commits. If the write fails, nothing is visible; retry re-plans from the
   ledger without duplicate progression.
4. After commit, the outbox publisher immediately emits each finalized match
   result to the two participants (BattleVictory), ADMIN and PROJECTOR.
   Unresolved ties show `SUDDEN DEATH REQUIRED`. The next stage remains blocked
   until all current-stage matches are finalized and all ties resolved.
5. Automatic finalization never starts the next stage, never chooses a tied
   winner, and never marks the competition complete.

### Direct Sudden Death

- ADMIN Competition Control configures attempt duration through the existing
  admin control (no fixed value is mandated by this contract) and starts one
  attempt for all currently unresolved tied matches in the completed stage
  using one shared published `sudden-death` challenge. Challenge IDs cannot
  repeat within a stage's attempts. Stage must be finalized with no pending
  official work.
- Starting an attempt transaction creates `SuddenDeathAttempt`, sets shared
  timing, opens official acceptance only for the tied participants/matches,
  grants no points/decay/penalties, emits targeted events to those teams and
  updates scoreboard/Bracket state. Other matches continue independently.
- Per match: winner is the earliest official Accepted request by
  `acceptanceSequence`; settlement waits for any earlier accepted request for
  that match to resolve. The match finalizes exactly once in its own
  transaction and triggers its BattleVictory deliveries immediately, even
  while the shared attempt continues for other tied matches.
- Pause/resume freezes/extends the attempt deadline and the associated VS
  countdown; while paused, new Run/Submit requests are rejected, previously
  accepted submissions continue judging, and active cinematics continue
  playing. Pause state is persisted.
- On deadline, acceptance closes; accepted pre-deadline submissions settle.
  Once no pending work for the attempt remains, the attempt closes. Any match
  still tied stays unresolved: ADMIN must start another attempt with a
  different challenge. No random winner is ever chosen and the next stage
  stays blocked.

### Placements and ceremony readiness

- First and second place are the Winners Final winner and runner-up; third is
  the Losers Final winner. Losers Final must finalize before Winners Final
  starts; Winners Final is the last competitive match.
- `ceremonyReady` becomes true only when all seven stages have finalized
  results and all three placements exist. The projector can then enter its
  local ceremony; no administrator launch command changes projector state.

## 8. Presentations, synchronized music and projector contract

### Targeted VS Battle Intro

- Every knockout `Start Stage` creates one intro presentation per assigned
  match/team, containing the actual opponent identity, side, match ID, stage
  index, intro duration and exact `matchStart`/countdown end. Teams not in the
  match receive no intro event and no official challenge access.
- The intro runs during the live countdown window before `matchStart`; official
  Run/Submit remains closed until `matchStart`. The client renders the approved
  BattleIntro animation using authoritative remaining countdown; it never
  starts or edits the clock. Reconnect/snapshot during the live window carries
  the same deadline and remaining time.
- Seeking/claiming is persisted to prevent replay after refresh/navigation for
  the same team/stage/match; unclaimed deliveries expire when the countdown
  ends. Late/duplicate events are deduplicated by presentation ID and
  stateVersion.

### Immediate BattleVictory result presentation

- Finalizing a match creates one result delivery for each participant. The
  event includes match ID, opponent/winner/loser identity, official scores,
  confirmed time, transferred-to-losers vs eliminated flag, and presentation
  ID. Existing approved BattleVictory animation and sound are reused; the
  server supplies the configured cinematic duration from the existing admin
  controls (no fixed value is mandated by this contract).
- Delivery happens immediately after the result transaction commits. Only the
  two participants claim/play it; ADMIN sees read-only match state, PROJECTOR
  sees read-only result data if applicable, unrelated teams see nothing.
- Delivery is durable at-least-once: a visible tab claims with a lease, plays,
  and acknowledges completion. Unseen result presentations persist until
  competition completion or reset. Interrupted playback restarts by
  re-claiming after lease expiry; completed playback never repeats. Multiple
  pending results are serialized per team; current-stage Sudden Death results
  have priority over older unseen results. Hidden tabs must not claim or hold
  a lease. There are no additional administrative presentation controls.

### Synchronized Conan music

- `ParticipantMusicTimeline` is the single server record for the authorized
  looping Conan track. A timeline revision contains: `trackKey`, local
  `trackUrl`, track duration, loop flag, `state` (`playing` or `paused`),
  `anchorPositionMs`, `anchorServerTime`, optional pause reason/scope and
  revision.
- Position at server time `t` is: playing ->
  `(anchorPositionMs + (t - anchorServerTime)) mod durationMs`; paused ->
  `anchorPositionMs`. Every snapshot and `participantMusic.timeline` event
  carries the revision and server time; clients compute the presentation clock
  locally from the server offset and resynchronize on connect/reconnect. If
  drift exceeds the client tolerance, seek to the computed position.
- Local autoplay rules remain: audible playback begins only after a permitted
  participant gesture; the client preloads the track and aligns to the current
  server position at unlock. Route navigation must not recreate or reset the
  audio element/position.
- Local participant mute/volume remain browser-local preferences. Server
  global and per-team mute policies override local sound (effective mute is the
  union of participant mute, global mute, team mute and cinematic pause).
  Policy changes do not move the timeline; unmuting resynchronizes to the
  authoritative position.
- During a participant cinematic, music is interrupted only for the affected
  participants; all other participants keep following the shared timeline.
  When the cinematic ends, affected participants resume at the current shared
  playback position (the authoritative timeline position, not the position at
  interruption). The server timeline itself keeps advancing; the interruption
  is a per-participant presentation pause. Reconnect during or after a
  cinematic resynchronizes to the current authoritative position/state.
- On competition reset the timeline is reinitialized at a known revision and
  clients resynchronize; no client cache is authoritative.

### Read-only projector

- PROJECTOR authentication gives read-only access to the projector snapshot
  needed by its three approved pages: live official ranking data, confirmed
  Phase One leader reveal (only after rankings confirmation) and confirmed
  championship placements/ceremony readiness. Demo data is confined to an
  explicit development-only preview mode and never appears official.
- The projector keeps its six ceremony stages, manual left/right arrow
  progression, hold behavior, podium/CASE CLOSED state, local screen state and
  ceremony/announcer audio entirely local. No Socket.IO message, REST endpoint
  or ADMIN action advances, blacks out or controls a projector page.
- Projector never writes competition timers, scores, results, placements or
  team participation. Its password/login is separate from administrator roles.

## 9. External execution system: single approved exception

Inspect the actual external backend before selecting a format, solution-writing
methodology, starter/harness, test representation/evaluation, provider or language
set. Its already-implemented conventions and execution DTOs are authoritative.
The old function-based scalar/signature/comparator and six-language/default-
limit proposals no longer constrain that system. Do not assume stdin/stdout.

Map only technically necessary execution differences into the existing Arena.
Keep design/layout/editor appearance, controls, Run/Submit experience and Test
Results presentation. Preserve public-detail/hidden-aggregate privacy; no hidden
test/reference content or execution credentials in client responses/public logs.
Private execution services may receive data needed by their actual architecture.
Inspect isolation/resource limiting and validate real execution/status/error
mapping rather than treating a provider's transport success as an Accepted.

No execution adaptation changes competition scores/penalties/cooldowns,
one-in-flight, idempotency/acceptance sequence, pause/deadline closure/settlement,
match scores, availability, advancement or Sudden Death. Map new verdicts to the
approved competition policy; owner approval resolves ambiguous cases. Internal/
infrastructure failures must never fabricate contestant failures or penalties.
Recovery must not double-score after retries/restart. Run stays non-scoring,
Submit remains official. Never use the frontend simulator as a silent fallback.

## 10. API contract

### Conventions

- Base path `/api`; JSON request/response; UTF-8; HTTPS only.
- Authenticated via session cookie plus CSRF header (`X-CSRF-Token`) on
  mutations. All mutation responses and snapshots include `serverTime` and
  `stateVersion`.
- All official/admin mutations require an `Idempotency-Key` header (UUID).
  Official submissions also put the same value in `requestId` in the body; a
  replay returns the original result. Conflicting reuse returns `409`.
- Success envelope: `{ "data": ..., "serverTime": 1730000000000, "stateVersion": 42 }`.
  Errors: HTTP status plus
  `{ "error": { "code": "STABLE_CODE", "message": "...", "details": ... }, "serverTime": ... }`.
- Standard codes: `UNAUTHENTICATED` (401), `FORBIDDEN` (403), `NOT_FOUND`
  (404), `VALIDATION_ERROR` (422), `CONFLICT` / `STALE_STATE` (409),
  `SESSION_ACTIVE` (409), `NOT_ELIGIBLE`, `PAUSED` (409),
  `SUBMISSION_CLOSED`, `COOLDOWN_ACTIVE`,
  `SUBMISSION_IN_FLIGHT`, `STAGE_NOT_READY`, `TIE_UNRESOLVED`,
  `PENDING_SETTLEMENT`, `ATTEMPT_ALREADY_USED`, `RATE_LIMITED` (429),
  `INTERNAL_ERROR` (500), `JUDGE_UNAVAILABLE` (503).

### Authentication and identity

| Method | Path | Role | Contract |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | public | `{role, username, password, workstationId?}`; verifies credentials/workstation; rejects a competing login when the account already has an active session (`409 SESSION_ACTIVE`); returns session summary + CSRF token; never returns password |
| POST | `/api/auth/logout` | authenticated | Revokes current session |
| GET | `/api/auth/session` | authenticated | Returns role/account/team summary, CSRF token, `serverTime`, `stateVersion` |
| GET | `/api/snapshot` | authenticated | Role-scoped authoritative snapshot + `serverTime` + `stateVersion` (see below) |
| GET | `/api/admin/teams` | ADMIN | Roster, workstation, account status, music policy, active session summary |
| POST | `/api/admin/teams` | ADMIN | Create team with two members, workstation, initial password/label; returns non-secret team; audit |
| PATCH | `/api/admin/teams/:teamId` | ADMIN | Edit name/emblem/members/workstation/account status; cannot delete official records |
| POST | `/api/admin/teams/:teamId/reset-password` | ADMIN | New one-time password returned once; revokes team sessions; audit |
| POST | `/api/admin/teams/:teamId/session/revoke` | ADMIN | Terminate team's active session; audit |
| PATCH | `/api/admin/teams/:teamId/music` | ADMIN | `{muted}` overrides team participant-music output |
| PATCH | `/api/admin/competition/music-policy` | ADMIN | `{globalMuted}` global override |

Passwords are never included in logs/snapshots/audit. Deleting a team is
allowed only when it has no official records; otherwise disable it.

### Challenges, waves and rules

| Method | Path | Role | Contract |
| --- | --- | --- | --- |
| GET | `/api/admin/challenges` | ADMIN | Full draft/published records including private fields |
| POST | `/api/admin/challenges` | ADMIN | Create draft/published challenge (full schema) |
| PUT | `/api/admin/challenges/:challengeId` | ADMIN | Replace/update draft; published changes create immutable new version when validated |
| POST | `/api/admin/challenges/import` | ADMIN | `{version:1, mode:"draft" or "publish", challenges:[...]}`; validate whole batch atomically; reject duplicates/invalid; preserve assignments |
| POST | `/api/admin/challenges/publish-batch` | ADMIN | Publish selected/imported drafts atomically after validation |
| GET | `/api/admin/waves`, POST `/api/admin/waves`, PATCH or DELETE `/api/admin/waves/:waveId` | ADMIN | Ordered wave management; delete only empty waves; challenge assignment stores wave ID |
| GET | `/api/admin/rules`; PUT `/api/admin/rules/draft`; POST `/api/admin/rules/publish` | ADMIN | Draft/preview/publish versioned rules |
| GET | `/api/rules` | TEAM (published only) | Published rules only; drafts are never returned |
| GET | `/api/team/challenges`; GET `/api/team/challenges/:challengeId` | TEAM | Allowlisted directory/detail: statement, examples, inspected execution metadata/starters/public results data; never private tests/reference |
| GET | `/api/admin/submissions`; GET `/api/admin/submissions/:submissionId` | ADMIN | Submissions oversight with team/challenge/stage/match context, code, public details and hidden aggregate; never hidden inputs/expected values |

Admin challenge records include hidden tests and reference solutions; public
projections are explicitly allowlisted. Published challenge versions remain
immutable for accepted submissions.

### Competition lifecycle, scoring and tournament (ADMIN)

| Method | Path | Body / effect |
| --- | --- | --- |
| PATCH | `/api/admin/competition/phase-one/config` | `{durationMinutes}` only in preparation |
| POST | `/api/admin/competition/phase-one/start` | Start Phase One clock and unlock first configured wave |
| POST | `/api/admin/competition/phase-one/pause` | Pause active Phase One; persist remaining |
| POST | `/api/admin/competition/phase-one/resume` | Resume paused Phase One |
| POST | `/api/admin/competition/phase-one/end` | Early/confirmed end; same closure as expiry; no ranking/knockout auto-start |
| POST | `/api/admin/competition/waves/:waveId/unlock` | Unlock wave during Phase One |
| POST | `/api/admin/competition/phase-one/rankings/confirm` | Freeze ranking order + recorded draw; blocked by pending submissions |
| PATCH | `/api/admin/tournament/config` | `{knockoutRoundDurationMinutes?, suddenDeathDurationMinutes?}`; respects start locks |
| POST | `/api/admin/tournament/seed` | Seed 16-team bracket from frozen confirmed Phase One rankings only |
| POST | `/api/admin/tournament/stages/:stageIndex/start` | Start next stage only; validates prior results/ties, participants, published stage challenges, duration; creates intro/clock |
| POST | `/api/admin/tournament/stages/current/pause` | Pause active stage timer |
| POST | `/api/admin/tournament/stages/current/resume` | Resume paused stage timer |
| POST | `/api/admin/tournament/stages/current/end` | Early/confirmed end; closes acceptance; does not finalize/manual-pick |
| POST | `/api/admin/tournament/sudden-death/start` | `{challengeId}`; starts all unresolved ties in stage on one attempt; rejects reused challenge |
| POST | `/api/admin/tournament/sudden-death/pause`; `/resume` | Pause/resume running attempt |
| POST | `/api/admin/score-adjustments` | `{teamId, amount, reason}`; mandatory reason; audited ledger entry |
| POST | `/api/admin/matches/:matchId/score-adjustments` | `{teamId, amount, reason}`; only current active match/stage before closure; audited match-only entry |
| GET | `/api/admin/score-adjustments` | Adjustment/transaction history with actor/reason |
| POST | `/api/admin/competition/complete` | Close competition only after all matches finalized and three placements confirmed |
| POST | `/api/admin/competition/reset` | Explicit confirmed reset of progress/timers/results/placements/drafts-as-defined; preserves definitions/configuration per approved reset semantics; audit |

**Explicitly absent endpoints**: manual match-result confirmation/score-entry,
placement override, Sudden Death winner selection, remote projector
scene/black/advance/audio control, and any endpoint trusting client time or
client-provided score/team identity.

### Team execution and participant endpoints

| Method | Path | Contract |
| --- | --- | --- |
| POST | `/api/team/challenges/:challengeId/run` | `{requestId, language, code}`; non-official public-test execution; returns `runId` quickly; rejected with `PAUSED` while the relevant competition/stage/attempt is paused; no ledger/decay/penalty/presentation; authorized visibility required |
| GET | `/api/team/runs/:runId` | Own Run status/result with public test details |
| POST | `/api/team/submissions` | `{requestId, challengeId, phase, matchId?, attemptId?, language, code}`; rejected with `PAUSED` while the relevant competition/stage/attempt is paused; returns `202` accepted submission with acceptance sequence or idempotent original; server derives team/phase/context/timestamps |
| GET | `/api/team/submissions`; GET `/api/team/submissions/:requestId` | Own official history/status; public test details + hidden aggregate only |
| GET | `/api/team/presentations/pending` | Ordered deliverable presentations for this team (intro/result) with payload + serverTime; unseen result presentations persist until competition completion/reset; completed deliveries excluded |
| POST | `/api/team/presentations/:presentationId/claim` | `{clientInstanceId, visible:true}`; grants exclusive lease; returns payload, lease ID/expiry, timing anchor; only team recipient |
| POST | `/api/team/presentations/:presentationId/ack` | `{leaseId, outcome:"completed" or "seen" or "dismissed"}`; persists completion/seen to prevent replay |

`/api/snapshot` role projections:

- **ADMIN**: competition phase/clocks, waves, tournament/bracket/stage/match
  outcomes, ranking confirmation/draw, placements, `ceremonyReady`, pending
  counts, active presentations summary, music policy/timeline, roster summary,
  published rules version. Large lists use dedicated endpoints.
- **TEAM**: own team identity/session status, participation state, eligible
  match/attempt/context, current opponent, official clock deadlines, unlocked
  waves and challenge summary, own pending submissions, pending presentations,
  music timeline/policy, published rules version. No other teams' private
  state, hidden tests, reference solutions or admin audit data.
- **PROJECTOR**: read-only live official standings, confirmed Phase One leader
  reveal (null until confirmed), confirmed placements, `ceremonyReady`,
  published team identity needed for display. No mutation capability, no local
  ceremony state.

## 11. Socket.IO contract

### Rooms and envelope

- Socket.IO runs on the same HTTPS endpoint as the API. Authentication uses
  the session cookie at handshake; roles and rooms are derived server-side:
  `role:admin`, `role:projector`, `team:{teamId}`. Clients cannot request
  arbitrary rooms.
- Commands/mutations are REST-only. Socket.IO is a server-to-client
  notification channel plus connection/sync signals.
- Every event: `{eventId, type, stateVersion, occurredAt, payload}`. Events
  for a competition are ordered by `stateVersion` via the transactional
  outbox. Delivery is at-least-once; clients deduplicate by `eventId` and
  ignore events at/below their current state version. A version gap or
  reconnect triggers `GET /api/snapshot` resync.
- On connection the server emits `sync.required` with `serverTime` and current
  `stateVersion`; clients fetch fresh snapshot state before applying buffered
  newer events. Outbox publication retries after crash; unpublished events are
  drained by worker.

### Event catalog

| Event | Target rooms | Payload summary |
| --- | --- | --- |
| `sync.required` | recipient socket | `{serverTime, stateVersion}` |
| `competition.phaseChanged` | admin, projector, all teams | `{phase, previousPhase, changedAt, clock?, stateVersion}` |
| `competition.clockUpdated` | admin; stage assigned teams; projector read-only as needed | `{clockType:"phase-one" or "stage" or "sudden-death", state:"running" or "paused" or "ended", durationMs, remainingMs?, endsAt?, pausedAt?, revision, serverTime}` |
| `wave.unlocked` | admin, all teams | `{waveId, name, unlockedAt}` |
| `challenge.published` | admin, all teams | `{challengeIds, publishedVersion/stateVersion}` (clients fetch public projection as needed) |
| `rules.published` | admin, all teams, projector | `{version, publishedAt}` |
| `stage.started` | admin, projector, assigned team rooms (teams receive only their own match context/clocks) | `{stageIndex, matchIds, countdownStartedAt, matchStart, endsAt, introDurationMs, challengeIds}` (admin/projector); teams receive own `matchId` + clock |
| `match.intro` | the two assigned team rooms only | `{presentationId, stageIndex, matchId, opponent:{id,name,emblem?}, side, countdownEndsAt, introDurationMs, serverTime}` |
| `stage.paused` / `stage.resumed` / `stage.ended` | admin, projector, assigned team rooms | `{stageIndex, status, remainingMs?, endsAt?, lifecycle, changedAt}` |
| `stage.finalizationPending` | admin | `{stageIndex, pendingCount, lifecycle}` |
| `match.resultFinalized` | the two participant team rooms only (triggers BattleVictory/presentation claim) | `{matchId, stageIndex, presentationId, scores:[home,away], winnerId, loserId, confirmedAt, transferred, eliminated}` |
| `match.outcomeUpdated` | admin, projector (read-only data) | `{matchId, stageIndex, status:"FINALIZED", scores, winnerId, loserId, confirmedAt}` |
| `match.tieBreakerRequired` | two participant team rooms, admin, projector | `{matchId, stageIndex, scores, status:"TIE_BREAKER_REQUIRED"}` |
| `suddenDeath.started` / `.paused` / `.resumed` / `.ended` | participants of tied matches, admin, projector | `{attemptId, stageIndex, challengeId(public projection), matchIds, matchStart, endsAt, remainingMs?, status}` |
| `submission.accepted` | team room (and admin oversight) | `{requestId, submissionId, teamId, acceptanceSequence, receivedAt, phase, matchId?, attemptId?}` |
| `submission.updated` | own team room; admin oversight | `{submissionId, requestId, teamId, status, verdict?, amount?, publicTests?, hiddenTests? (aggregate only), duration?, memory?, finalizedAt?}` |
| `run.updated` | own team room | `{runId, status, verdict, publicTests}` |
| `standings.updated` | admin, projector, all teams | `{revision, reason, updatedAt}` (clients use snapshot/leaderboard projection) |
| `phaseOne.rankingsConfirmed` | admin, projector, all teams | `{rankingVersion, confirmedAt, order, draws}` |
| `placements.confirmed` | admin, projector, all teams | `{placements:[{place,teamId}], ceremonyReady, confirmedAt}` |
| `participantMusic.timeline` | all team rooms | timeline revision `{trackKey, trackUrl, durationMs, loop, state, anchorPositionMs, anchorServerTime, pauseScope?, reason?, revision}` |
| `participantMusic.policy` | admin, all teams (global); affected team only (team policy) | `{revision, globalMuted?, teamId?, muted?}` |
| `presentation.created` (optional notification) | affected team room | `{presentationId, kind:"vs-intro" or "match-result", matchId, priority}`; clients fetch pending/claim |
| `session.revoked` | revoked account/team sockets | `{reason, revokedAt}`; server disconnects sockets |
| `submission.error` / `judge.unavailable` | admin/affected team | operational failure without false score/verdict |

TEAM clients never receive another team's room events, hidden challenge data
or administrative state. Admin receives all official event streams for
oversight but has no event that retroactively requires manual confirmation.
Projector receives only read-only official data that its three pages consume.

## 12. Transaction boundaries and concurrency

Every authoritative change runs in a PostgreSQL transaction using Prisma
interactive transactions plus explicit `SELECT ... FOR UPDATE`/advisory locks
for the competition row and the specific team, decay scope, match, attempt or
session scope. Outbox rows are inserted in the same transaction; sockets emit
only after commit. Derived totals are verified against append-only ledger
uniqueness.

| Operation | Locks / transaction boundary | Idempotency / failure behavior |
| --- | --- | --- |
| Official submission acceptance | Competition/team lock; reject while paused; validate phase/context/deadline, cooldown, in-flight; insert Submission + sequence + JudgeJob + outbox | Unique `(teamId, requestId)` returns original; unique in-flight guard; rejection writes nothing; accepted pre-deadline submissions continue judging during pause |
| Judge result settlement | Submission + decay-scope + team + match/attempt locks; ordered barrier; append verdict, ScoreTransaction, decay update, projections; trigger closure checks | JudgeJob/submission finalization idempotent; duplicate worker result ignored; internal errors don't score |
| Stage/phase timer expiry or early end | Competition/stage lock; set endedAt/acceptance close; outbox clock | Repeated scheduler ticks no-op; already-ended returns current state |
| Pause / resume (competition, stage, Sudden Death) | Competition/stage/attempt lock; freeze/resume remaining timer, VS countdown, decay and Sudden Death clocks; persist pausedAt/remaining; outbox clock; reject new Run/Submit while paused | Repeated pause/resume idempotent; previously accepted submissions continue judging; active cinematics unaffected; deadlines shifted only by paused interval |
| Automatic stage finalization | Competition/stage + score scope locks; require ended + no pending; plan from ledger; write all outcomes/results/placements deliveries/outbox | Re-entrant after crash; already `COMPLETED` returns; failed write rolls back all outcomes |
| Sudden Death start/pause/resume/settle | Stage/attempt lock; create/modify timing; per-match settlement locks match/attempt | Reused challenge rejected by unique constraint; winning settlement once; timeout closes only after pending settle |
| Phase One ranking confirmation | Competition lock; require ended + no pending; compute order/draw with CSPRNG; persist snapshot + audit | Second confirmation returns conflict/already confirmed; draw fixed |
| Score adjustment | Team or match/score lock; validate reason/context; append ledger + audit | Idempotency key prevents duplicate adjustment; stale expected-state checks return conflict |
| Account/session changes | Account lock; reject competing login while an active session exists; revoke session and write audit; emit revocation; transient disconnect does not revoke | Unique active-session-per-account index; reset/disable/revoke invalidates credentials/sessions; reconnect with active session requires no login |
| Challenge/rules publication | Transaction validates batch; writes immutable version(s)/status + outbox summary | Batch all-or-nothing; draft editing has optimistic version check |
| Music timeline/policy update | Competition/team policy lock; compute current position, update anchor/revision; outbox | Revision monotonic; clients ignore stale revisions |
| Presentation claim/ack | Team + PresentationDelivery lock; grant one lease; persist state/outbox | Lease expiry restarts interrupted playback; completed ack is terminal and never repeats; unseen results persist until competition completion/reset; no admin clear/control endpoint |

Workers/schedulers are stateless and safe to run concurrently. A single
logical transition (for example stage finalization) is serialized by its row
lock and re-checks preconditions; a second worker observes `COMPLETED` and
exits. A judge infrastructure timeout is persisted and retried without
producing a penalty or duplicate verdict.

## 13. Frontend reuse and integration boundary

Reuse the approved UI components and pure domain references in the server
port; do not redesign screens or change competition rules.

| Existing frontend code | Backend integration use |
| --- | --- |
| `arena-editor/scoring.js` | Port pure decay/reward formulas to shared server domain module and tests |
| `admin/tournament/planStageFinalization.js`, `knockoutMatchScores.js`, `suddenDeath.js` | Golden reference for automatic finalization, tie and Sudden Death invariants |
| `admin/tournament/tournamentSchedule.js`, `bracket/doubleElimination.js` | Reference for stage/bracket state machine; never browser authority |
| `leaderboard-c-ode/sharedStandings.js` | Port ranking criteria and frozen draw to server |
| `admin/challenges/challengeModel.js`, `languages.js` | Server validation, public projection allowlist, language registry and harness metadata |
| `waiting-room/teamVSIntro.js`, `teamMatchResult.js`, `sharedWaitingData.js` | Replace local seen/storage/locks with server snapshots, presentation claims and targeted events |
| `music/participantMusic.js` | Keep local audio element/preferences; replace local-only timing with authoritative timeline sync |
| `admin/sharedMock.js`, `competitionMock.js`, `lockSharedScores.js` | Development fixtures only; production uses REST/Socket.IO client; no dual authority |

Client-local by design: route/editor UI state, selected language, local
volume/muted preference (subject to server mute policy), animation playback
lifecycle, active-tab visibility gating, and projector ceremony step/audio.
The current preview's manual Bracket result confirmation controls, mock
projector control methods and local storage locks are development artifacts;
they must not become backend contracts and are removed/replaced during the
corresponding integration milestone.

## 14. Security, privacy and deployment operations

- Inspect secure isolation/resource limiting and service-access boundaries in
  the actual external execution system. No prescribed judge/container/datastore;
  private execution services must not expose credentials or authority to clients.
- Hidden test inputs/expected values, reference solutions and private admin
  data never appear in team/projector snapshots, sockets, errors or logs.
  Private-service evaluation/data flow follows the external implementation.
  Public projections are explicit allowlists and tested for leaks.
- Credentials are hashed, sessions revoked on reset/disable, CSRF/origin/rate
  limits enforced, audit records immutable, and structured logs exclude
  passwords/tokens/code unless explicitly needed for admin submission
  oversight (redacted from operational logs).
- Deployment readiness: document online hosting, TLS, connectivity requirements,
  backup/restore and fresh competition initialization with the chosen storage.
  Agree any retained offline need. Preserve browser-local development data.
  Approved
  configuration and JSON challenge import remain available through their
  existing admin controls. Preview `localStorage` data is never silently
  imported into the official database.
- Capacity check before the event: 16 simultaneous team clients, admin polling
  and projector streams, 16 concurrent submissions, execution-service concurrency
  and queue latency, timer expiry bursts, database backup size and reconnect
  after network interruption.

## 15. Incremental implementation milestones (Phase 02 foundation started)

Phase 02 implemented the local infrastructure subset below; live Docker/DB
verification remains blocked on the current host. No domain milestone is
implemented.

1. **Contracts and fixtures freeze**: resolve remaining section 16 items; turn
   existing unit tests into server domain golden fixtures; freeze REST/event
   payloads and error/version semantics.
2. **Infrastructure skeleton (partial — Phase 02)**: Docker Compose Linux
   topology, PostgreSQL, Prisma schema/migrations, config/logging/health/
   readiness and migration/test workflow are defined and unit-verified.
   Docker/Compose, live PostgreSQL migrations, Nginx/TLS, backup/restore and
   offline image bundle remain unverified or unimplemented.
3. **Identity and sessions**: account/team/workstation/session models, admin
   creation/reset/revoke/disable, one-active-team-session, CSRF/rate limits,
   Socket.IO handshake authorization tests.
4. **Challenges, waves and rules**: immutable versions, import/publish
   validation, allowlisted team projection and secret-leak tests, published
   rules.
5. **Authoritative competition and clocks**: Phase One/stage/Sudden Death
   timers, pause/resume/expiry scheduler, waves, ranking confirmation/draw,
   stage transitions with targeted rooms; reload/reconnect/clock-skew tests.
6. **Submissions and score ledger**: acceptance/idempotency/cooldown/in-flight,
   ordered settlement, decay/awards/penalties/adjustments, automatic stage
   finalization, placements, internal-error handling, concurrency/race tests.
7. **External execution mapping**: inspect existing implementation and map
   submissions/starters/tests/languages/DTOs as necessary while preserving Arena
   presentation and all competition behavior; test real execution/privacy,
   verdict mapping, idempotent recovery and limits with no prescribed stack.
8. **Presentations and music**: durable VS intro/result deliveries with claims,
   leases and acks; immediate BattleVictory; persistent unseen results until
   competition completion/reset; synchronized music timeline, affected-
   participant cinematic interruption/resume at current shared position,
   reconnect recovery and policy mutes.
9. **Projector and admin dashboards**: read-only projector snapshot/events,
   local ceremony controls, Submissions oversight, shared Bracket read-only
   automatic results/tie state, remove manual result-confirmation controls from
   target integration.
10. **LAN hardening and cutover**: load/soak/failure/reconnect/backup tests,
    offline DNS/TLS verification, fresh database start, manual ceremony and
    real-device verification, migration/rollback plan.

## 16. Decisions approved for Phase 02 and remaining items

Approved decisions recorded in `PROJECT_SPEC.md`, `ARCHITECTURE.md` and
`PROGRESS.md` supersede the earlier unresolved list:

- **Execution proposal superseded**: the prior six-language/function-based plan
  no longer constrains the external implementation. Inspect its supported
  formats/tests/starters/languages and map narrowly while preserving Arena UX.
- **Durations and scoring values**: all competition durations and challenge
  scoring values remain configurable through existing admin controls; no
  preview number is an official default. Sudden Death has no points, penalties
  or decay.
- **Decay and score scope**: Phase One decay is global per challenge; knockout
  decay and scores are match-scoped; Sudden Death has no points, penalties or
  decay.
- **Pause behavior**: pause freezes VS countdowns, competition timers, decay
  and Sudden Death timers; new Run/Submit requests are rejected; previously
  accepted submissions continue judging; active cinematics continue playing.
- **Participant music cinematics**: the Conan timeline is shared and server-
  maintained; cinematics interrupt music only for affected participants;
  affected participants resume at the current shared playback position.
- **Sessions**: one active session per TEAM, ADMIN and PROJECTOR account;
  competing logins are rejected; authorized disconnection/reconnection works
  without unnecessary login; no fixed IP/MAC binding.
- **Execution limits**: prior local defaults are historical only; inspect actual
  enforcement/units/status mappings, with no change to competition policy.
- **Data initialization**: fresh official storage of the backend's choice; existing browser-local
  development data is preserved; approved configuration and JSON challenge
  import remain.
- **Presentation retention**: unseen result presentations persist until
  competition completion or reset; interrupted playback restarts; completed
  playback never repeats; no additional admin presentation controls.

Remaining items requiring confirmation or verification before dependent
milestones; this contract does not invent values:

1. **Actual external execution mapping**: inspect the already-implemented
   solution/submission/starter/test/judge/language/limit/DTO conventions and
   document necessary Arena differences; no assumed architecture or language set.
2. **Execution validation**: prove real evaluation/status/privacy/isolation/
   recovery behavior and unchanged competition rule mapping, not the abandoned
   function-harness/default-limit proposal.
3. **Workstation identity provisioning**: how the authorized assigned
   workstation is identified at team login without fixed IP/MAC binding
   (managed kiosk header, device certificate or equivalent).
4. **Participant music asset details**: final Conan asset authorization,
   version, loop metadata, drift tolerance and exact client resynchronization
   threshold. The shared server timeline and affected-participant interruption
   semantics are approved.
5. **Production LAN operations**: production hostname/TLS certificate and trust
   distribution, backup/restore schedule, secret provisioning and offline
   image-bundle maintenance.

## 17. Phase 01 acceptance criteria

- Contract documents all required approved behaviors, state ownership, API
  endpoints, Socket.IO events, transaction boundaries, Judge0 harness/privacy
  rules, projector read-only boundary and offline LAN topology.
- No backend source, schema, dependency, container, frontend behavior or
  browser storage is changed by this phase.
- Existing approved frontend tests remain the behavioral regression reference;
  unresolved decisions are explicitly separated and block only the dependent
  implementation milestones.
