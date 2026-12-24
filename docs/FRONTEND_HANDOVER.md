# C-ODE frontend handover

Audit date: 2026-12-24. **Main entry point for the backend/hosting developer and
Claude Code.** Read root `CLAUDE.md` first, then this document and the
preservation baseline. The final contract below supersedes older execution
requirements in this audit and all earlier documents.

## Final preservation contract (controlling)

The approved frontend is authoritative. The backend must adapt to it. Preserve
every approved page/route/component/layout/color/font/icon/visual detail,
animation/cinematic/transition/interaction, music/effect/audio control,
navigation/admin control, authentication/role experience, Waiting Room,
projector and championship. Preserve every approved competition/scoring/penalty/
cooldown/timer/wave/ranking/bracket/Sudden Death behavior. No redesign,
simplification, removal, component replacement or unnecessary refactoring.

**Single exception: execution.** The external developer's already-implemented
system is authoritative for submission format, solution methodology, starters/
execution conventions, compilation/execution, tests/evaluation, judge/languages
and execution DTOs. Inspect it first; assume neither function execution nor
stdin/stdout. Existing function signatures, typed scalar parameters, harnesses,
test schema, six-language plan and execution-specific payloads are BEFORE mock
details/historical proposals, not integration obligations. Adapt only technically
necessary execution functionality while preserving Arena design/layout/editor
appearance, existing controls, Run/Submit experience and Results presentation.
No competition rule is part of this exception. Ambiguous verdict-to-penalty
mapping needs explicit owner agreement; never let a judge change points/timers.

Outside the exception, changes are strictly limited to necessary API adapters,
auth transport, realtime subscriptions, authoritative state sync and mock/local
persistence replacement. Prefer backend compatibility changes. Any unavoidable
change beyond these boundaries requires explicit frontend-owner approval BEFORE
implementation. Unfinished mocks/legacy defects are not approved requirements.

Integrate on a separate `integration/...` branch. Verify protected-file diffs,
actual screenshots, assets and visual/functional equivalence before merge.
[FRONTEND_PRESERVATION_BASELINE.md](FRONTEND_PRESERVATION_BASELINE.md) explains
reproduction and limitations. No application code/asset/design changes are
authorized by this final documentation task.

## 1. Scope, ownership and status

The receiving developer independently owns backend design and online hosting.
No language, framework, database, ORM, realtime library, execution provider or
hosting product is mandated by this handover. Older Node/Express/PostgreSQL/
Prisma/Socket.IO/Judge0/Compose/Nginx designs are **historical proposals**, not
dependencies of the frontend contract. Secure execution and observable
behavior matter; the implementation is the receiving developer's choice.

Preserve all approved layouts, colors, animations, interaction patterns, audio,
page ownership and competition rules. This handover changes documentation only.
It does not authorize a redesign, data reset, new controls or backend work here.

Status vocabulary:

| Label | Meaning |
| --- | --- |
| **UI** | Real rendered components/interactions; not proof of server support |
| **MOCK** | Browser-local adapters, fictional identities and simulated verdicts |
| **REQUIREMENT** | Approved behavior a real integration must enforce |
| **GAP** | Missing, legacy, conflicting or unverified implementation |

**Readiness:** ready to begin backend integration; **not ready for a live
competition or production deployment**. Most operational pages are development
mock surfaces. A successful production build does not make them operational.

### Repository and working-copy boundary

- Repository: <https://github.com/abdouuux71/C-ODE>; `master`.
- Public GitHub API returned `private:false` on the audit date. Treat all
  handover commits, history and bundled assets as public.
- Local HEAD and last pushed checkpoint:
  `b4f4b24df5fdfc615d9fbd449fb1efad8126b196` (21 commits).
- Useful history: `2006554` challenge/import/templates; `e475223` function
  Arena; `f379d27` unified frontend/admin; `b4f4b24` stable frontend. Earlier
  `1525c06` ceremony, `83a1c8f` login, `00391d0` team, `f4a34ee` waiting,
  `5f483ee` rules capture visual milestones.
- **Uncommitted before this audit:** backend Phase 02 infrastructure, its
  dependency/lock changes, three root backend tests, Compose/environment
  templates, five architecture/progress/specification documents, README and
  installation changes. `docs/BACKEND_CONTRACTS.md` is also untracked.
  These are not in a clone of the pushed frontend baseline.
- Pre-existing `frontend/vite.config.js` status is a line-ending-only change
  (no substantive diff). Do not include incidental normalization.
- Private local challenge import and a root audio source copy are untracked;
  see section 12. Nothing was staged, committed, pushed, deleted or reset.

## 2. Install, run and host the frontend

Use the committed lockfiles. Audit environment: Windows, Node `24.22.0`, npm
`11.19.1`. Actual installed frontend versions:

| Runtime dependency | Version |
| --- | --- |
| React / React DOM | 19.3.1 / 19.3.1 |
| Vite / React Vite plugin | 6.4.6 / 4.7.0 |
| Framer Motion | 15.0.3 |
| Lucide React | 1.94.0 |
| Monaco Editor | 0.58.0 |
| react-resizable-panels | 4.27.6 |
| Tailwind / PostCSS / Autoprefixer | 3.4.17 / 8.5.6 / 10.4.21 |
| Frontend ESLint | 9.39.5 |

Root tooling includes `playwright-core@1.66.1` and `concurrently`. There is no
React Router, central HTTP client or installed frontend realtime client.

```powershell
# Repository root
npm ci
npm ci --prefix frontend
npm run dev:frontend

# Alternative, from frontend/: use this origin for browser regression tests
npm run dev -- --host localhost --port 3014 --strictPort

# Frontend verification (repository root)
npm run lint --prefix frontend
npm run build:frontend
npm run test:browser

# Preview the built static bundle (NOT a production competition server)
npm run preview --prefix frontend -- --host localhost --port 3015
```

Do not restart a user's existing port 3014 server without permission. The audit
used the already-running server and isolated test contexts, with no source edits
or live-profile storage changes. For a future clean regression run, use a fresh
Vite server: HMR `?t=` URLs can duplicate modules imported by the browser tests.

`npm run dev` starts the old local backend too; it is unnecessary for frontend
preview. No frontend `.env` or credentials are needed for mock previews.
**No `VITE_API_URL` is implemented yet**; agree an API-origin/config strategy.
Every `VITE_*` value is public build-time data, never a secret.

Root `npm test` currently includes uncommitted backend tests and needs this
working copy's backend packages/generated client. A baseline clone has the
committed tests (166 at the last checkpoint), not all 177 local tests. Do not
publish unfinished backend code just to reproduce the local count. A
frontend-focused baseline run can exclude those local-only files:

```powershell
$files = Get-ChildItem tests -Filter *.test.js |
  Where-Object { $_.Name -notlike 'backend-*' } |
  ForEach-Object { $_.FullName }
node --test $files
node --test frontend/src/components/champion-reveal/championAudio.test.js
```

### Deployment requirements (technology-neutral)

