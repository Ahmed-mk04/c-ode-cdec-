# Development checkpoint

Updated 2026-12-23. Check `git status` and `git log` before continuing.

## Phase 01 — Challenge Management preview

Development-only `/preview/admin/challenges` adds a session-memory challenge
list and editor, JSON v1 import with conflict detection, validation and draft
publishing, plus a starter template registry for 20 target languages. Public
and hidden tests are administered together; contestant-shaped preview data is
projected separately. No code execution, backend storage or authentication is
implemented. Refresh loses mock records. Import takes `{version: 1, challenge}`
or `{version: 1, challenges: [...]}`; use the downloadable template for shape.

Only integer, string and boolean types are supported. Unordered comparison
is selectable but cannot be published until collection types are supported.
Templates are uncompiled scaffolds; custom overrides are not syntax-checked and
protected editor regions are not enforced. No language has a tested execution
harness. The browser-side projection is not a security boundary. The user has
approved the Phase 01 visual design.
Tests are edited as JSON arrays rather than individual form fields; duplicate
and delete actions operate on individual entries. Import correction is in the
JSON editor. Publication and scoring are simulated, not competition controls.

Verification: 31 Node tests, lint and frontend production build passed.
Browser checks covered manual creation, editing and publication; public and
hidden test duplication/deletion; scoring validation; preview; actual JSON
template download, multi-import and identifier conflicts. Invalid JSON import
was checked separately. Existing Teams (30 checks) and Admin (32 checks)
passed; the latter used the updated sidebar-count expectation. The build
retains the Arena chunk warning. Template tests check generation for all 20
languages and type rejection, not compilation or execution.

## Phase 00 — stabilization

- Updated the authoritative specification and supporting project documents;
  corrected the outdated root README and installation link.
- Teams mock validation now enforces exactly two required members, unique
  normalized team names and workstations, and required create-account fields.
  The mock remains in-memory and does not implement real authentication,
  credentials, persistence or session enforcement.
- Verified Admin and Teams mock interactions using temporary browser scripts:
  32 Admin, 30 Teams and 22 additional Teams checks passed. The latter script
  required an updated fixture to include the now-required account status.
- `npm test`, `npm run lint`, and the frontend production build passed after
  the validation changes. Browser route smoke checks passed for Admin,
  Waiting Room, Rules, My Team, Login, Arena, Bracket and Champion. The first
  Arena smoke check used an incorrect selector; a corrected run passed.
- Phase 00 is committed as `dc9ff5d`.

## Current Git and work in progress

The consolidated Phase 00 checkpoint includes Admin, Teams, Arena, homepage
and leaderboard preview work and their required frontend dependencies.
Supplied design kits and root-level source asset copies remain outside the
checkpoint; preserve them. Check the actual status for the latest state.

Recent committed UI milestones:

| Commit | Scope |
| --- | --- |
| `5f483ee` | Competition Protocol preview and hint removal |
| `f4a34ee` | Waiting Room preview |
| `00391d0` | My Team preview |
| `83a1c8f` | Team Login preview |
| `1525c06` | Championship ceremony and audio controls |

## Limitations and issues

- Most competition interfaces are previews, not integrated production
  workflows. The backend only exposes its health endpoint.
- Arena execution is simulated, and its unlock-based mock decay conflicts with
  the new first-accepted-started scoring specification. Its existing tests
  describe the mock, not approved scoring. Do not treat fixture values as
  official or send hidden tests to contestants.
- Admin Teams is not approved as a production interface; no backend session
  enforcement exists.
- The frontend build reports a large Arena chunk (~3 MB minified); investigate
  code splitting in a later optimization task. Prior visual
  review found possible narrow-screen podium label truncation; auditorium
  audio still requires listening.

## Next checkpoint

Phase 01 visual review and verification are complete for the documented mock
scope. Wait for authorization before Phase 02. Preserve the existing
untracked kits and root asset copies.
