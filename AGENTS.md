# C-ODE development instructions

- Root `CLAUDE.md` is the mandatory final preservation contract. Read it first:
  the approved frontend is authoritative; backend adapts. Preserve every approved
  page/route/component/control, visual/animation/audio detail and competition
  behavior. No redesign, simplification, removal, replacement or needless refactor.
- Single exception: inspect the external developer's existing execution/judge.
  His submission/solution format, starters/conventions, tests/evaluation,
  languages and execution DTOs are authoritative. Current function signatures/
  typed parameters/harnesses are not mandatory; assume neither functions nor
  stdin/stdout. Adapt only technically necessary execution functionality while
  preserving Arena layout/editor/controls and Run/Submit/Results experience.
- The exception never changes scoring/penalties, cooldowns/one-in-flight,
  clocks/waves/availability, ordering/idempotency, tournament or Sudden Death.
  Outside it only necessary API/auth transport/subscriptions/state/mock storage
  replacement is permitted. Prefer backend compatibility fixes; obtain explicit
  owner approval BEFORE any other unavoidable change.
- Work on a separate `integration/...` branch. Follow
  `docs/FRONTEND_PRESERVATION_BASELINE.md` for genuine before/after evidence and
  visual/functional equivalence before merge. Unfinished mock defects are not
  approved rules, and passing mocks alone is not production acceptance.
- Work from this repository root. Read `docs/PROGRESS.md` first for the current
  checkpoint; inspect only files and documentation relevant to the task.
- For backend integration, read `docs/FRONTEND_HANDOVER.md` and
  `docs/FRONTEND_INVENTORY.md` first. The receiving developer owns backend and
  online hosting choices independently; older named-stack/topology proposals
  are not mandates. Preserve functional contracts through adapter mapping.
- Preserve existing user changes and approved designs, animations, audio, and
  unrelated features. Never reset, discard, or overwrite work you did not make.
- Maintain one platform with ADMIN, TEAM and PROJECTOR roles. ADMIN and TEAM
  share approved pages, components and data wherever practical, with authorized
  administrative controls in the relevant shared context. Preserve dedicated
  contexts for genuinely administrative operations. PROJECTOR retains its
  independent local presentation interface.
- Give each administrative operation exactly one logical owner as specified in
  `docs/PROJECT_SPEC.md`. Do not introduce standalone scoring, wave, settings or
  projector-control pages. Existing previews are not authorization to delete
  or migrate anything without approval.
- Keep global competition, tournament stage, match and individual team
  participation state distinct. Stage events affect assigned teams only;
  competition eligibility controls official participation, not access to
  otherwise authorized informational pages. Practice remains separate.
  Mock UI and client-side checks are not authentication, authorization, scoring,
  or synchronization.
- Follow the authoritative requirements in `docs/PROJECT_SPEC.md`; do not
  invent unresolved settings, reveal hidden tests, add hints, or treat mock
  values as official. Preserve existing scoring code unless explicitly asked to
  change it; use the handover's explicit requirement/mock gap list, not old
  blanket claims that all current scoring differs from the approved rules.
- Reuse existing components, React/Vite patterns and local assets; avoid
  unnecessary refactoring and dependencies. Keep changes scoped and accessible.
- Do not commit without the user's authorization. Stage only requested work.
  Run relevant tests and report limitations concisely; never put credentials or
  secrets in documentation.
- Treat the repository as public. Never bulk-stage the working tree: private
  challenge imports, hidden tests/reference solutions, `.env` files and local
  authoring/storage exports require a separate approved private transfer.
  Synthetic test fixtures are not official competition content.
- Update `docs/PROGRESS.md` after each completed development milestone; update
  the specification, architecture, or roadmap only when their content changes.
- References: `docs/PROJECT_SPEC.md` (requirements), `docs/ARCHITECTURE.md`
  (implementation), `docs/ROADMAP.md` (work sequence).
