// Read the current interval from shared mock state. Rendering never starts a clock.
export function competitionClock(state, now, tournament = state.tournament) {
  if (state.phase === 'phase-one' || state.phase === 'phase-one-paused') {
    const clock = state.phaseOneClock;
    if (!clock) return null;
    return {
      durationMs: clock.durationMs,
      remainingMs: state.phase === 'phase-one-paused' ? clock.remainingMs : Math.min(clock.durationMs, Math.max(0, clock.endsAt - now)),
      paused: state.phase === 'phase-one-paused',
    };
  }
  if (state.phase !== 'knockout') return null;
  const regular = tournament?.sessions.at(-1);
  const attempt = regular?.suddenDeaths?.at(-1);
  const session = attempt && ['running', 'paused'].includes(attempt.status) ? attempt : regular;
  if (!session || !['running', 'paused'].includes(session.status)) return null;
  const paused = session.status === 'paused';
  const countingDown = paused ? session.introRemainingMs != null : now < session.matchStart;
  const end = countingDown ? session.matchStart : session.endsAt;
  return {
    durationMs: (countingDown ? session.countdownSeconds : session.durationSeconds) * 1000,
    remainingMs: paused ? session.introRemainingMs ?? session.remainingMs : Math.max(0, end - now),
    paused,
  };
}
