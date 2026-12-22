# Development checkpoint

Updated 2026-12-22. Check `git status` and `git log` before continuing.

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
- No Phase 01 work has been started.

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
  enforcement exists. The Admin README still calls unfinished modules
  placeholders, although Teams now has a mock implementation.
- The frontend build reports a large Arena chunk (~3 MB minified); investigate
  code splitting in a later optimization task. Prior visual
  review found possible narrow-screen podium label truncation; auditorium
  audio still requires listening.

## Next checkpoint

Once separately authorized, begin Phase 01: Challenges Management,
Bulk Import and Starter Code Generator. Import format, supported languages and
other decisions remain pending in `PROJECT_SPEC.md`.
