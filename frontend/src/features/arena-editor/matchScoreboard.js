import { teamMatchContext } from '../admin/tournament/teamMatchContext.js';
import { suddenDeathContext } from '../admin/tournament/suddenDeath.js';

const identity = (team) => ({
  id: team.id,
  name: typeof team.name === 'string' && team.name.trim() ? team.name : team.id,
  emblem: typeof team.emblem === 'string' ? team.emblem : '',
  emblemCode: typeof team.emblemCode === 'string' ? team.emblemCode : '',
});

export function buildMatchScoreboard({ team, competition, tournament, scores, now = Date.now() }) {
  if (!team || typeof team.id !== 'string' || !['knockout', 'knockout-paused'].includes(competition?.phase)) return null;
  const { next: match, session: regularSession } = teamMatchContext(tournament, team.id);
  const death = suddenDeathContext(tournament, team.id, match?.id);
  const session = death && ['running', 'paused'].includes(death.attempt.status) ? death.attempt : regularSession;
  if (!match || !session || !['running', 'paused'].includes(session.status) ||
      !Number.isFinite(session.matchStart) || !Number.isFinite(session.endsAt) ||
      (session.status === 'paused' ? session.pausedAt ?? now : now) < session.matchStart ||
      (session.status === 'paused' ? session.pausedAt ?? now : now) >= session.endsAt) return null;
  const home = match.home?.team;
  const away = match.away?.team;
  if (typeof home?.id !== 'string' || typeof away?.id !== 'string' ||
      home.id === away.id || ![home.id, away.id].includes(team.id)) return null;
  const values = scores(match.id);
  if (!Array.isArray(values) || values.length !== 2 || !values.every(Number.isFinite)) {
    throw new Error('Live match scoreboard received invalid match scores.');
  }
  const homeIsTeam = home.id === team.id;
  const teamScore = values[homeIsTeam ? 0 : 1];
  const opponentScore = values[homeIsTeam ? 1 : 0];
  const magnitude = Math.abs(teamScore) + Math.abs(opponentScore);
  return {
    visible: true, team: identity(team), opponent: identity(homeIsTeam ? away : home),
    suddenDeath: session === death?.attempt,
    teamScore, opponentScore, round: typeof match.round === 'string' ? match.round : '',
    share: magnitude ? Math.max(8, Math.min(92, ((teamScore + Math.max(0, -opponentScore)) / magnitude) * 100)) : 50,
  };
}
