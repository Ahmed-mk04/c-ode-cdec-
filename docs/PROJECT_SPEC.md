# C-ODE authoritative project specification

## Current ownership and handover (2026-12-24)

**Final preservation decision:** root `CLAUDE.md` supersedes older execution
proposals. Approved frontend presentation/routes/components/controls, animation/
audio, role experience and competition behavior are protected. Backend adapts.
Only necessary connectivity changes are permitted outside the single exception;
any other unavoidable change requires explicit owner approval beforehand.

**Single execution exception:** the external developer's existing judging system
is authoritative for submission/solution format, starter conventions,
compilation/execution, tests/evaluation, supported languages, judge and execution
DTOs. Inspect it first; assume neither functions nor stdin/stdout. Adapt only
technically necessary Arena functionality while preserving layout/editor/
controls and Run/Submit/Results presentation. Competition rules do not change.
Use a separate integration branch and require visual/functional equivalence
before merge; see `FRONTEND_PRESERVATION_BASELINE.md`.

Start with [FRONTEND_HANDOVER.md](FRONTEND_HANDOVER.md) and its source inventory
for audited implementation status and integration gaps. Another developer owns
backend implementation and online hosting independently. Earlier Node/Express/
PostgreSQL/Prisma/Socket.IO/Judge0/Compose/Nginx selections and offline-only LAN
deployment plans are historical proposals, **not mandatory technology choices**.
Preserve the functional competition, security/privacy and visual requirements
below. Execution-provider references mean an equivalently secure isolated judge,
not a required product. Reconcile hosting/offline availability with the owner.
Do not treat local uncommitted Phase 02 infrastructure as part of the pushed
frontend baseline or as a prerequisite for frontend integration.

Updated 2026-12-24. The requirements below supersede conflicting earlier
specifications. They are **planned requirements unless implementation is
explicitly verified** in `ARCHITECTURE.md` and `PROGRESS.md`. Preview fixtures,
timers, scoring calculations, and publication labels are not authoritative.
Backend Phase 01 defines the detailed API, Socket.IO, state-ownership and
transaction contracts in `BACKEND_CONTRACTS.md`. Backend Phase 02 approves the
clarifications recorded below and implements only the infrastructure foundation
(environment validation, PostgreSQL/Prisma connectivity, health/readiness,
structured logging, Docker Compose infrastructure and migration/database test
workflow); authentication, judging, scoring, tournament services and frontend
integration remain unimplemented.

## Product and authentication

C-ODE is one unified platform with three roles: **ADMIN**, **TEAM**, and **PROJECTOR**, with
server-side role enforcement and separate administrator and projector
authentication. There is no public registration. Administrators create team
accounts and passwords. Each team has exactly two members, one shared account,
one assigned computer, and at most one active session. Each ADMIN and each
PROJECTOR account also has at most one active session; competing logins are
rejected. Transient disconnects do not revoke the session, so authorized teams
(and other roles) reconnect without unnecessary login. There is no fixed
IP/MAC binding. An administrator can reset or terminate sessions. Contestants
cannot edit their team identity.

The existing dark navy/teal investigation identity, yellow accents, approved
visual designs, local assets, cinematics and projector audio must be preserved.
ADMIN and TEAM share approved pages, components and data wherever practical.
Authorized administrative editing controls belong in the relevant shared
page; retain dedicated contexts only for genuinely administrative operations.
Each administrative operation has exactly one logical owner. PROJECTOR remains
an independent local presentation experience.

## Navigation and participation permissions

- Participants may navigate authorized pages throughout the competition.
  Waiting, qualified, awaiting-final, eliminated and finished teams retain
  access to authorized informational pages. Competition state controls
  participation permissions, not permanent navigation or blanket page access.
- Official Run and Submit require the team's eligibility and active competition
  or match context. Practice is separate from official activity and must not
  affect official submissions, scores, or participation state. All permission
  checks must be enforced by the backend.

## Challenges and tests

- Administrators can manually create challenges and bulk-import statements,
  examples, constraints, private reference material and tests. Preserve preview,
  validation/editing/confirmation, JSON import experience and competition
  assignments; adapt execution-specific fields to the inspected external system.
  The current twenty-language registry, three-language Arena and earlier
  six-language plan describe historical capabilities/proposals, not mandatory
  external judge languages.
- Supply starters using the external system's conventions while preserving
  the editor experience. Difficulty levels
  are configurable. Challenges are organized into unlockable waves; previously
  unlocked challenges remain available during the active phase.
- Challenge and test-case management form one module. There is **no hint
  system anywhere**. Never send reference solutions or hidden tests to
  contestant clients.

## Coding Arena

