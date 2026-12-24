# Roadmap

Phases are plans, not claims of backend implementation. The current frontend
checkpoint is verified at the browser-local mock level described in
`PROGRESS.md`; backend, real judging and cross-device synchronization phases
remain unstarted, and manual championship ceremony verification is pending.
Unresolved requirements are in `PROJECT_SPEC.md`.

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

Not started at this checkpoint. Implement approved persistent models, secure
credential/session management, role authorization and authoritative competition
services; do not treat browser-local mock storage as a substitute.

## Phase 06 — Code Execution and Judging Engine

Not started at this checkpoint. Design secure execution, official submission
evaluation and hidden-test privacy. The present Arena simulator only returns
deterministic simulated verdicts and is not an execution or judging engine.

## Phase 07 — Real-Time Integration

Not started at this checkpoint. Synchronize authorized global, stage, match and
per-team state, including recipient-targeted events, reconnect and
authoritative-state restoration. Projector data synchronization must not become
remote presentation control. Existing Web Lock coordination is same-origin,
browser-local only and does not provide this.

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
coverage remain pending.

Phase ordering is the requested planning structure, not an authorization to
implement now. Existing approved UI milestones are listed in `PROGRESS.md`.
