# C-ODE mandatory frontend integration contract

Read this file, `AGENTS.md`, `docs/FRONTEND_HANDOVER.md`,
`docs/FRONTEND_INVENTORY.md` and `docs/FRONTEND_PRESERVATION_BASELINE.md` before
making integration changes. These instructions implement the frontend owner's
final preservation decision and supersede conflicting older specifications,
execution proposals, phase notes, fixtures and README descriptions.

## 1. Frontend is authoritative; backend adapts

Preserve every approved page, route, component, layout, color, font, icon,
visual detail, animation, cinematic sequence, transition, interaction, music
track, sound effect, audio control, navigation and administrative control.
Preserve the authentication experience and ADMIN/TEAM/PROJECTOR roles, Waiting
Room, projector displays and championship ceremony.

Preserve competition scoring/penalties, cooldowns, one-in-flight rules, timers,
wave/challenge availability, rankings/leaderboards, exact tournament progression
and Sudden Death behavior. Implement approved documented requirements where
unfinished mocks differ; mock defects/legacy paths are not approved rules.

No redesign, simplification, feature/control removal, component replacement or
unnecessary refactoring. The integrated product must look and behave like the
approved frontend, with real services replacing simulations. Prefer adapting
the backend whenever a compatibility conflict occurs.

## 2. Single exception: external code execution system

The external developer's already-implemented execution/judging system is
authoritative for submission format, solution-writing methodology, starter code,
execution conventions, compilation/execution, test representation/evaluation,
judge integration, supported languages and execution-specific requests/results.

Inspect the actual external backend first. Do not assume stdin/stdout,
function-based execution, a particular judge, language set or technology stack.
The existing protected function signatures, typed parameters, scalar test
schema, function harness/comparator requirements and execution payloads are
current frontend mock details, NOT mandatory external-backend contracts.

Adapt only technically necessary execution-specific Arena functionality. Keep
its visual design, layout, Monaco/editor appearance, existing controls, Run and
Submit experience and Test Results presentation. Map provider results into
existing display models where possible; never fake successful execution.

This exception DOES NOT permit changes to points, decay, penalties, cooldowns,
timers, availability, submission ordering/idempotency, tournament advancement,
Sudden Death or any other competition rule. New execution verdicts must map to
the approved scoring policy; ambiguous mappings require owner approval.

## 3. Allowed connectivity changes only outside that exception

API adapters, authentication transport, realtime subscriptions, server-state
synchronization and replacement of mock services/local persistence are allowed
as necessary to integrate. Keep local non-secret UI preferences/drafts where
appropriate. Preserve existing data; do not silently import/reset browser state.
A necessary change outside these boundaries requires explicit frontend-owner
approval BEFORE implementation, with proposed diff and impact.

Backend language/framework, database/ORM, judge, realtime transport and hosting
are the external developer's choices. Previous stack/topology prescriptions are
historical, not obligations. Credentials/private tests/reference solutions must
never enter public source, logs, bundles, TEAM/PROJECTOR DTOs or screenshots.

## 4. Integration branch and acceptance gate

Work on a separate `integration/...` branch, never directly on the approved
baseline branch. Do not discard/revert/stash other people's changes. Start from
a clean approved source checkout plus reviewed handover documents; preserve
uncommitted local backend work separately without committing it automatically.

Use the baseline source/asset hashes, route/feature inventory, real screenshots
and existing regression tests. Capture after-integration evidence with the same
viewport, browser, fixtures and cinematic phases. Explain dynamic differences,
including clock/text/font-rendering variations; no fabricated or inaccessible
screenshots. Inspect every protected-file diff even when tests pass.

Before merge: demonstrate visual/interaction/audio equivalence; passing approved
competition behavior and real backend/security/reconnect/concurrency tests;
document the narrow execution changes against the actual backend; resolve
owner-required approvals and remaining manual/device checks. Obtain explicit
frontend-owner acceptance. A passing build or mock suite alone is insufficient.

## 5. Repository safety and work authorization

Treat the repository as public. Never bulk-stage. Follow the exact documentation
allowlist in `docs/FRONTEND_PUBLIC_ALLOWLIST.txt` and its security review rules.
Unfinished backend/Compose files, environment files, real credentials/private
imports, hidden tests/reference solutions and local profile exports are excluded.
Existing synthetic public fixtures must never become official secret problems.
Asset presence in Git is not licensing permission. Rights are unverified;
record concerns as informational warnings, not a publication blocker for this
owner-authorized handover. Do not claim licenses were checked or granted.

The owner has explicitly authorized the final allowlisted documentation/evidence
commit, `frontend-handover-v1` tag and non-force push. This does not authorize
application/runtime-asset changes, deployment, destructive actions or later
integration commits without their own approval.