- Preserve Arena design/layout/editor/controls and Run/Submit/Results experience.
  Submission format, solution writing, signature/parameter constraints,
  execution conventions/tests and languages follow the inspected external
  system under the single exception; no function harness, stdin/stdout or
  particular execution provider is prescribed.
- Document the external system's limit conventions and capabilities. Earlier
  2 s CPU/5 s wall/256 MB/30 s compile/64 KB limits are historical proposals,
  not authorization to replace his execution implementation. Secure isolation,
  resource limiting and private data protection remain necessary.
- Show examples vertically as Input, Output and Explanation, and display
  challenge difficulty. Preserve independent code drafts per challenge and
  language.
- Run automatically executes all public tests without penalties. Submit
  evaluates public and hidden tests. Public results show input, actual output,
  expected output and pass/fail; hidden inputs, outputs and individual results
   are never exposed. Evaluation conventions follow the inspected external judge.
  No hint system; technically necessary execution-input adaptation is within the
  exception, not permission to redesign the Arena.

## Scoring

- Each challenge has configurable initial points, decay interval, decay amount
  and minimum points. No decay occurs before its first accepted submission.
  Phase One decay is global per challenge: the first successful team receives
  full points and starts that challenge's independent global decay timer;
  subsequent teams receive the current value. Knockout decay and scores are
  match-scoped, with each match/challenge using its own decay clock and match
  score. Opening, skipping or failing a challenge does not start decay.
  Previously earned points remain unchanged, and a team receives challenge
  points only once per applicable scoring scope. Sudden Death has no points,
  penalties or decay.
- Deduct wrong-submission penalties from the Phase One team total, never from
  the challenge value; in knockout, penalties are charged to the match-scoped
  score. Negative totals are allowed and repeated wrong submissions incur
  repeated penalties. Wrong Answer, Compilation Error, Runtime Error, Time
  Limit Exceeded and Memory Limit Exceeded incur penalties. Internal
  server/infrastructure errors do not. Run and practice never affect official
  scores.
- Enforce a three-second server-side submission cooldown; prevent new
  submissions while the team's prior submission is being judged. Use
  idempotency protection against duplicate network requests and penalties.
  Allow administrator score adjustments only with a mandatory reason and
  audit history. All competition durations and challenge scoring values remain
  configurable through their existing admin controls; no preview value is an
  official default.
- While paused, freeze VS countdowns, competition timers, decay and Sudden
  Death timers. Reject new Run and Submit requests while paused; previously
  accepted submissions continue judging, and active cinematics continue
  playing. Resume continues from the remaining time and current shared state.

## Competition lifecycle and independent state

Model global competition state, tournament stage state, individual match state,
and individual team participation state as distinct concepts. A team may be
actively competing, waiting for its next stage, awaiting the final, eliminated,
or finished independently of other teams. Preserve the existing approved
tournament structure and scoring rules.

1. Administrators prepare teams, challenges, settings and rules.
2. Enabled teams may log in during Preparation and enter the contextual
   pre-competition Waiting Room, with permitted TEAM navigation available.
   Official challenges, Run, Submit and scoring remain locked.
3. The existing per-login-session logo intro remains automatic; the future
   PROJECTOR opening film is independent of competition transitions.
4. ADMIN uses the single Start Phase One action directly from Preparation.
   The shared countdown starts and the first configured wave unlocks.
5. Administrators unlock additional challenge waves.
6. Phase One ends automatically at its configured shared deadline, or early
   through the existing confirmed ADMIN End Phase One action. ADMIN may set
   hours and minutes before start only; pause/resume preserves the remaining
   time and freezes the Phase One timer, VS countdowns, decay and Sudden Death
   timers while rejecting new Run/Submit requests (accepted submissions keep
   judging and active cinematics keep playing). At the deadline, new official
   Run and Submit requests and wave unlocking close. Submissions accepted for
   judging before the deadline finish once, with earned scores and records
   retained. Rankings cannot be
   confirmed while eligible submissions remain pending.
7. ADMIN reviews and confirms Phase One rankings; only then may PROJECTOR
   display the Phase One Leader Reveal. Neither expiry nor confirmation
   automatically starts the knockout tournament.
   Official Phase One ranking breaks ties in order: higher total points,
   more distinct solved challenges, fewer official incorrect submissions,
   earlier last accepted submission in Phase One, then an auditable equal-chance
   random draw for teams still completely tied. Free Run attempts are not
   incorrect submissions. Missing acceptance times tie consistently. The
   confirmed order and draw are frozen for bracket seeding; provisional ties
   are not assigned an official draw order.
