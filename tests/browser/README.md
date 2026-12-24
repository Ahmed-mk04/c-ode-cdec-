# Browser regressions

Isolated Chrome regressions for the browser-local C-ODE frontend checkpoint.
They use `playwright-core` (root dev dependency) with the installed Chrome
channel and drive a Vite development server on `http://localhost:3014`.

## Prerequisites

1. From the repository root: `npm install` (installs `playwright-core`).
2. Install or update frontend dependencies if needed.
3. Start a **fresh** Vite server on port 3014 from `frontend/`:

   ```powershell
   npm run dev -- --host localhost --port 3014 --strictPort
   ```

   Restart that server after changing frontend source files before running the
   browser suite. A long-running Vite HMR session appends `?t=` timestamps to
   module URLs; dynamic imports inside the tests can then load a second module
   instance that does not share in-memory adapter state with the rendered app.

## Run

From the repository root:

```powershell
npm test                # unit and adapter tests
npm run test:browser    # all isolated Chrome regressions, one at a time
```

Run a single file with:

```powershell
node --test --test-concurrency=1 tests/browser/result-live.mjs
```

The suite launches its own Chrome contexts/profiles and seeds browser storage
inside them. It does not open or modify a user's live browser profile, and it
does not reset existing competition data outside those isolated contexts.

## Coverage

- Competition lifecycle and timers: `preparation-live`, `phase-one-expiry-live`,
  `knockout-duration-live`, `knockout-expiry-live`, `automatic-results-live`.
- Settlement, Sudden Death and bracket routing: `ordered-settlement-live`,
  `official-ranking-live`, `cinematic-reliability-live`,
  `sudden-death-result-live`, `result-live`, `vs-live`.
- Participant audio and presentations: `rules-music`, `phase-leader-live`,
  `cinematic-reliability-live`.

All verdicts in these tests come from the deterministic frontend simulation.
They do not cover a real judge, backend authority, authentication,
cross-device synchronization, or manual championship ceremony verification.
