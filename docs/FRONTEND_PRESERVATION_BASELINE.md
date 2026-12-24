# Frontend preservation baseline and acceptance gate

Final contract date: 2026-12-24. Read root `CLAUDE.md` first. The approved
frontend is the product reference; only execution-specific functionality may
adapt to the inspected external judge. Mock defects are not approved behavior.
See FRONTEND_HANDOVER sections 3–10 for route/feature/rule contracts and
FRONTEND_INVENTORY for all source components.

## Reproduce without touching application code or live user data

Prerequisites: existing installed root `playwright-core`, installed Chrome, and
a Vite frontend server. No new dependency or application code is required.
The capture tool creates brand-new isolated browser contexts, blocks external
requests, mutes browser audio, uses only fictional/synthetic public fixtures,
and never connects to a live backend or imports the private challenge file.

```powershell
# From repository root, with Vite on localhost:3014; choose a NEW directory
node docs/baseline/capture.mjs --out docs/frontend-baseline/fresh-before-integration

# Verify source/asset/test preservation (read-only)
node docs/baseline/capture.mjs --verify-files docs/frontend-baseline/2026-12-24/manifest.json

# Receiving developer: separate integration branch and separate AFTER output
# (Use normal branch creation only from your own clean approved checkout.)
git switch -c integration/external-backend
node docs/baseline/capture.mjs --out docs/frontend-baseline/after-integration
```

The included dated directory is existing evidence: do not rerun into/overwrite it.
The default source base is `http://localhost:3014`; set `BASELINE_URL` for a
compatible integration environment. Existing output manifests are never
overwritten. Inspect the script before running against a different environment:
mock initialization depends on current development module paths and is not a
production API. Adapt fixture injection through an approved test adapter for the
integrated site, NOT through production identity/authorization bypasses.

## Baseline evidence and protected files

`docs/frontend-baseline/2026-12-24/manifest.json` is generated evidence:
commit/branch, browser version, viewport (1440x900, DPR 1), color scheme,
normal-motion mode, UTC locale, protected source/asset/test hashes and capture
status/path/selector/phase. `runtime-assets.json` enumerates all tracked
`frontend/public/` files with byte sizes and SHA-256 hashes. The capture does not
copy runtime assets or private data; screenshots are newly captured pixels.

Protected source scope: tracked frontend runtime source/configuration,
package/lock/index files, all runtime assets and existing regression-test code
(including colocated audio tests), plus root package/lock test tooling.
Feature READMEs/documentation are not runtime files. A hash match proves only
file equality, not UI correctness. Text LF-normalized hashes distinguish Git
line-ending conversion from substantive edits; raw hashes retain exact bytes.

Every component/CSS/branding/audio file is protected by default. Protection does
not mean connectivity edits in containers are impossible: necessary allowed
adapter/auth/subscription/state edits and narrow execution changes must be
listed, justified and reviewed against the baseline; do not whitelist whole
folders or silently regenerate the BEFORE evidence after modifications.

## Capture coverage and truthful limitations

### Actual evidence produced

- `frontend-baseline/2026-12-24/`: 52 captured images from 58 attempts; original
  six failures/non-captures remain recorded (five zero-size root-visibility
  waits and a too-early challenge-control observation).
- `frontend-baseline/2026-12-24-supplement/`: five successful follow-up images
  for the four hero/deck previews and first-login logo intro; the attempted
  editor setup failure remains recorded.
- `frontend-baseline/2026-12-24-editor/`: one successful fresh-context blank
  challenge editor capture.
- **58 genuine screenshots total**, 1440x900, Chrome 159.0.8154.112, about
  37.6 MiB including manifests. All six projector ceremony stages were reached
  with actual ArrowRight/stage-ready progression; not synthetic composites.
- **316 protected file hashes**, **48 runtime assets**. File verification
  after documentation work reported zero changes and no newline differences.
- Follow-up captures do not overwrite or disguise original failed attempts.
  Re-run the corrected harness to a new output directory; `--only id1,id2`
  selects a subset. The source fixtures remain isolated and public/synthetic.

