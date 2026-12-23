# Projector preview

The mock login is `/projector/login` (`PROJECTOR` / `PROJECTOR-DEMO`).
The pages are `/projector/live-ranking`, `/projector/phase-one-leader` and
`/projector/championship`. In the development server only, append `?demo=1`
to the leader or ceremony URL to use isolated fictional results. These
fixtures never write to the competition adapters.

The ceremony opens automatically. Left and right arrows move between the six
scenes once the current entrance is ready. Browser audio requires a user
gesture; the opening announcement may be skipped under autoplay restrictions.
The shared mock exists only in one browser document: reloads and other tabs or
computers do not synchronize. The session guard is not security or real
authentication. Official data, timers and authorization require a backend.
