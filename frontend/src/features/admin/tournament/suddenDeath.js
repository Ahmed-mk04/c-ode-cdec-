// Read-only views of attempts owned by the existing tournament schedule.
export const SUDDEN_DEATH_SCORING = Object.freeze({
  initialPoints: 0, minimumPoints: 0, decayAmount: 0, decayInterval: 1, wrongPenalty: 0,
});

export function unresolvedTies(tournament) {
  const session = tournament?.sessions?.at(-1);
  return Object.entries(session?.matchOutcomes ?? {})
    .filter(([id, outcome]) => outcome.status === 'TIE_BREAKER_REQUIRED' && !Object.hasOwn(tournament.results, id))
    .map(([id]) => id);
}

export function suddenDeathContext(tournament, teamId, matchId = null) {
  const session = tournament?.sessions?.at(-1);
  const attempt = session?.suddenDeaths?.at(-1);
  if (!attempt) return null;
  const id = attempt.matchIds.find((id) => (!matchId || id === matchId) &&
    (!teamId || attempt.participants[id]?.includes(teamId)) && !Object.hasOwn(tournament.results, id));
  return id ? { session, attempt, matchId: id } : null;
}

export function suddenDeathOpen(context, now) {
  return Boolean(context && context.attempt.status === 'running' &&
    now >= context.attempt.matchStart && now < context.attempt.endsAt);
}
