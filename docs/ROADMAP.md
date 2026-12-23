# Roadmap

Phases are plans, not claims of backend implementation. Current working-tree
and approval details are in `PROGRESS.md`; unresolved requirements are in
`PROJECT_SPEC.md`.

## Phase 00 — Architecture specification

The unified-role architecture, operation ownership, team-specific state and
targeted stage events are approved target requirements in `PROJECT_SPEC.md`.
This documentation step changes no application code. The existing previews are
not yet the target architecture. Route names, concrete migration design and
implementation sequencing remain proposals requiring approval.

## Phase 01 — Challenges Management, Bulk Import and Starter Code Generator

Visually approved Admin mock combines challenges and test cases, JSON v1
import and a 20-language template registry. See `PROGRESS.md` for verified
coverage and limitations; do not infer official behavior from the mock.

## Phase 02 — Coding Arena Upgrade

Visually approved function-based Arena preview with local mock scoring and
public results. Real judging, authoritative integration and other outstanding
requirements remain; see `PROGRESS.md`.

## Phase 03 — Competition and Scoring Administration

The development mock follows the approved shared-page ownership for
competition, teams, submissions, leaderboard, bracket, rules and Arena
challenge/wave operations. Audit records remain internal infrastructure rather
than a standalone Activity Logs page. See `PROGRESS.md` for verified coverage
and limitations.

## Phase 04 — Projector and Audio Integration

Keep the existing three Projector presentation pages independently operated on
the projector computer. Connect approved presentation data and audio without
granting projector control over official timers, results or participation.
Contestant music remains independent; verify supplied asset authorization.

## Phase 05 — Backend and Database

Implement approved persistent models, secure credential/session management,
role authorization and authoritative competition services.

## Phase 06 — Code Execution and Judging Engine

Design secure execution, official submission evaluation and hidden-test
privacy. The present Arena simulator is not an execution engine.

## Phase 07 — Real-Time Integration

Synchronize authorized global, stage, match and per-team state, including
recipient-targeted events, reconnect and authoritative-state restoration.
Projector data synchronization must not become remote presentation control.

### Unified page ownership

Settings owns Competition Control, Teams Management and Submissions. Shared
Rules, Leaderboard, Bracket and Arena own their administrative operations.
Projector remains independent and read-only. Legacy standalone Admin routes
and the Admin Shell/Dashboard were removed in Phase 06.5; this does not claim
backend authorization.

## Phase 08 — Testing and Deployment

Validate security boundaries, interoperability, performance, accessibility,
device/audio behavior, operations and deployment before production use.

Phase ordering is the requested planning structure, not an authorization to
implement now. Existing approved UI milestones are listed in `PROGRESS.md`.