Successful follow-up reproduction:

```powershell
node docs/baseline/capture.mjs --out docs/frontend-baseline/new-supplement --only preview-hero,preview-code-hero,preview-mobius,preview-code-deck,home-login-intro
node docs/baseline/capture.mjs --out docs/frontend-baseline/new-editor --only admin-empty-challenge-editor
```

The script attempts every current route listed in App, plus shared ADMIN views,
synthetic active Arena/editor/public Results, a blank challenge authoring modal,
multiple BattleIntro/Result phases, the Phase One reveal and all six projector
championship states. Each attempt records success or the actual error in the
manifest; file existence alone is not acceptance. No inaccessible state is
invented. The original screenshot filenames remain explicit in the final public
allowlist; failed captures have no claimed screenshot.

Captures are desktop, isolated DEV/mock observations, not production auth,
live competition data, audio recordings or real execution verification.
Generic hero/leaderboard external images are intentionally blocked; related
screenshots cannot establish completeness of third-party imagery.
Cinematic time is not faked or shortened: phase selectors/actual stage readiness
are used. Dynamic ambient animation/canvas/noise/clock/progress means strict
pixel equality is not expected; compare equivalent phases, component geometry,
typography, colors, controls and transitions, and review differences manually.
Screenshot CSS animations are not disabled and reduced-motion mode is not forced.

Still require separate after-integration evidence:

- Responsive/mobile/narrow-screen podium, reduced motion and accessibility.
- All hover/focus/error/loading/dialog variants and every match/team state.
- Full-motion timing/transitions and visual continuity across navigation.
- Listening to all supplied music/effects/announcer clips on actual devices;
  autoplay-denied behavior, fades/ducking, local audio ownership and remote drift.
- Real roles, credential/session revoke/reconnect and production deep links.
- Real judge/language/format adapter checks under the single exception.
- Real multi-device clocks, pending work, race/idempotency/barrier/failure recovery,
  first-solve/decay, match scores/ties/Sudden Death and presentation leases.

## Existing tests and interpretation

From root (do not include unfinished local backend tests in a public handover):

```powershell
$files = Get-ChildItem tests -Filter *.test.js |
  Where-Object { $_.Name -notlike 'backend-*' } |
  ForEach-Object { $_.FullName }
node --test $files
node --test frontend/src/components/champion-reveal/championAudio.test.js
npm run test:browser
npm run lint --prefix frontend
npm run build:frontend
```

Final contract task reran 166 baseline root tests, seven separate audio tests,
frontend lint and build successfully. The 16 passing browser regressions are
from the immediately preceding handover audit, not rerun in this final
documentation/capture task. Large Arena chunk warning remains.
Execution-specific old fixtures/signature assertions document the current mock,
not requirements imposed on the external judge. Preserve their history and
replace/add inspected-provider contract coverage where necessary, documenting
every changed expectation. Competition/visual assertions remain protected;
do not delete or weaken tests to make incompatible rules appear compliant.

## Before merging an integration branch

1. Name actual external backend commit and inspected execution interface;
   provide the before/after mapping and list only necessary execution deltas.
2. Review full protected-file and asset diff, source hash report, route/feature
   inventory and screenshots; identify every changed public control/state.
3. Run existing regressions plus real-service tests. Mock suite is not a
   certificate of backend security or correctness.
4. Demonstrate unchanged approved competition rules and identity/role flows,
   exact 16-team bracket/placements, targeted cinematics, durable delivery and
   synchronized timeline behavior required by the documented product.
5. Complete outstanding manual/device/audio/hosting verification; attach genuine
   evidence or explicitly state blocked states. Record unverified asset rights
   separately as informational warnings; no licensing gate blocks this handover.
6. Obtain explicit frontend-owner approval before merge and before any unavoidable
   change beyond connectivity/single execution exception. No unreviewed redesign,
   removed controls/features, baseline overwrite, secrets or private challenge data.
