# Admin Control Center foundation

`/preview/admin` is a Vite development-only preview. The shell, dashboard and
mock fixtures are isolated from contestant and projector pages. There is no
production admin route yet.

## Structure

- `AdminShell.jsx`: collapsible sidebar, header, breadcrumbs, status and content
  slot. `adminNavigation.js` holds module identifiers; unfinished modules render
  local placeholders, not routes.
- `AdminDashboard.jsx`: presentational overview, searchable/filterable/paged
  team table, static projector preview and sample event feed.
- `teams/`: in-memory Teams Management preview.
- `challenges/`: in-memory Challenges and Test Cases preview with JSON import
  and starter templates. This development-only interface is not a security
  boundary; no judging or persistent backend is connected.
- `AdminUI.jsx`: reusable status, statistics, table, search, filter, pagination,
  form/select, modal/confirmation, empty/loading/error and toast primitives.
- `adminModel.js`: role identifiers (`ADMIN`, `PROJECTOR`, `TEAM`) for future
  integration only; the constants do not grant or enforce access.
- `mockAdminData.js`: fictional snapshots. Snapshot timers never tick and no
  audio is played.
- `AdminPreview.jsx`: development-only state selector, local navigation and
  mock confirmation flow. Confirming only shows a message; it never mutates
  competition state or sends commands.

The shell and dashboard accept props for later integration. The demo's
enabled/disabled action states are examples, not an authority policy. Real
authentication, authorization, data access, timer management, synchronization,
command confirmation and auditing must be enforced by a future backend.
The ADMIN / PROJECTOR / TEAM labels are model preparation, not access control.
