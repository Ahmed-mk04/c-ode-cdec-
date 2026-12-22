# C-ODE Team Login

Standalone preview: `/preview/login`. Teams are created by the administrator;
this page has no registration, email recovery, social login, or remember-me
controls.

## Files

- `LoginPreview.jsx` / `LoginPreview.css` — full-viewport preview shell,
  stage padding, compact layout spacing, and the animated investigation
  background styles. Stage padding lives in this sheet because it is injected
  after `TeamLogin.css`; keep stage-level overrides here.
- `InvestigationBackground.jsx` — layered local-image scene plus independent
  CSS/SVG objects: evidence documents, red strings, fingerprint scans, police
  tape, grid, particles, lighting sweeps, and grain.
- `TeamLogin.jsx` / `TeamLogin.css` — classified glass login panel adapted from
  the supplied NexusGate component (icon-prefixed inputs, visibility toggle,
  submit scanning/success states). No purple palette or social/registration
  UI remains.
- `mockAuth.js` — preview-only authentication adapter. Replace
  `authenticateTeam` with a real competition auth request when backend
  integration is ready; keep the `{ ok, team }` result contract.

## Mock credentials (preview only)

| Team Name | Password | Operatives |
| --- | --- | --- |
| `Cipher Works` | `CIPHER-2900` | Maya Chen, Arjun Patel |
| `Shadow` | `SHADOW-2450` | Agent 01, Agent 02 |
| `Phantom` | `PHANTOM-2100` | Agent 03, Agent 04 |

Team names are matched case-insensitively with normalized spacing; passwords
are exact. Successful login shows a temporary `ACCESS GRANTED` state; no
session is stored and no other page is opened. The future destination should
be chosen from the official competition state (normally the Waiting Room).

## Assets

Local images copied from the repository root `public/images/login/` into
`frontend/public/images/login/` for Vite:

- `crime-scene.jpg` — primary full-bleed background.
- `investigation-room.jpg` — left-side evidence wall depth layer.
- `investigation-board.jpg` — right-side board layer, blended into the teal
  grade.

No external images, videos, GIFs, or audio are used. Background movement is
transform/opacity-based and stops under `prefers-reduced-motion`.

## Responsive notes

The panel stays centered at every size. Stage padding shrinks at `660px` and
`500px` viewport height; a denser landscape layout at `420px` height and below
keeps the header, fields, validation copy, alert, success state, and footer
inside the viewport from `568x320` up. Portrait phone widths use the compact
panel width at `380px` and below. Reduced-motion mode freezes all background
movement, swaps the scanning sweep for a static glow, and disables entry, shake,
spinner, and seal-pulse animations.
