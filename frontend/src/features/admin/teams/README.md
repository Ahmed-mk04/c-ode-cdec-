# Teams Management preview

## Current correction (2026-12-24)

Root `CLAUDE.md` protects the current roster/login/role experience and controls.
Real auth transport and mock replacement are permitted; no redesign or changed
session/competition rules. The external execution exception does not affect teams.

Current route: `/settings?role=admin&section=teams`, using UnifiedAdminSettings
and `admin/sharedMock.js`. The shared mock roster persists in localStorage under
`code-teams-preview-v1` and refreshes across same-origin tabs. It is not secure
storage or cross-device synchronization. No Admin Shell or `/preview/admin/teams`
route exists now. Issued fictional passwords remain transient, not persisted;
session actions do not enforce real login or disconnect actual users.
See `docs/FRONTEND_HANDOVER.md` for real-service boundaries and public/private
handover handling. The old mount/reload claims below are historical only.

The registry is rendered by the existing Admin Shell at
`/preview/admin/teams` in the Vite development server. The adapter is created
once per admin preview mount and survives local dashboard/registry navigation;
reloading discards all changes. It uses no backend, localStorage, authentication
or real sessions.

`mockTeamsAdapter.js` is the integration boundary for list/create/update,
account state, credential reset, workstation reassignment, session termination,
distribution confirmation and record-aware deletion. Team objects contain
identity, exactly two member slots, workstation, separate account/connection/
competition states, read-only mock statistics, activity, and a session object
with state and connection/disconnection timestamps. A future backend must
authoritatively enforce unique names and workstations, authorization, one
active session, reassignment, termination and record retention.

Fictional passwords are transient form/issuance-dialog state only: the adapter
never stores them or provides a retrieval method. A generated or manually
entered password appears only on the one-time card after creation/reset;
closing it clears the visible credential. Existing passwords cannot be
retrieved. Copy and print require explicit action; ordinary roster CSV exports
use a fixed field allowlist and contain no passwords. Spreadsheet formula-like
cells are escaped. These measures are not a substitute for secure backend
credential issuance, hashing, permissions, auditing, or secure distribution.

The deletion guard is illustrative: future server-side rules must decide and
enforce whether any official records prohibit deletion. All session and
credential operations in this preview change only local mock data.