Serve `frontend/dist/`, with SPA fallback to `index.html` for page routes and
normal 404s for missing assets/API routes. Current paths/assets are root-relative;
subdirectory hosting needs explicit agreement/configuration. Serve correct MIME
types and preserve filenames/case on Linux. Monaco's worker is built locally.
Use HTTPS for non-loopback access; browser locks and media APIs need secure
contexts. Agree cookies/CORS/CSRF for the chosen API origin. No auth token belongs
in LocalStorage. Do not deploy the Vite development server or expose dev role
selectors to contestants. CDN references in legacy visual previews are noted in
section 12; a blanket offline-ready claim is not accurate.

## 3. Architecture, pages, routes and roles

`frontend/src/main.jsx` mounts React StrictMode. `App.jsx` uses pathname checks,
lazy imports, `history.pushState`, `popstate` and `code-route-change`, not a router.
`routes.js` contains navigation labels, not authorization. `?role=admin` and
`?team=...` select mocks; some views fall back to the first roster team.
These must never select a real user's identity or permissions.

CSS is colocated with features/components. Preserve Monaco theme, resizable
workspace, full-screen/focus controls, navigation, reduced-motion behavior and
local fonts. See [FRONTEND_INVENTORY.md](FRONTEND_INVENTORY.md) for the complete
component/module ownership map, including legacy/unrouted components.

### Shared and operational route inventory

| Route | Implementation / current behavior | Intended role |
| --- | --- | --- |
| `/` | UI logo intro then `HomeSections`, `COdeHero`, `InvestigationDeck`; once-per-tab marker; mock admin redirect to Settings | TEAM; authenticated landing behavior to integrate |
| `/arena` | `SharedArena`: directory, statement, editor, public results, mock official submissions, match scoreboard; admin editor/import/waves in same page | TEAM / ADMIN |
| `/brackets` | `SharedBracket` + `BracketBoard`: seeding, stage assignments, match inspection and mock automatic results | TEAM / ADMIN |
| `/leaderboard` | `SharedLeaderboard` reuses `LeaderboardManagement`: standings, adjustments/history in admin context | TEAM / ADMIN |
| `/rules` | `PublicRules`, `ProtocolPage`, `RulesEditor`; published snapshot versus admin drafts | TEAM / ADMIN |
| `/team` | `SharedMyTeam`, dossier, stats, cases, tournament record; DEV-only | TEAM |
| `/waiting-room` | `SharedWaitingRoom`, contextual participation/connection/opponent states; DEV-only | TEAM |
| `/settings?role=admin` | `UnifiedAdminSettings`; DEV mock role check | ADMIN |
| `/settings?role=admin&section=competition` | `CompetitionControl`: lifecycle, durations, Sudden Death, reset, music policy | ADMIN |
| `/settings?role=admin&section=teams` | `TeamsManagement`: roster, mock credential issuance/session actions, CSV/print dialogs | ADMIN |
| `/settings?role=admin&section=submissions` | `SubmissionsMonitoring`, `SubmissionSource`: filters, details, read-only source | ADMIN |
| `/projector/login` | Mock form + sessionStorage marker; hardcoded demonstration access (not real credentials) | PROJECTOR |
| `/projector/live-ranking` | `ProjectorApp`, `EventDisplayShell`, `Standings`: browser-local standings | PROJECTOR |
| `/projector/phase-one-leader` | Frozen confirmed rank 1 only; waiting state before confirmation | PROJECTOR |
| `/projector/championship` | `ChampionReveal`: waits for three placements; keyboard-controlled ceremony | PROJECTOR |

Shared Arena/Bracket/Leaderboard fail closed with unavailable messages in
production. My Team, Waiting Room, Settings and participant VS/results are
DEV-gated in `App.jsx`. Rules receives no production document. Projector and
visual previews still exist in the production bundle but retain mock behavior.
Login is only `/preview/login`, not a connected production login or admin login.
Unknown paths render a fallback heading; there is no complete auth/routing shell.

### Every standalone visual/demo route

| Routes | Components / behavior |
| --- | --- |
| `/preview`, `/preview/c-ode` | Original glass logo and C-ODE glass logo |
| `/preview/navbar`, `/preview/navbar/c-ode` | Original and C-ODE navigation |
| `/preview/hero`, `/preview/hero-c-ode` | Generic hero and branded hero |
| `/preview/mobius`, `/preview/mobius-c-ode` | Generic carousel and investigation deck |
| `/preview/bracket` | Fixed fictional bracket scenarios |
| `/preview/leaderboard`, `/preview/leaderboard-c-ode` | Generic and branded fictional rankings |
| `/preview/leaderboard-cinematic`, `/preview/live-display` | Cinematic rankings / simulated live feed |
| `/preview/arena-layout`, `/preview/arena-editor` | Static layout / interactive deterministic judge mock |
| `/preview/battle-intro`, `/preview/battle-victory` | Isolated cinematic controls/fixtures |
| `/preview/phase-leader`, `/preview/champion` | Isolated reveal / championship preview controls |
| `/preview/login` | Team login UI; independent mock identities, no real destination/session |
| `/preview/my-team`, `/preview/waiting-room`, `/preview/rules` | DEV-only fictional dossier/waiting/rules |

Old `/preview/admin/*` routes and `/dev/tournament-simulator` are **not mounted**.
Do not restore them or the old AdminShell/Dashboard. The simulator is preserved
as non-executable text under `archive/unfinished-tournament-simulator/`.
`SharedPractice.jsx` exists but has no route; practice is not a complete feature.

**Correct championship mock-winners URL:**
`http://localhost:3014/projector/championship?demo=1`. The plain URL waits for
confirmed shared placements. Demo mode is DEV-only and survives the mock login
redirect. `/preview/champion` is the independent visual harness. Projector
`?demo=1` does not supply a fictional Phase One leader; older README says it does.

### Roles and single operation owners (REQUIREMENT)

- TEAM: exactly two members, shared account, assigned workstation, no roster
  editing. Can read authorized information even while waiting/eliminated/
  awaiting final/finished; official participation is independently gated.
- ADMIN: account/session management and approved editing controls in shared
  pages. Settings has **exactly** Competition Control, Teams, Submissions.
- PROJECTOR: separate read-only account; three local presentation pages only.
  Local arrows/audio do not mutate competition authority.
- Directory/editor owns challenges, wave/stage assignment and challenge scoring.
  Leaderboard owns reasoned adjustments/history. Bracket owns seeding,
  configuration display, inspection and read-only automatic outcomes.
  Rules owns drafts/publication. No standalone scoring/wave/activity-log/
  broadcast-studio page, remote projector controller, manual winner-picker,
  placement override or manual result confirmation is permitted.
- Match-specific adjustment exists inside mock Bracket inspection; reconcile
  its placement with the approved Leaderboard ownership during integration,
  without adding a second owner or inventing a new administrative page.

## 4. Competition lifecycle and business invariants

Approved rules in `PROJECT_SPEC.md` take priority over stale fixtures.
Global competition, stage, match and team participation states are distinct.
Competition paused is not connection lost. Browser clock/visibility never
authorizes a request or advances official competition state.

1. **Preparation:** configure teams, rules, published challenges, wave ordering,
   challenge scoring and durations. Enabled teams can log in/navigate/wait.
   No official Run/Submit/scoring. Opening logo is per login session, independent
   of any future projector opening film.
