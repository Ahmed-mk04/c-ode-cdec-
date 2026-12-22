# C-ODE authoritative project specification

Updated 2026-12-22. The requirements below supersede conflicting earlier
specifications. They are **planned requirements unless implementation is
explicitly verified** in `ARCHITECTURE.md` and `PROGRESS.md`. Preview fixtures,
timers, scoring calculations, and publication labels are not authoritative.

## Product and authentication

C-ODE has three separate roles: **ADMIN**, **TEAM**, and **PROJECTOR**, with
server-side role enforcement and separate administrator and projector
authentication. There is no public registration. Administrators create team
accounts and passwords. Each team has exactly two members, one shared account,
one assigned computer, and at most one active session. An administrator can
reset or terminate sessions. Contestants cannot edit their team identity.

The existing dark navy/teal investigation identity, yellow accents, approved
visual designs, local assets, cinematics and projector audio must be preserved.
The contestant, administration, and projector experiences remain distinct.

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

## Competition lifecycle

1. Administrators prepare teams, challenges, settings and rules.
2. Teams authenticate and enter the Waiting Room.
3. An administrator triggers the cinematic opening.
4. Phase One begins: investigation challenges and global ranking.
5. Administrators unlock additional challenge waves.
6. Phase One ends.
7. Display the Phase One Leader Reveal.
8. Seed the knockout tournament from Phase One rankings.
9. Prepare each match.
10. Play the VS Battle Intro.
11. Start official match timing after the cinematic countdown.
12. Display Victory and Elimination animations.
13. Continue knockout rounds and the third-place placement.
14. Reveal third place, second place and champion.
15. Display the final podium and close the competition.

Tournament size is configurable; do not hardcode 16 teams. The Waiting Room
does not mean the website is offline. Competition pause and connection loss
are distinct. Restore authoritative state after refresh or reconnection, and
do not start a match timer while waiting or during the VS introduction.

## Projector and audio

- The projector has a dedicated read-only account/interface. Administrators
  remotely control opening, live ranking, leader reveal, VS intro, bracket,
  victory, elimination, championship and podium presentation states. Reuse
  approved cinematics; advance the ceremony manually; preserve ceremony music
  and announcer controls. Restore authoritative presentation state after
  reconnection.
- Contestant pages eventually provide persistent Conan-themed background
  music using a locally supplied, authorized asset. Administrators can mute
  all contestant devices or individual devices; contestants can locally mute
  or adjust volume, subject to overriding administrator-forced mute. Contestant
  background music and projector ceremony audio are independent. Respect
  browser autoplay restrictions. Asset availability and authorization must be
  verified; no such integration is assumed to exist.

## Administration

Later modules: Dashboard; Teams Management; combined Challenges and Test Cases;
Bulk Import; Starter Code Generator; Challenge Waves; Scoring Settings;
Competition Control; Submissions Monitoring; Tournament Management;
Leaderboard; Projector Control; Championship Control; Rules Management;
Settings; and Activity Logs. Rules Management supports editing, reordering,
previewing, drafting and publishing; contestants see only published rules.

## Backend, security and validation

The backend must own persistent data, authoritative competition state, timers,
scores, permissions and challenge availability, and synchronize authorized
administrator, contestant and projector clients in real time. Secure isolated
code execution requires resource limits; hidden tests and reference solutions
must never reach contestant clients. Preserve auditable score transactions and
submission history. Test concurrent submissions and first-solve races.
Client-side mock behavior and filtering are not security boundaries.

## Pending configuration decisions

Do not invent final values or infer them from previews: executable language
availability and versions; phase and match durations; exact scoring
amounts; tie-breaker policy; pause and timer behavior; knockout scoring; and
whether knockout matches are simultaneous or sequential. Detailed fair-play
restrictions/penalties and competition duration also require confirmation.
