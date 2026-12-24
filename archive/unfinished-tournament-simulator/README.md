# Unfinished Tournament Simulator — archived, not executable

Preserved at the stable frontend checkpoint. This is incomplete work, **not an
implemented or verified tournament simulator**. Nothing here is imported by the
application, included in its build, or exposed through ADMIN navigation.

- `DevelopmentTournamentSimulator.jsx.txt`: preserved source formerly at
  `frontend/src/features/admin/tournament/DevelopmentTournamentSimulator.jsx`.
- `simulator.css.txt`: the simulator-only rule removed from the shared stylesheet.
- The old lazy import, `/dev/tournament-simulator` route and Competition Control
  link were disconnected. No browser storage or competition records were changed.

The source contains outdated tie-breaker assumptions, incomplete progression
verification and unverified adapter/timing operations. Direct Sudden Death was
subsequently implemented independently in the normal competition adapters.
Do not treat the archived UI as compatible with that lifecycle.

If work is explicitly resumed, review this source against the then-current
adapters before moving it back, restoring imports or using it. Relative imports
refer to its original location. Its old `code-dev-tournament-simulator-v1`
namespace is intentionally left untouched.

Completed shared-adapter work (isolated context keys, scoring, settlement,
closure, finalization and Sudden Death) remains active and covered by tests.
The small `frontend/src/features/admin/competition/simulationFixtures.js` helper
remains outside this archive. It is not imported by the active application or
the current tests and is kept unchanged only for possible fixture reuse.
