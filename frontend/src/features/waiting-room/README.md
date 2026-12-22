# Operation Standby

`/preview/waiting-room` is a Vite development-only route. Its controls and
fictional data are isolated in `WaitingRoomPreview.jsx` and
`mockWaitingData.js`; they are not imported by the reusable `WaitingRoom`.

## Data contract

`WaitingRoom` accepts a `data` snapshot containing:

- `state`: a key from `WAITING_STATES`, and `connection`: a key from
  `CONNECTION_STATES`.
- `team`: name, optional emblem URL and terminal; `connectedTeams` and
  `totalTeams` may be unknown.
- `context`: operation status/detail, display-safe `items` (`label`/`value`),
  optional opponent and `showOpponent`, and an optional ISO
  `officialStartTime`. No countdown or timer is generated.
- `announcement`: a display-safe administrator message or null.
- `permissions`: the boolean keys in `DEFAULT_PERMISSIONS`. Missing values
  default to false.

The optional `actions` object accepts `rules`, `team`, `practice`, and
`rankings` callbacks. Permitted resources without callbacks are displayed
disabled; the preview never navigates. Official challenge, run and submission
permissions are included in the interface but never grant access here.

The parent can replace the snapshot when a future authorized state update
arrives. Reconnection must restore authoritative state and timers; this UI
does not implement networking, authentication, timer calculations, scoring,
or backend enforcement. Never send classified challenge content to this view.
Actual access restrictions must be enforced by the backend.

Reduced-motion preferences disable the radar sweep and pulsing indicators.
Preview state changes load a state-specific sample announcement; the preview
operator can edit that message afterward. The view does not generate or edit
administrator messages. Start times are displayed only for waiting states that
have an upcoming event, never for a pause, elimination, or completed competition.