8. Seed the knockout tournament from Phase One rankings.
9. Prepare each match.
10. Play the VS Battle Intro.
11. Start official match timing after the cinematic countdown.
12. Display Victory and Elimination animations.
13. Continue knockout rounds and the third-place placement.
14. Reveal third place, second place and champion.
15. Display the final podium and close the competition.

For the approved 16-team, 28-match bracket, preserve its existing qualification
paths and synchronize matches in seven sequential stages: (1) Winners Round of
16, eight matches; (2) Winners Quarterfinals and Losers Round 1, eight matches;
(3) Winners Semifinals and Losers Round 2, six matches; (4) Losers Round 3,
two matches; (5) Losers Round 4, two matches; (6) Losers Final, one match;
and (7) Winners Final, one match. All matches assigned to the same stage start
 together and use the configured stage countdown, challenge set, duration and
 match timing. The official shared stage clock starts after the VS countdown.
 It ends automatically at the shared deadline, or early via the existing
 confirmed ADMIN End Stage action. Pause/Resume preserves the remaining time,
 freezes the VS countdown, stage timer, match-scoped decay and any Sudden Death
 timer, rejects new Run/Submit requests while paused, lets previously accepted
 submissions continue judging and leaves active cinematics playing.
 New official Run and Submit requests close at the deadline; submissions
 received before the deadline finish judging once and retain their scores and
 records. Completed stages with eligible judging pending cannot finalize match
 results; finalization waits for settlement and never requires or permits
 manual match-result confirmation. Expiry neither decides match winners nor
 advances another stage. Starting a
stage affects only its assigned teams; unrelated
waiting, qualified, awaiting-final, eliminated and finished teams remain
unaffected. At every knockout stage, each assigned match delivers a targeted
VS Battle Intro to its two teams only, showing the actual opponent and the
synchronized server countdown. VS animations, countdowns, match challenge
access, automatic result finalization, victory, defeat and elimination events
are delivered only to the relevant teams. Validate all
participants and prior results before starting a stage. Once a stage closes
and all accepted submissions settle, the backend automatically computes and
finalizes every non-tied match result from official match-scoped records; no
manual result confirmation control, score-entry dialog or endpoint exists.
Tied matches are marked `SUDDEN DEATH REQUIRED` and do not advance a team. The
existing BattleVictory cinematic is delivered immediately to both participants
after a match result is officially finalized, without waiting for unrelated
matches or manual confirmation. The Losers Final must finalize before the
Winners Final, which is the last competitive match. First and second place come
from the Winners Final winner and runner-up; third place goes to the Losers
Final winner. Launch the final championship ceremony only after all three
placements are confirmed. Maintain individual match monitoring and automatic
result finalization.
The shared Bracket owns tournament configuration, seeding display, bracket
inspection and read-only automatic match results and tie state; manual
match-result confirmation is not part of the target interface. Challenges
Management owns challenge assignments: Phase One challenges belong to waves
and Knockout challenges belong to tournament stages. The bracket displays
assigned challenges read-only. Competition Control owns shared knockout round
duration and all official lifecycle operations, including starting, pausing,
resuming and ending competition stages and contextual Sudden Death controls.
Presentation playback is local to the projector computer
and must never start, stop, or modify competition timers, results or team
participation.

Other tournament sizes remain configurable; this 16-team schedule must not be
treated as a universal format or as conventional double elimination. The Waiting Room
does not mean the website is offline. Competition pause and connection loss
are distinct. Restore authoritative state after refresh or reconnection, and
do not start a match timer while waiting or during the VS introduction.

## Projector and audio

- The projector computer uses a dedicated read-only account with exactly three
  local pages: Live Ranking, Phase One Leader and Championship Ceremony.
  Reuse approved cinematics and confirmed results. The six ceremony stages
  advance or go back only with the right and left arrow keys; each holds until
  manually changed. After the podium, CASE CLOSED holds with both logos; fade
  the championship music on entry without a closing announcement. Preserve
  ceremony music, announcer and audio transitions.
  There is no remote administrator presentation control.
- Contestant pages provide persistent Conan-themed background music using a
  locally supplied, authorized asset. All participant PCs follow a shared
  server playback timeline, including reconnect and recovery after a
  participant cinematic. Cinematics interrupt music only for affected
  participants; they resume at the current shared playback position when the
  cinematic ends. Administrators can mute all contestant devices or individual
  devices; contestants can locally mute or adjust volume, subject to overriding
  administrator-forced mute. Contestant background music and projector
  ceremony audio are independent. Respect browser autoplay restrictions. Asset
  availability, version and authorization must be verified before official
  use.

## Administrative ownership

- **Competition Control:** official lifecycle operations.
- **Shared challenge directory and editor:** challenges, wave and tournament-stage assignments and
  per-challenge scoring, including challenge/test administration and import.
