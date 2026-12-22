# My Team dossier

Development-only preview: `/preview/my-team` when running the Vite dev server.
The route and mock preview module are excluded from production builds. Demo
selectors change fictional, local data only; the dossier is strictly read-only.

## Components and integration

- `MyTeamPage.jsx` is the reusable contestant view, accepting an authorized
  `profile` without importing mock data. Preview slots are compiled out of
  production builds. It is not connected to a contestant route yet.
- `MyTeamPreview.jsx` is the development-only shell and demo controls.
- `TeamIdentityCard.jsx`, `CompetitionStats.jsx`, `CaseHistory.jsx`, and
  `TournamentRecord.jsx` render the four dossier sections.
- `DossierPanel.jsx`, `StatTile.jsx`, `StatusPill.jsx`, and `TeamEmblem.jsx`
  are dossier UI pieces; the emblem adapts the existing leaderboard design.
- `mockTeamData.js` supplies fictional teams and competition scenarios.
  `buildMyTeamProfile()` defines the display-model boundary for a future
  authorized backend adapter. No network, authentication, scoring, or state
  synchronization is performed here.

Statistics use only official mock totals. Progress counts solved official
cases divided by unlocked official cases; practice cases and locked cases are
excluded from the denominator. Locked titles, points, and attempts are omitted
from the mock view model and redacted again by the case component. A real
backend must enforce authorization and avoid sending restricted data at all;
frontend redaction is not a security boundary.

The selectors support pre-competition, Phase One, between phases, awaiting an
opponent, upcoming/won/lost matches, third-place qualification, elimination,
and championship. A long-name team is included to exercise responsive layout.
Optional `?team=<id>&state=<id>` query parameters set the initial preview only.

Existing C-ODE logo, local fonts, evidence-board image, team crest assets,
and `lucide-react` icons are reused. The existing navigation is not included
because this isolated preview must not link to other pages. The local emblem
adapter avoids modifying or depending on the untracked leaderboard files.
