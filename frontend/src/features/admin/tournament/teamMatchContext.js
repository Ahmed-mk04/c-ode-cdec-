import { TOURNAMENT_STAGES } from './tournamentSchedule.js';

const stageByMatch = new Map(TOURNAMENT_STAGES.flatMap((stage, index) => stage.matches.map((id) => [id, index])));

export function teamMatchContext(tournament, teamId) {
  const bracket = tournament?.bracket;
  const rounds = [...(Array.isArray(bracket?.upper) ? bracket.upper : []), ...(Array.isArray(bracket?.lower) ? bracket.lower : [])];
  const related = bracket && teamId ? rounds.flatMap((round) => (Array.isArray(round?.matches) ? round.matches : [])
    .filter((match) => match.home.team?.id === teamId || match.away.team?.id === teamId)
    .map((match) => ({ ...match, round: round.name, stage: stageByMatch.get(match.id) })))
    .sort((a, b) => a.stage - b.stage) : [];
  const confirmed = related.filter((match) => match.status === 'finished');
  const last = confirmed.at(-1);
  const next = related.find((match) => match.status === 'upcoming');
  const session = (Array.isArray(tournament?.sessions) ? tournament.sessions : []).find((item) => item.index === next?.stage);
  const placement = (Array.isArray(bracket?.placements) ? bracket.placements : []).findIndex((team) => team?.id === teamId) + 1;
  const eliminated = Boolean(last && last.loser?.id === teamId && !last.dropTo && !placement);
  return { confirmed, last, next, session, placement, eliminated };
}

export function teamMatchWindow({ next, session, eliminated, placement }, phase, enabled, now) {
  if (phase !== 'knockout' || !enabled || eliminated || placement || !session || !next?.home.team || !next.away.team) return null;
  if (session.status === 'paused') return 'paused';
  if (session.status !== 'running' || now >= session.endsAt) return null;
  return now < session.matchStart ? 'intro' : 'running';
}