- **Shared Leaderboard:** score adjustments and adjustment history.
- **Shared Bracket:** tournament configuration, seeding display, bracket
  inspection and read-only automatic match results and tie state. It contains
  no manual match-result confirmation or score-entry control.
- **Shared Rules:** editing and publication, including existing draft,
  preview and ordering requirements; contestants see only published rules.
- **Teams administration:** accounts, members, workstations and sessions.
- **Submissions:** oversight.
- Administrative audit history remains internal infrastructure attached to the
  operation that produced it; it is not a separate operator-facing module.

The unified Settings surface contains exactly Competition Control, Teams
Management and Submissions. Challenge and Wave Management belongs to the shared
Arena/Case Directory, Tournament Management to the shared Bracket, manual score
adjustments and Adjustment History to the shared Leaderboard, and Rules
Management to the shared Rules page. Do not introduce standalone scoring, wave,
settings, activity-log or projector-control pages.

## Backend, security and validation

The receiving developer chooses the backend stack, execution service and online
hosting. The prior offline LAN stack remains an optional historical proposal.
Execution workers and private datastores must remain isolated from contestant
access; frontend clients must never contact the judge provider directly or
receive its credentials. Hosting choices do not relax these functional boundaries.

The backend must own persistent data, authoritative competition state, timers,
scoring, submission ordering, permissions and challenge availability, and
synchronize authorized administrator, contestant and projector clients in real
time. It automatically finalizes knockout match results after stage closure and
settlement, and exposes no manual match-result confirmation, placement override
or Sudden Death winner-selection endpoint. The projector receives read-only
official data while its ceremony controls remain local. Secure isolated
code execution follows the external implementation with secure isolation and
resource limits. Hidden tests/private expected values/reference solutions must
never leak to TEAM/PROJECTOR clients, public logs/bundles or handover artifacts;
private judging services may handle data required by their inspected evaluation
architecture. Preserve auditable score transactions and
submission history. Test concurrent submissions and first-solve races.
Client-side mock behavior, browser locks and filtering are not security
boundaries. Initialize a fresh PostgreSQL database; preserve existing
browser-local development data untouched, and retain approved configuration and
JSON challenge import. Unseen result presentations persist until competition
completion or reset; interrupted playback restarts and completed playback never
repeats. There are no additional administrative presentation controls. Detailed
API, Socket.IO, ownership and transaction contracts are in
`BACKEND_CONTRACTS.md`.

## Direct Sudden Death (approved)

Tied knockout matches go directly to Sudden Death; there is no Extra Time.
ADMIN Arena owns the dedicated Sudden Death challenge category, using the
existing challenge editor and version 1 JSON import (`phase: "sudden-death"`).
Competition Control owns the configurable duration through the existing admin
control and contextual Start, Pause and Resume actions. Starting a second attempt requires a different challenge. Start all unresolved tied matches simultaneously with
one shared dedicated challenge per attempt, available only to their participants.
There are no point rewards, penalties or decay. Preserve original match scores.
Pausing freezes the Sudden Death timer and VS countdown, rejects new Run/Submit
requests, lets accepted submissions continue judging and leaves active
cinematics playing.

The first valid Accepted request wins according to official acceptance order,
not judgment completion order. Settle earlier pending requests for that match
before committing exactly once through the existing bracket lifecycle and
participant presentations; finalization is automatic, with no manual result
confirmation or winner selection. Other tied matches continue independently. On timeout,
settle pending work first; unresolved matches require ADMIN to start another
attempt with a different challenge. Never choose a random winner. Block the next
stage until all ties resolve. Attempts, timers and decisions must survive refresh.
Show SUDDEN DEATH REQUIRED in Bracket and SUDDEN DEATH on the match scoreboard.
The current browser-local implementation and simulated judge are not backend
authority, secure access control, or real code execution.

## Remaining decisions requiring approval

Approved Phase 02 competition decisions (configurable
durations/scoring, decay/score scope, pause behavior, music interruption
semantics, single-session accounts/reconnection without IP/MAC binding,
fresh official data/preserved browser-local data, and
presentation retention) are recorded above and in `BACKEND_CONTRACTS.md`
section 16.

Do not invent values or assume implementation for the remaining items:
the actual external execution interface and necessary Arena mapping (without
prescribing languages, architecture or test format); how the authorized assigned
workstation is identified at team login without fixed IP/MAC binding; final
Conan asset authorization/version, loop metadata and client drift threshold;
and online hosting, hostname/TLS trust, backup/restore, any retained offline
availability requirements and secret provisioning.
Specific fair-play restrictions/penalties beyond the approved rules also
require confirmation. See `BACKEND_CONTRACTS.md` section 16 for the current
list.