2. **Start Phase One:** single ADMIN action starts configured shared deadline
   and unlocks the first configured wave containing a published Phase One case.
   Additional waves unlock explicitly; old unlocked cases stay available while
   Phase One is active. Wave opening does not start score decay.
3. **Pause/resume:** freeze competition/stage/Sudden Death clocks, VS countdowns
   and decay; reject new Run/Submit, including new non-official requests in the
   paused context. Accepted work keeps judging/settling; active cinematics play.
   Resume restores remaining time, never restarts the match.
4. **End Phase One:** deadline or confirmed early End closes acceptance and wave
   unlocking. Previously accepted requests finish once. Pending judging blocks
   ranking confirmation, not result persistence. No automatic knockout start.
5. **Confirm rankings:** points descending; distinct solves descending; official
   penalized incorrect attempts ascending; last accepted time ascending; finally
   auditable equal-chance draw. Run/internal errors excluded. Missing acceptance
   times handled consistently. Persist/freeze draw and order; never invent an
   official provisional tie order. Snapshot feeds seeding and projector leader.
6. **Knockout preparation:** generate bracket from confirmed eligible seeds,
   configure shared round duration and published stage challenge sets.
7. **Start stage:** only next stage, once, after prior outcomes/ties/pending work
   resolve and participants/assignments are valid. Assigned matches start
   together. Target VS to each match's two teams with actual opponent.
   `matchStart = countdownStart + introDuration`; official window begins only
   after countdown. Unrelated teams retain independent state.
8. **Close stage:** expiry/early End closes access. Persist closure progression
   `CLOSING -> SETTLING -> READY_TO_FINALIZE -> COMPLETED` or equivalent.
   Settle accepted work, compute scores from valid match records, commit
   non-tied outcomes automatically. Ties require Sudden Death. No next-stage
   auto-start and no manual result confirmation. Invalid ledger data fails
   closed for investigation.
9. **Deliver result:** immediately after durable finalization, both participants
   receive BattleVictory with authoritative scores/outcome. Do not wait for
   unrelated matches. Upper-bracket defeat transfers; terminal lower defeat
   eliminates; finals show placements correctly.
10. **Finish:** Losers Final before Winners Final; final placements derived
    only from outcomes; ceremony available after three placements and completed
    required results. Projector playback never changes match timers.
11. **Reset:** only explicit confirmed ADMIN action. Clear progress, official
    clocks/submissions/ledger/results/placements/ranking draw and relevant
    presentation/draft state per agreed policy, preserve approved team/content/
    wave/rule/config definitions. This handover authorizes **no reset**, and no
    automatic import of existing preview LocalStorage into production.

Mock phase values: `preparation`, `phase-one`, `phase-one-paused`,
`phase-one-ended`, `knockout`, `completed`; legacy `waiting`, `opening`,
`opening-complete` still parse but are not the current start workflow.
Stage/attempt values: `pending`, `running`, `paused`, `ended`; match outcomes
include `TIE_BREAKER_REQUIRED` and `FINALIZED`.

### Tournament format: preserve this exact nonstandard bracket

`features/bracket/doubleElimination.js` implements **16 distinct seeds, 28
matches, two terminal finals**, NOT conventional double elimination with a grand
final/reset. Current implementation supports 16 only; configurable other sizes
are an approved future requirement, not implemented.

| Stage (UI 1-based; model 0-based) | Matches |
| --- | --- |
| 1 Winners Round of 16 | W1–W8 (8) |
| 2 Winners Quarterfinals + Losers Round 1 | W9–W12 + L1–L4 (8) |
| 3 Winners Semifinals + Losers Round 2 | W13–W14 + L5–L8 (6) |
| 4 Losers Round 3 | L9–L10 (2) |
| 5 Losers Round 4 | L11–L12 (2) |
| 6 Losers Final | L13 (1) |
| 7 Winners Final | W15 (1) |

Initial pair order: `(1,16),(8,9),(4,13),(5,12),(2,15),(7,10),(3,14),(6,11)`.
W1–W8 losers pair into L1–L4. L5–L8 match L1–L4 winners against W12–W9
losers (reversed order). L9/L10 pair L5–L8 winners. L11/L12 cross L9/L10
winners with W14/W13 losers. L13 takes those winners. W15 takes W13/W14
winners. **1st = W15 winner; 2nd = W15 loser; 3rd = L13 winner.**
Never route the Winners Final loser into the losers bracket.

### Scoring, penalties and timers

- Per-challenge integer settings: `initialPoints`, `minimumPoints`,
  `decayInterval` (seconds), `decayAmount`, `wrongPenalty`.
- No decay until first official accepted request in that scope. Value is
  `max(minimumPoints, initialPoints - floor(activeElapsed/interval)*decayAmount)`.
  Freeze award at authoritative acceptance time, not judge completion time.
  Paused intervals are excluded. Earlier earned awards never decay retroactively.
- Phase One scope: competition/challenge shared by all teams. Knockout:
  competition/match/challenge, scores and penalties match-only. Never add
  knockout match projections to Phase One totals implicitly.
- Award once per team/challenge/scope. Every official incorrect verdict incurs
  configured penalty, including repeats; negative totals are legal. Penalized:
  Wrong Answer, Compilation Error, Runtime Error, Time Limit Exceeded, Memory
  Limit Exceeded. Infrastructure/internal errors are not contestant failures.
- Run/practice never change scores, penalties, decay or official history.
  Reason required for ADMIN adjustments; append auditable immutable entries.
- Three-second official submission cooldown and one in-flight submission per
  team, enforced server-side across tabs/devices; retry same request must not
  penalize/award twice. Define the exact cooldown anchor in the agreed API.
- Persist monotonic acceptance sequence. Order settlement for competing awards
  in the same decay scope and for Sudden Death match/attempt; judge completion
  order cannot steal a first acceptance. Use atomic durable transitions.
- Phase One duration editable before start; shared knockout duration configured
  through Competition Control and locked after start; Sudden Death duration
  configurable between attempts. Preview 120-minute Phase One, five-minute
  Sudden Death and ten-second cinematic constants are not official fixed
  configuration values or proof all duration controls already exist.

### Direct Sudden Death

No Extra Time. After stage settlement, ADMIN starts one shared published
`sudden-death` challenge for all unresolved tied matches. Only participants can
access it. New attempt requires a different challenge within that stage.
Original match scores stay unchanged; no points, penalties or decay.
First valid Accepted by **acceptance order** wins after earlier pending
requests for that match settle. Commit once and deliver immediately; other
tied matches continue. Timeout settles pending work, leaves unresolved ties,
and requires a new explicit attempt. Never draw a winner randomly. Block the
next stage until all ties resolve. Persist attempt/timing/winner evidence.

## 5. Authentication, authorization and privacy

REQUIREMENT: separate ADMIN, TEAM and PROJECTOR accounts; no public registration.
One active session per account for all roles. Reject competing logins without
replacing the active session. Transient disconnect/reload/reconnect reuses a
valid session. Logout, password reset, disable and authorized revoke invalidate
it. No fixed IP/MAC binding. Clarify workstation provisioning and the distinction
between transport disconnect and intentional session revoke with the owner.

