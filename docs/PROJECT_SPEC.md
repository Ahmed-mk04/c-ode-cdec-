# C-ODE authoritative project specification

Updated 2026-12-23. The requirements below supersede conflicting earlier
specifications. They are **planned requirements unless implementation is
explicitly verified** in `ARCHITECTURE.md` and `PROGRESS.md`. Preview fixtures,
timers, scoring calculations, and publication labels are not authoritative.

## Product and authentication

C-ODE is one unified platform with three roles: **ADMIN**, **TEAM**, and **PROJECTOR**, with
server-side role enforcement and separate administrator and projector
authentication. There is no public registration. Administrators create team
accounts and passwords. Each team has exactly two members, one shared account,
one assigned computer, and at most one active session. An administrator can
reset or terminate sessions. Contestants cannot edit their team identity.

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
  examples, constraints, reference solutions, function signatures and tests.
  Import requires preview, validation, editing and confirmation before
  publishing. Phase 01 selects versioned JSON for bulk import. The language
  registry targets C, C++, Python 3, Java, JavaScript, TypeScript, C#, Go,
  Rust, Kotlin, Swift, Ruby, PHP, Dart, Scala, Racket, Erlang, Elixir, Haskell
  and OCaml; actual judging support remains pending.
- Generate language-specific starter code automatically. Difficulty levels
  are configurable. Challenges are organized into unlockable waves; previously
  unlocked challenges remain available during the active phase.
- Challenge and test-case management form one module. There is **no hint
  system anywhere**. Never send reference solutions or hidden tests to
  contestant clients.

## Coding Arena

- Replace stdin/stdout judging with function-based judging inspired by
  LeetCode. Protect required signatures and generated structure while
  permitting function-body edits and allowed helpers/imports. Pass typed
  arguments automatically, evaluate return values and generate
  language-specific execution harnesses.
- Show examples vertically as Input, Output and Explanation, and display
  challenge difficulty. Preserve independent code drafts per challenge and
  language.
- Run automatically executes all public tests without penalties. Submit
  evaluates public and hidden tests. Public results show input, actual output,
  expected output and pass/fail; hidden inputs, outputs and individual results
  are never exposed. Support suitable comparators for multiple valid answers.
  Remove manual custom input and hints.

## Scoring

- Each challenge has configurable initial points, decay interval, decay amount
  and minimum points. No decay occurs before its first accepted submission.
  The first successful team receives full points and starts that challenge's
  independent global decay timer; subsequent teams receive the current value.
  Opening, skipping or failing a challenge does not start decay. Previously
  earned points remain unchanged, and a team receives challenge points only
  once per applicable scoring phase.
- Deduct wrong-submission penalties from the team total, never from the
  challenge value; negative totals are allowed and repeated wrong submissions
  incur repeated penalties. Wrong Answer, Compilation Error, Runtime Error,
  Time Limit Exceeded and Memory Limit Exceeded incur penalties. Internal
  server/infrastructure errors do not. Run and practice never affect official
  scores.
- Enforce a three-second server-side submission cooldown; prevent new
  submissions while the team's prior submission is being judged. Use
  idempotency protection against duplicate network requests and penalties.
  Allow administrator score adjustments only with a mandatory reason and
  audit history. All scoring amounts remain configurable.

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
   time. At the deadline, new official Run and Submit requests and wave
   unlocking close. Submissions accepted for judging before the deadline
   finish once, with earned scores and records retained. Rankings cannot be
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
 confirmed ADMIN End Stage action. Pause/Resume preserves the remaining time.
 New official Run and Submit requests close at the deadline; submissions
 received before the deadline finish judging once and retain their scores and
 records. ADMIN cannot confirm any match result in that stage while eligible
 judging remains pending. Expiry neither decides match winners nor advances
 another stage. Starting a
stage affects only its assigned teams; unrelated
waiting, qualified, awaiting-final, eliminated and finished teams remain
unaffected. VS animations, countdowns, match challenge access, victory, defeat
and elimination events are delivered only to the relevant teams. Validate all
participants and prior results before starting a stage. Confirm every match result before advancing;
the Losers Final must finish and be confirmed before the Winners Final, which
is the last competitive match. First and second place come from the Winners
Final winner and runner-up; third place goes to the Losers Final winner. Launch
the final championship ceremony only after all three placements are confirmed.
Maintain individual match monitoring and result confirmation.
The shared Bracket owns seeding, bracket inspection, stage duration and
match-result confirmation. Challenges Management owns challenge assignments:
Phase One challenges belong to waves and Knockout challenges belong to tournament
stages. The bracket displays assigned challenges read-only. Competition Control owns
official lifecycle operations, including starting, pausing, resuming and ending
competition stages. Presentation playback is local to the projector computer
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
- Contestant pages eventually provide persistent Conan-themed background
  music using a locally supplied, authorized asset. Administrators can mute
  all contestant devices or individual devices; contestants can locally mute
  or adjust volume, subject to overriding administrator-forced mute. Contestant
  background music and projector ceremony audio are independent. Respect
  browser autoplay restrictions. Asset availability and authorization must be
  verified; no such integration is assumed to exist.

## Administrative ownership

- **Competition Control:** official lifecycle operations.
- **Shared challenge directory and editor:** challenges, wave and tournament-stage assignments and
  per-challenge scoring, including challenge/test administration and import.
- **Shared Leaderboard:** score adjustments and adjustment history.
- **Shared Bracket:** tournament configuration and match-result confirmation.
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

The backend must own persistent data, authoritative competition state, timers,
scores, permissions and challenge availability, and synchronize authorized
administrator, contestant and projector clients in real time. Secure isolated
code execution requires resource limits; hidden tests and reference solutions
must never reach contestant clients. Preserve auditable score transactions and
submission history. Test concurrent submissions and first-solve races.
Client-side mock behavior and filtering are not security boundaries.

## Direct Sudden Death (approved)

Tied knockout matches go directly to Sudden Death; there is no Extra Time.
ADMIN Arena owns the dedicated Sudden Death challenge category, using the
existing challenge editor and version 1 JSON import (`phase: "sudden-death"`).
Competition Control owns the duration (default 5 minutes) and contextual Start,
Pause and Resume actions. Start all unresolved tied matches simultaneously with
one shared dedicated challenge per attempt, available only to their participants.
There are no point rewards, penalties or decay. Preserve original match scores.

The first valid Accepted request wins according to official acceptance order,
not judgment completion order. Settle earlier pending requests for that match
before committing exactly once through the existing bracket lifecycle and
participant presentations. Other tied matches continue independently. On timeout,
settle pending work first; unresolved matches require ADMIN to start another
attempt with a different challenge. Never choose a random winner. Block the next
stage until all ties resolve. Attempts, timers and decisions must survive refresh.
Show SUDDEN DEATH REQUIRED in Bracket and SUDDEN DEATH on the match scoreboard.
The current browser-local implementation and simulated judge are not backend
authority, secure access control, or real code execution.

## Pending configuration decisions

Do not invent final values or infer them from previews: executable language
availability and versions; phase and match durations; exact scoring
amounts; regular-stage pause and timer behavior; and knockout scoring.
Matches within the same stage start together; timing policy beyond that
approved constraint remains unresolved. Detailed fair-play
restrictions/penalties and competition duration also require confirmation.
