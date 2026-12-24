import { TOURNAMENT_STAGES } from './tournamentSchedule.js';

// Read-only preparation. The caller must hold the shared score lock and
// revalidate storage before applying a plan to the tournament schedule.
export function planStageFinalization({ tournament, competition, matchScores }) {
  const session = tournament?.sessions?.at(-1);
  if (!session || session.status !== 'ended') throw new Error('End the stage before finalizing results.');
  const stage = TOURNAMENT_STAGES[session.index];
  if (!stage || !tournament.bracket) throw new Error('Tournament stage or bracket is unavailable.');
  const pending = (competition?.pendingSubmissions || []).filter((entry) =>
    entry.phase === 'knockout' && (entry.stageIndex == null || entry.stageIndex === session.index));
  if (pending.length) return { status: 'PENDING_SETTLEMENT', pending: pending.length, matches: [] };
  const matches = [...tournament.bracket.upper, ...tournament.bracket.lower].flatMap((round) => round.matches);
  const planned = stage.matches.map((id) => {
    const match = matches.find((entry) => entry.id === id);
    if (!match?.home?.team || !match?.away?.team) throw new Error(`Participants unavailable for ${id}.`);
    if (Object.hasOwn(tournament.results, id)) return { id, status: 'ALREADY_FINALIZED' };
    const scores = matchScores(id);
    if (!Array.isArray(scores) || scores.length !== 2 || !scores.every(Number.isSafeInteger)) {
      throw new Error(`Invalid official match scores for ${id}.`);
    }
    return scores[0] === scores[1]
      ? { id, status: 'TIE_BREAKER_REQUIRED', scores }
      : { id, status: 'READY', scores, winnerId: (scores[0] > scores[1] ? match.home : match.away).team.id };
  });
  return { status: planned.some((match) => match.status === 'TIE_BREAKER_REQUIRED') ? 'TIE_BREAKER_REQUIRED' : 'READY', pending: 0, matches: planned };
}