Enforce permissions on every request and realtime subscription. Server derives
team/role/workstation/context; never trust query role/team or client timestamps,
scores, challenge availability, room IDs or verdicts. Use secure credential
hashing, HTTPS, secure session handling, rate limits, origin validation and
CSRF protection where applicable. Cookie-based sessions are the earlier proposal,
not a requirement to use a particular auth framework. Never store reusable
secrets in browser storage, logs, source maps, snapshots or public bundles.

TEAM sees own submissions/drafts, published authorized information and the safe
challenge projection. ADMIN oversight sees authorized source and aggregate
judging details; hidden tests/reference solutions belong only in private
challenge-management access. PROJECTOR sees public display identity/standings/
confirmed leader/placements only, not source, credentials or hidden data.

**Current mock gaps:** `login/mockAuth.js` uses its own three fictional accounts,
not roster IDs (`TM-...`). `LoginPreview` does not pass a destination callback.
Admin access is a DEV query string, not a login; projector auth is hardcoded
mock form/sessionStorage and remains bundled in production. `simulationCredentials`
in `sharedMock.js` is a misleading demo list, not an auth service (its projector
entry is not the projector form's actual convention). Do not copy any demo
password into a real account. No real session enforcement exists.

## 6. Challenges, imports, source and judge boundary

**Interpretation:** current schemas below document the existing mock so that its
UI/data can be mapped. They are NOT mandatory execution formats. Preserve JSON
import controls/preview/validation and all competition assignments/scoring;
only execution-specific fields may adapt to the inspected external backend.

Authoring sources: `admin/challenges/challengeModel.js`, `languages.js`,
`waveAssignment.js`, `ChallengesManagement.jsx`. Imports accept
`{version:1,challenge:{...}}` or `{version:1,challenges:[...]}`. Validate,
preview conflicts/errors, allow edits, then explicitly import drafts or publish;
validate/publish batches atomically. IDs are case-insensitively unique.

Full **private** challenge shape (field names only; no competition payload):

```text
id, title, difficulty, phase, status, statement, constraints
waveId, wave, tournamentStage
examples: [{input, output, explanation}]
function: {name, parameters:[{name,type}], returnType}
reference: {language, solution}                  PRIVATE
templates: {languageId: sourceText}
publicTests: [{args:[typedValue,...], expected:typedValue}]
hiddenTests: [{args:[typedValue,...], expected:typedValue}] PRIVATE
comparison: {mode, tolerance}
scoring: {initialPoints, decayInterval, decayAmount, minimumPoints, wrongPenalty}
```

Phase One uses stable wave ID (legacy label resolved only when unambiguous).
Knockout uses stage index 0–6; no wave. Sudden Death uses neither and normalizes
scoring to zero. Drafts can be incomplete/unassigned; published challenges must
validate completely. Rename waves without breaking IDs; delete only empty
waves/unreferenced challenges; preserve versions used by official submissions.

Current official import scalar types: `integer`, `string`, `boolean`, safe
integer checks, positional `args` matching named parameters. Identifiers must
be portable lowercase-leading names, not reserved keywords. Comparator `exact`
and integer `numeric-tolerance` supported by validation; `unordered` offered
but publication rejected (collection types unsupported). Old standalone Arena
array examples are a **different fixture schema**, not import support.

`resolveTournamentStage` accepts 0-based integers and labels like `Stage 1` /
`1`; despite old error wording and a helper emitting `stage-1`, canonical
hyphenated IDs are not accepted by that resolver. Use the numeric contract until
agreed normalization tests cover more aliases.

TEAM projection: ID/title/difficulty/status/assignment, statement/constraints,
examples, function definition, public tests, language starter code and scoring/
availability metadata. Explicit allowlist only. Never serialize admin records
and rely on hidden JSX or client filtering. Current `publishedChallengeProjection`
only exports Python/C/C++ custom templates.

### Single execution exception: inspect, map, preserve presentation

- The external developer's implemented submission/solution/starter/test/judge/
  language/DTO conventions are authoritative. Do not prescribe function calls,
  protected signatures, typed parameters, stdin/stdout, a provider, a fixed
  language set or an execution architecture before inspecting his implementation.
- Arena currently has Python/C/C++ selector/tokenizers and twenty starter
  entries marked execution unsupported. Existing function/scalar/comparator
  validation and the previous six-language/default-limit plan are current
  implementation/history only. They may change where technically necessary
  for the actual external system, not as a broader feature redesign.
- Preserve editor appearance, resizable layout, controls, Run/Submit states and
  Test Results presentation. Prefer mapping external DTOs into current display
  models. Any required execution-only source/input/starter adaptation must be
  documented against actual backend evidence. Never assume custom input is
  necessary; do not add hints or unrelated controls.
- Run remains non-scoring and Submit remains official, with public result
  details and hidden aggregate only. Hidden inputs/expected outputs/individual
  hidden results/private reference solutions must not leak to contestants,
  projector, public logs/bundles or captures. Private execution services may
  handle data necessary for their architecture; do not impose the prior
  function-provider data flow.
- Inspect isolation, limits, versions/units and actual verdict semantics;
  validate them with real execution smoke/contract tests. Do not replace
  external execution conventions with historical local limits or harnesses.
  Execution DTO/status mapping must preserve penalty exemptions for internal
  failures, cooldown/idempotency/acceptance ordering, all scoring scopes, stage
  settlement and Sudden Death semantics. Conflicts require owner resolution.
- `simulation.js` still only manufactures results by regex/bracket checks.
  Replace both Run and Submit simulation paths; never silently fall back to a
  fake Accepted when the real service is unavailable.

## 7. Mock replacement and LocalStorage map

`admin/sharedMock.js` creates the shared dependency graph. Components call
`snapshot/list/get`, mutation functions, `subscribe/refresh`; network adapters
should maintain a cached snapshot and notify subscribers, or use equivalent
hooks without rewriting visuals. Existing synchronous mutation calls need
explicit async loading/error/retry handling; a raw Promise-returning drop-in
will not automatically work.

| Current source | Responsibility to replace |
| --- | --- |
| `login/mockAuth.js`, `rulesRole.js`, route queries, projector Login | Auth/session bootstrap, role and current-team resolution |
| `admin/teams/mockTeamsAdapter.js` | Roster CRUD, enable/disable, credential issuance/reset, distribution, session/workstation/music policy |
| `admin/challenges/challengeModel.js` adapter | Private authoring, public directory, imports, publication/versioning |
| `admin/competition/competitionMock.js` | Lifecycle, clocks, ranking/draw, ledger, submissions, wave state, closure/recovery |
| `competition/lockSharedScores.js`, intervals in `sharedMock.js` | Replace browser serialization/recovery with authoritative durable processing |
| `admin/tournament/tournamentSchedule.js` adapter | Tournament configuration/sessions/results/attempts/placements |
| `protocol/mockRulesStore.js` | Private drafts, published revisions and updates |
| `arena-editor/SharedArena.jsx` `recordArenaVerdict` + `ArenaEditor.jsx` | Safe detail mapping, Run/Submit requests and asynchronous job results |
| `arena-editor/sharedArenaData.js`, `my-team/sharedTeamProfile.js`, `waiting-room/sharedWaitingData.js`, `leaderboard-c-ode/sharedStandings.js` | Render projections; consume server-owned permissions/context/rank/scores, not authority from local computations |
| `teamVSIntro.js`, `teamMatchResult.js`, presentation wrappers | Durable recipient-specific delivery/claim/ack |
| `music/ParticipantMusic.jsx`, `participantMusic.js` | Server timeline + global/team policy, keep local user preferences |
| `projector/ProjectorApp.jsx` | Role-scoped official display snapshots/events; preserve local stage navigation |

Other demo sources: `previewData.js` files, `mockConfig.js`, `demoFeed.js`,
`demoData.js`, `mockTeamData.js`, `mockWaitingData.js`, `simulationFixtures.js`,
`submissionsDemo.js`, `tournamentDemo.js`, `mockRulesData.js`. Keep isolated from
official stores and public live feeds. `upstash-leaderboard` is a visual
component name, not a connected service.

| Browser key / mechanism | Current contents / integration action |
| --- | --- |
| `code-teams-preview-v1` | Fictional roster/session labels; replace authority |
| `code-challenge-admin-session-v1` | **Full private authoring records in DEV localStorage**, legacy sessionStorage migration; name does NOT imply session-only security |
| `code-challenge-public-preview-v1` | Allowlisted published mock content |
| `code-competition-scores-v1` | Ledger, source-bearing submissions/pending jobs, awards/decay/rankings; sensitive if real code/data entered |
| `code-competition-context-v1` | Phase/clocks/waves/music policy/context audit |
| `code-tournament-preview-v1`, `code-tournament-demo-preview-v1` | Shared mock tournament vs isolated demo; do not seed production from either |
| `code-rules-preview-v1` | Draft and published mock documents |
| `code-arena:v1:*`, `code-arena:function:v2:*`, `code-arena:function:v3:*` | Legacy/full-body/unified drafts, deliberately preserved |
| `code-arena:mock-team:{team}:function:v3:*` | Per-team mock editor drafts; scope real local drafts to session/team/version without exposing other teams |
| `code-arena:challenges:v2`, `code-arena:mock-team:{team}:v1` | Local case status/attempts/results; replace score authority |
| `code-arena:mock-competition:v1` | Standalone fixture timeline, not official clock |
| `code-arena:workspace:v1` | Panel layout; may remain local preference |
| `code-participant-music-preferences-v1`, `code-champion-audio-v1` | Local mute/volume/preview audio settings; keep non-secret preference only |
| `code-team-logo-intro-v1` (sessionStorage) | Intro marker; tie to actual login-session lifecycle |
| `code-projector-mock-session` (sessionStorage) | Mock access only; replace, never trust |
| `code-vs-seen:{team}:{match}:{start}` (sessionStorage) | Per-tab VS seen marker; replace server delivery state |
| `code-result-seen:{team}:{match}:{commit}` (localStorage) | PLAYING/PENDING/COMPLETED or legacy `1`; replace durable server claims |
| `navigator.locks` (`code-result-claim:*`, score/expiry locks) | Same-origin/browser profile coordination only, secure-context dependent |
| `storage`, `pageshow`, visibility events | Local refresh/recovery only; not realtime across computers |
| `BroadcastChannel('code-championship-audio-owner')` | Same-browser audio ownership, not network sync |

Custom events `code-route-change`, `code-team-logout`,
`code-team-cinematic-audio` currently coordinate local UI. Do not expose them as
authoritative external commands. `localhost` vs `127.0.0.1`, different ports/
profiles/devices have different storage. `RulesOriginGate` redirects only a
fresh loopback Rules origin without saved data; never clears/moves old data.
Do not export browser profiles/storage into a public handover.

## 8. Functional API and data contract

**None of these domain APIs is implemented by this frontend or connected to it.**
The following operation names/paths are a proposed mapping, not a required
backend routing framework. `BACKEND_CONTRACTS.md` sections 10–12 have detailed
earlier catalogs; use the neutral rules here when they conflict.

| Capability | Required operations (example mapping) |
| --- | --- |
| Session | Login/logout/current session (`/api/auth/login`, `/logout`, `/session`); current role/team and recoverable session status |
| Bootstrap | Role-safe snapshot (`/api/snapshot`) with server time, revision, permissions and active context |
| Teams | Admin list/create/edit/delete-if-unreferenced, enable/disable, reset credential/revoke session/distribution; safe team profiles |
| Content | Admin challenge CRUD/import validation/import/publish batch/versioning; wave CRUD/order/unlock; team authorized directory/detail/starter/public tests |
| Rules | Admin draft read/save/preview/publish; TEAM published-only read |
| Phase One | Configure/start/pause/resume/end, unlock wave, confirm rankings/draw |
| Tournament | Config, seed, read bracket/stages/matches, start/pause/resume/end next/current stage, derive outcomes/placements |
| Sudden Death | Set duration/start challenge attempt/pause/resume; server accepts/settles/timeouts automatically |
| Scores | Read standings, ledger/adjustment history; reasoned global/match-scoped adjustment before closure with permission and audit |
| Execution | Run/create+read status; submit/create+read own history/status; ADMIN paged oversight/detail/source with filters |
| Presentations | Own pending list, exclusive visible-client claim, lease recovery and completion acknowledgment |
| Music | Read shared timeline/version/metadata; ADMIN global/team policy; no server control of local user volume |
| Projector | Read standings, confirmed leader/placements/readiness; no ceremony-control mutation |
| Lifecycle | Complete and explicit confirmed reset (preserve agreed definitions/configuration; no silent destructive sync) |

Suggested JSON success: `{data, serverTime, stateVersion}`; errors:
`{error:{code,message,details?}, serverTime, requestId?}` with suitable HTTP
status. Health currently has its separate liveness/readiness shape; do not treat
it as proof these envelopes/domain services are implemented.

Mutation request IDs are stable across network retries; same ID+same payload
returns original outcome, conflicting reuse errors. Use expected revision/
optimistic concurrency for admin edits and authoritative atomic persistence.
Do not replay uncertain destructive actions with a new key. Paginate large
submissions/ledger/history, keep source out of ordinary snapshots and audit.

Minimum DTO meanings (names may be mapped, semantics must remain):

Execution-specific fields/results in this table are display mapping examples,
not required external request/test schemas. Under the single exception, inspect
his formats/evaluation and preserve the Results presentation through adapters.
Competition associations/permissions/scoring/order remain mandatory.

| DTO | Fields needed by current UI / real integration |
| --- | --- |
| Session | account ID, role, own team/workstation summary, session state/expiry; no password/hash/token in display DTO |
| Team | id, name, exactly two members, emblem URL, workstation; separate account/connection/participation; server stats/rank/seed; music policy |
| Competition | id, phase, revision, settings, phase clock, waves, ranking-confirmed flag/version, published rules version |
| Clock | type/scope, durationMs, running/paused/ended, endsAt or remainingMs, matchStart/countdown anchor, paused accounting, serverTime |
| Wave | stable id, label, order, unlocked flag/time, authorized challenge summaries |
| Challenge | Safe projection mapped from inspected execution system plus immutable version ID, protected competition assignment/scoring/availability and actual language/limit capabilities |
| Tournament/stage | format/seeds, index, match IDs, challenge IDs, duration/countdown/starts/deadline, status/lifecycle/pending count |
| Match/outcome | id, stage, participant slots/source routing, match scores, tie/final state, winner/loser, confirmedAt, transfer/elimination/placement flags |
| Attempt | id, stage, challenge/version, match/participant mapping, duration/start/deadline/pause state, used challenges, per-match decisions |
| Submission | id/requestId, own team, challenge/version, phase/context, language/source (restricted), acceptance time/sequence, pending/settled state, verdict, score effect and metrics |
| Run result | runId/status, public test array `{input,expected,output,passed}`, sanitized stderr, duration/memory and units |
| Submit result | verdict, public test summaries/details, hidden aggregate `{passed,total}` only, total counts, sanitized diagnostics, metrics, finalizedAt |
| Score entry | id, dedupe link, scope/team/challenge/submission/match, type, signed amount, reason/actor/time; immutable append-only |
| Ranking | team ID, points, distinct solves, official incorrect count, last acceptance, provisional rank or frozen official rank/draw version |
| Presentation | id/kind/team/match, opponent/identity/scores/outcome, priority, timing/duration, state, lease ID/expiry, completion marker |
| Music | track ID/authorized URL, duration/loop, state, anchorPositionMs/anchorServerTime, revision, policy |
| Rule document | id/title/status/version/revision/publishedAt; ordered sections/regulations/configuration/visual publication status |
| Projector snapshot | official live ranking, confirmed leader or null, placements or null, ceremonyReady, minimal display identities |

Current Arena metrics consumers expect numeric `duration` in seconds and `memory`
in MB and call `toFixed`; map or render null metrics as unavailable, never fake
values. Local `runPublicTests` returns `{mode,verdict,stdout,stderr,tests,duration,
memory}`; submit returns `{verdict,stderr,publicTests,passed,total,duration,memory}`.
UI adapters must bridge asynchronous provider DTOs to these display contracts.

Permission/error codes to map explicitly: unauthenticated, forbidden,
session-active/revoked/disabled, invalid input, stale state, not eligible,
paused, closed, cooldown active (with retry time), submission in flight, pending
settlement, tie unresolved, attempt/challenge already used, judge unavailable,
rate limited and internal error. No fake success on network or persistence
failure. Accepted/pending is not the same as judged/settled/finalized.

## 9. Realtime synchronization and recovery

Transport can be WebSocket, SSE, another authenticated event service, or a
documented polling equivalent. No frontend Socket.IO dependency is assumed.
Subscribe by **server-authenticated role/team**, never a client-selected room.

| Logical event | Audience / behavior |
| --- | --- |
| sync required / phase or clock changed | Authorized clients; fetch role snapshot, adjust display clock |
| wave unlocked / challenge published / rules published | Authorized recipients; invalidate safe versioned projections |
| stage started/paused/resumed/ended | ADMIN + display data for PROJECTOR; only assigned teams get participation context |
| match intro | Its two teams only; opponent and countdown/presentation ID |
| stage settlement pending | ADMIN pending count/lifecycle; team-safe own pending status |
| match result finalized | Two participants: result delivery; ADMIN/PROJECTOR separate read-only outcome |
| tie required | Match participants + ADMIN; projector-safe status |
| Sudden Death started/paused/resumed/ended/resolved | Tied participants + authorized oversight only |
| submission accepted/updated / run updated | Own TEAM + ADMIN oversight; no other team's code/private details |
| standings updated / rankings confirmed / placements confirmed | Safe authorized projections, no secret jobs/tests |
| presentation created | Only recipient; fetch/claim durable queue |
| music timeline/policy changed | Shared timeline to TEAM clients; per-team policies scoped correctly |
| session revoked | Affected account; disconnect/redirect, stop participant audio |
| execution unavailable / submission reconciliation needed | Affected team/admin; no fabricated verdict/penalty |

Use event ID, scope/revision, committed timestamp and payload. Notify only after
durable commit (outbox or equivalent). At-least-once events are deduplicated.
For reconnect/version gap: preserve editor draft, bootstrap session, fetch a
fresh role snapshot, reconcile pending request IDs, fetch/claim presentations,
then apply newer buffered events. No implicit resubmission, new timer, new draw,
award, winner or completed cinematic.

Estimate server clock offset using measured request times, render countdown
locally from authoritative anchors and resync drift. Server owns due transitions
even when all browsers close. A global revision gap can reflect events hidden
from this role; agree per-scope revision or snapshot-resync semantics rather
than assume every recipient receives every global event. No cross-device
behavior is verified by the current same-browser mock tests.

## 10. Cinematics, music and projector

Reuse `BattleIntro`, `BattleVictory`, `PhaseLeaderReveal`, `ChampionReveal`,
`ChampionshipCard` and `ChampionshipPodium` unchanged visually.

- VS uses teamA/teamB identity, match/round, shared start/duration. Only assigned
  participants. Joining late follows the authoritative countdown; no replay
  should extend official access or timer.
- BattleVictory accepts winner side, scores, duration and defeat transfer/
  elimination wording. Trigger on durable result, including a Sudden Death
  result while unrelated attempts run. Do not infer elimination from any loss.
- Result queue: unseen persists until competition completion/reset; interrupted
  playback restarts, completed never repeats. One visible tab/device holds a
  recoverable exclusive lease. Ack completion only after animation callback;
  disconnect/hidden tab releases/expires claim, not marks completed. Older
  contract `seen/dismissed` acknowledgments must not bypass this rule.
- Current result implementation uses Web Locks and local PLAYING/COMPLETED.
  VS uses sessionStorage seen-on-start; neither is durable across devices.
  Legacy time-window helpers still exist. Replace authoritative delivery, not
  the cinematic artwork/timing engine.
- Participant soundtrack currently creates one looped `/audio/conan-theme.mp3`
  element across internal navigation; user mute/volume + global/team policy +
  cinematic pause combine. It resumes at **the same local paused position**.
  REQUIRED integration instead resumes affected participants at the **current
  shared server playback position** while others continue. Keep server timeline
  advancing, apply per-participant interruption, then seek using track duration/
  loop metadata and anchor. No drift/reconnect synchronization exists today.
- Projector's local ceremony steps: `opening -> third -> second -> champion ->
  podium -> closing`. Left/right only, no repeated held-key navigation, wait
  for `onStageReady`. Each scene holds. Closing is CASE CLOSED with both logos;
  fade music, no closing announcement. No remote scene/black/audio API.
- `ChampionReveal` is controlled by stage/replayToken and emits onStageReady/
  onComplete/onAudioController/onAudioStatus. Audio controller handles clip
  preloading, ducking, limiter, channel controls and visual-timing fallback when
  clips fail/autoplay is blocked. Unlock must occur on the actual presentation
  browser. BroadcastChannel only prevents competing local-tab audio.
- Mock projector subscribes to competition/teams/challenges, **not directly to
  tournamentAdapter**; tournament-only updates can leave placements stale until
  another render. Fix via real snapshot subscription during integration.
- Local prerecorded championship assets remain supplied files; no new audio or
  media was generated/replaced for this handover.

## 11. Audit reconciliation, known gaps and verification

### Documentation precedence and conflicts found

| Source / old claim | Audit resolution |
| --- | --- |
| PROJECT_SPEC / BACKEND_CONTRACTS mandate a backend stack and offline Linux topology | Superseded by independent backend/online hosting ownership. Functional safety/privacy remains; hosting/offline expectations require agreement, not a fixed vendor/stack |
| Older architecture mandates protected signatures/function harnesses | Current editor does this, but it is not mandatory under the single external execution exception; preserve its appearance |
| BACKEND_CONTRACTS heading says documentation-only/no infrastructure | Phase 01 was docs-only; local Phase 02 code exists but is uncommitted/unverified on a DB, not a GitHub dependency |
| Old PROGRESS says health-only/no persistence/old test counts | Historical chronological entries only; current shared mocks persist, local infra adds readiness, this audit has current test results |
| PROGRESS/feature READMEs describe AdminShell, `/preview/admin/*`, Broadcast Studio and manual results | Removed/unmounted or legacy compatibility methods; do not rebuild as production contracts |
| Teams README says in-memory, reload discards changes | Current DEV shared adapter persists LocalStorage; credentials are transient; no real session/auth |
| Projector README says leader `?demo=1` has mock winner and no tab persistence | Ceremony demo has mock placements; leader demo intentionally waits; shared adapters persist across same-origin tabs, not devices |
| Rules README says all timing/scoring/tie rules unresolved | Latest approved scopes/pause/tie order are specified; only configurable values/deployment/runtime questions remain |
| Spec permits other tournament sizes | Not implemented; actual bracket/schedule require 16 |
| Older spec requires six languages, function schemas and local default limits | Superseded by the actual external system; inspect/match its execution capabilities without changing competition rules |
| Stage can pause VS countdown per approved rule | `pauseStage()` rejects before matchStart and control gating follows that; implement approved behavior rather than copy mock restriction |
| Pause/music behavior considered complete by old tests | Tests verify local pause/resume and local position, NOT shared timeline or countdown pause |
| Manual confirmation controls absent per target | Legacy `confirmResult`, `MatchInspector canConfirm` and old TournamentControl remain; SharedBracket enables legacy branch for sessions without lifecycle. New shared sessions use automatic finalization |
| Score adjustment single owner | Current mock match adjustment in Bracket differs from Leaderboard-only owner; agree mapping, no duplicate admin system |
| Existing plain championship URL has mock winners | Plain page waits; DEV `?demo=1` supplies completed fictional placements |

The five main documents have current workflow notices and cross-references.
Historical detail is retained rather than erased. API paths/storage schema/
database/room/transaction examples in the older contract are design references,
not implemented services or forced technology choices.

### Other known limitations / pending work

- No real authentication, authorization, cross-device state, judge, durable job
  recovery, hidden-data boundary or real backend concurrency tests.
- DEV authoring stores full records including hidden tests/reference in the same
  origin's LocalStorage. A separate TEAM projection does not make this secure.
- Root mock scoring persistence has no multi-service transaction boundary;
  browser write rollback/locks are not a substitute for durable atomicity.
- Practice component is unrouted; `setPracticeEnabled`/`announce` are compatibility
  no-ops. Old practice/announcement claims do not establish a usable workflow.
- Development rebuild of 90 synthetic cases explicitly resets progress; isolate
  or disable it for production. Do not click it while auditing live local data.
- Shared mock's fictional initial scores/identities/credentials must not become
  official seed data. Missing orphan private records cannot be reconstructed
  from published projections.
- Large Arena bundle (~3 MB minified) remains. Optimize only with explicit
  follow-up scope, preserving lazy routes/editor behavior.
- Prior narrow-screen podium-label concern needs current manual verification.
  Auditorium listening, voice/music cue alignment, fullscreen, low-end devices,
  autoplay-denied/missing-media, reduced motion, keyboard behavior and complete
  ceremony arrows/backtracking/closing still need real-device acceptance.
- Production hosting must verify deep links, assets, auth guards, disabled demo
  paths/fixtures, secure transport/cookies, API-origin policy and error handling.
- Pending integration decisions: inspect the actual external execution mapping
  without prescribing it, workstation provisioning/revocation UX, runtime
  capabilities/limit/status mapping, music rights/loop/drift thresholds,
  alternate tournament formats, and online-hosting operations/offline needs.

### Verification run for this handover

The table below records the preceding audit. The final preservation task also
reran the 166 baseline root tests, seven separate audio tests and frontend lint/
build, and captured **58 real screenshots**, **316 protected file hashes** and
**48 runtime asset entries**. Read FRONTEND_PRESERVATION_BASELINE.md for exact
capture directories, retained failures/follow-ups and incomplete manual coverage.

| Command / scope | Actual result |
| --- | --- |
| Root `npm test` (current working copy) | **177 passed, 0 failed**; includes 11 uncommitted backend tests; frontend/mock correctness only |
| Frontend-focused baseline root files (exclude `backend-*`) | **166 passed, 0 failed**; reproducible without unfinished backend additions |
| `npm run lint --prefix frontend` | **Passed**, no reported warnings/errors |
| `npm run build:frontend` (equivalent frontend `npm run build`) | **Passed**, Vite 6.4.6, 3606 modules; large-chunk warning remains; largest sharedArena JS 3006.59 kB / gzip 784.27 kB |
| `npm run test:browser` | **16 passed, 0 failed**, ~290 s, existing localhost:3014; isolated Chrome contexts, no live profile reset |
| Separate `championAudio.test.js` | **7 passed, 0 failed**; root glob does not include this colocated test |
| Asset checks | All 48 local frontend public files tracked; all 12 configured ceremony recordings present; literal local references checked |
| Git/history hygiene | 21 reachable commits inspected; only historical env-path hit `.env.example`; no high-signal token/private-key/credential-URL patterns found; not a guarantee of exhaustive secret detection |

Browser regressions cover preparation/navigation, Phase One expiry/frozen
rankings, shared duration, stage expiry/early closure, ordered settlement,
automatic outcomes/ties, Sudden Death immediate delivery, recipient targeting,
interrupted/completed presentation recovery and local music continuity across
Rules. Tests execute deterministic mocks, NOT real contestant code. Manual full
championship ceremony/production auth/backend interoperability remain unverified.

## 12. Assets, missing files and safe public/private handover

### Runtime assets already in the Git checkpoint

- All **48 files in `frontend/public/`** are tracked: 13 audio files, six font/
  license files and 29 images. All 12 ceremony clip URLs resolved locally.
- Runtime participant music: `frontend/public/audio/conan-theme.mp3`.
- Ceremony: `frontend/public/audio/championship/announcer/` (nine clips,
  `ceremony-intro`, third/second place+celebration, champion build-up/
  announcement/impact/celebration) and `music/` (`bronze`, `silver`, `champion`).
- Images: battle crests, Cipher Works emblem, deck, hero, login and Mobius
  artwork. Branding SVGs in `frontend/src/assets/` are tracked, including the
  deliberately doubled filename `logos/cdec-logo-white.svg.svg`.
- Fonts: Inter, Barlow Condensed, JetBrains Mono and included licenses.
- Root `public/` contains original source copies; **Vite serves
  `frontend/public/`, not root `public/`**. Doubled source extensions must not
  be copied into runtime URLs blindly.
- Optional championship effect hooks are null; no effect recording is missing
  accidentally. Do not fabricate/fetch music/effects to fill them.
- Generic `/preview/hero` uses `framerusercontent.com` images; generic
  leaderboard demo uses `cdn.21st.dev` avatars. Mobius credits link externally.
  These legacy visual references are not backend APIs; verify availability/
  licensing if those previews must work without internet.

**No required local frontend runtime asset was found missing from the tracked
checkpoint.** This is based on filesystem/index/reference inspection, not a new
download of every GitHub blob or a full network crawl.

### Files present locally but absent from the pushed baseline

| File/category | Handling |
| --- | --- |
| This handover, inventory, locally untracked BACKEND_CONTRACTS and modified docs | Proposed reviewed documentation handover, not yet on GitHub |
| `docs/test-stage-1-knockout-challenges.json` | **Exclude public commit.** Local import has 10 challenges with hidden tests and reference solutions. Owner-approved encrypted/private transfer only |
| `public/audio/conan-theme.mp3.mp3` | Untracked original source copy; runtime single-extension copy already tracked. No runtime dependency on this extra file; transfer only if needed and authorized |
| `backend/.env` and any real credentials/keys/account exports | **Never public.** Re-provision secrets through a secure channel; do not paste contents in docs |
| Browser-local authoring records/submissions/drafts/roster/rules | Not in Git. May contain private competition data; export only with explicit owner approval over private channel, never a full browser profile |
| Backend Phase 02 files, `.env.example`, `compose.yaml`, `tests/backend-*.test.js` | Local unfinished prior work; not necessary for the receiving developer's stack; preserve and exclude from frontend handover commit |
| `frontend/dist/`, node_modules, generated Prisma client/logs | Generated/local outputs, not source deliverables |

Hardcoded demonstration passwords already exist in public frontend source and
bundled previews. They are intentionally fictional, not actual competition
credentials; their existence must not be mistaken for secure login. Synthetic
`addOne` reference/hidden-test fixtures also already exist in source/unit/browser
tests. Those are public educational fixtures, **not secret official problems**.
The earlier blanket statement that committed files contain no hidden/reference
data was too broad. Never reuse those fixtures as private competition content.
No known real credentials were identified by this audit's pattern checks;
rotate/revoke any real secret if later discovered rather than merely deleting
its current file. Asset authorization has not been verified; being in Git is not
evidence of a license. At the owner's direction, unresolved licensing concerns
are informational warnings only and do not block this complete handover.

### Owner-approved public commit allowlist

Documentation and preservation evidence only (the final exact list is
`docs/FRONTEND_PUBLIC_ALLOWLIST.txt`):
`CLAUDE.md`, `docs/FRONTEND_PRESERVATION_BASELINE.md`,
`docs/baseline/capture.mjs`, the baseline manifest/runtime inventory and reviewed
real screenshot files, plus
`docs/FRONTEND_HANDOVER.md`, `docs/FRONTEND_INVENTORY.md`,
`docs/PROJECT_SPEC.md`, `docs/ARCHITECTURE.md`, `docs/BACKEND_CONTRACTS.md`,
`docs/ROADMAP.md`, `docs/PROGRESS.md`, `README.md`, `docs/installation.md`,
`AGENTS.md`, and corrected feature READMEs for admin, teams, projector, protocol.
Review complete diffs because these documents include prior uncommitted work.
No new runtime asset or frontend source change is needed for this handover.

Use explicit file paths, **never `git add .` / `git add -A`**. Do not include
private imports/audio source copies, environment files, unfinished backend/
Compose/test changes or line-ending-only frontend config. The owner has authorized
the final 82-file handover commit/tag/push. Recheck repository visibility, staged diff,
credential patterns and any newly added content at that time.

## 13. Receiving Claude Code instructions and acceptance checklist

Start your integration session with:

> Read CLAUDE.md, AGENTS.md, docs/FRONTEND_HANDOVER.md,
> docs/FRONTEND_INVENTORY.md and docs/FRONTEND_PRESERVATION_BASELINE.md.
> The approved frontend is authoritative; backend adapts. Preserve all protected
> presentation, controls and approved competition behavior. You own backend
> technology and online deployment choices; historical infrastructure is optional.
> Inspect Git state first and do not discard local work. Do not expose private
> problems, hidden tests, reference solutions or credentials. Propose adapter
> mapping and contract differences before editing. Inspect your actual execution
> implementation first; it alone governs the narrow execution exception, with
> no assumption of function judging or stdin/stdout. Use a separate integration
> branch and genuine before/after evidence. Ask the frontend owner before any
> unavoidable change outside execution/connectivity boundaries. Do not add manual winner/
> result/placement/projector controls or recreate retired Admin pages.

Recommended sequence (implementation belongs to receiving developer):

1. Establish a clean integration branch/workspace from the approved frontend
   checkpoint plus separately approved handover docs. Record baseline test
   counts and source/asset hashes; isolate unfinished local backend work.
2. Agree auth/session, API origin/envelopes, public/private DTOs, error codes,
   event/revision model, clocks and hosting contracts; inspect the actual
   external execution API and document only the necessary Arena mapping.
   Preserve names through mapping rather than rewriting presentation components.
3. Replace current role/team selectors with authenticated bootstrap; add real
   async service/cache interfaces and user-visible pending/error states.
4. Integrate safe read paths (rules/roster/directory/ranking/bracket/projector),
   then authorized administrative mutations and durable versioned content.
5. Integrate lifecycle/timers/settlement ledger/ranking/seeding and exact bracket;
   real external judging with stable version inputs and idempotent recovery;
   Sudden Death ordering. No simulator fallback for backend failures.
6. Replace local delivery authority and music timeline, retain cinematic
   components. Bind projector to official read-only data with local keyboard/
   audio ownership unchanged. Never make presentation completion gate matches.
7. Carefully replace DEV fail-closed placeholders with authenticated production
   routes; isolate demo URLs/test-rebuild controls without deleting visual
   development harnesses or enabling them for contestants.
8. Run unit/browser regressions plus new provider/contract/security tests.
   Keep current mock tests as visual/behavior baselines, but do not treat
   implementation-specific local keys/locks as the production contract.
9. Validate a clean-clone build/deep links/assets and real multi-device rollout.
   Review public bundle for credentials/private content; test revocation,
   duplicate logins/retries, clock skew, network loss, restart, pending jobs,
   competing first solves, stage barriers, ties, hidden-tab claims and music drift.
10. Verify visual/functional equivalence on the separate branch before merge.
    Obtain owner acceptance for manual ceremony/audio and deployment; document
    unresolved choices and changed contracts. No silent rule changes.

Integration acceptance: all three roles enforce permissions server-side;
no secret authoring data in TEAM/PROJECTOR responses or bundles; accepted work
survives timeout/pause/reconnect/restart exactly once; scores/timers/bracket/
presentations stay consistent across devices; no new UI regressions; real judge
and runtime support verified; full ceremony acceptance completed. Asset rights
remain an unverified informational concern, not a blocker for this handover.
