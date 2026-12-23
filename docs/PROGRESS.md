# Development checkpoint

Updated 2026-12-23. Check `git status` and `git log` before continuing.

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

Competition Control now provides the complete lifecycle inside unified Settings:
Open Waiting Room, Play Opening, Start Phase One, End Phase One, Start Stage,
End Stage and Finish Competition. Actions follow the current mock phase; the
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
  workflows. The backend only exposes its health endpoint.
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
