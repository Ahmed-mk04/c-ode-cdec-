# Projector preview

## Current correction (2026-12-24)

Root `CLAUDE.md` protects every projector/ceremony visual, transition, audio asset/
control and local keyboard behavior. Execution changes grant no projector
exception. Compare actual six-stage baseline screenshots and complete separate
manual/audio acceptance before merge; no remote presentation controls.

Mock-winners ceremony: `/projector/championship?demo=1` in development; the plain
page waits for confirmed shared placements. The login redirect preserves the
allowlisted destination/demo flag. Contrary to the older text below,
`phase-one-leader?demo=1` does not supply a fictional leader: only the official
page displays frozen confirmed rank 1. Shared mock data persists and refreshes
between same-origin browser tabs, not devices; projector mock session is
sessionStorage. Ceremony stage/arrow/audio state remains local and is not
persisted remotely. Projector currently lacks a direct tournament subscription,
so tournament-only changes may await another render. Real authentication,
read-only authorized data and reconnect synchronization are still missing.
See `docs/FRONTEND_HANDOVER.md`. Full manual/auditorium ceremony acceptance is
pending; supplied audio files are already tracked, rights are not established
by repository presence.

## Historical description (see corrections above)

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
