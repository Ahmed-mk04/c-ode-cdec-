# C-ODE development instructions

- Work from this repository root. Read `docs/PROGRESS.md` first for the current
  checkpoint; inspect only files and documentation relevant to the task.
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
  change it; its current preview behavior conflicts with the planned scoring.
- Reuse existing components, React/Vite patterns and local assets; avoid
  unnecessary refactoring and dependencies. Keep changes scoped and accessible.
- Do not commit without the user's authorization. Stage only requested work.
  Run relevant tests and report limitations concisely; never put credentials or
  secrets in documentation.
- Update `docs/PROGRESS.md` after each completed development milestone; update
  the specification, architecture, or roadmap only when their content changes.
- References: `docs/PROJECT_SPEC.md` (requirements), `docs/ARCHITECTURE.md`
  (implementation), `docs/ROADMAP.md` (work sequence).
