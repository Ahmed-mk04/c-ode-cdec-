import { rankActiveTeams } from '../leaderboard-c-ode/sharedStandings.js';
import { teamMatchContext, teamMatchWindow } from '../admin/tournament/teamMatchContext.js';
import { resolveWave } from '../admin/challenges/waveAssignment.js';
import { calculateInvestigationProgress } from './investigationProgress.js';
import { wording } from '../../live/mode.js';

const PHASES = {
  preparation: 'PRE-COMPETITION', waiting: 'WAITING ROOM', opening: 'OPENING',
  'opening-complete': 'OPENING COMPLETE', 'phase-one': 'PHASE ONE',
  'phase-one-paused': 'PHASE ONE PAUSED', 'phase-one-ended': 'PHASE ONE RESULTS',
  knockout: 'KNOCKOUT STAGE', completed: 'FINAL RECORD',
};
const finalMatches = new Set(['W15', 'L13']);
const matchTime = (timestamp) => new Date(timestamp).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
export const competitionPhaseLabel = (phase) => PHASES[phase];

export function teamTournamentRecord(teamId, enabled, phase, tournament, roster, now) {
  const bracket = tournament?.bracket;
  const seedIndex = tournament?.teams.findIndex((team) => team.id === teamId) ?? -1;
  const seed = seedIndex < 0 ? null : seedIndex + 1;
  const position = teamMatchContext(tournament, teamId);
  const { confirmed, last, next, session, placement, eliminated } = position;
  const side = (match) => match.home.team?.id === teamId ? 'home' : 'away';
  const opponent = (match) => {
    if (!match) return null;
    const other = match[side(match) === 'home' ? 'away' : 'home'].team;
    const profile = other && roster.find(({ id }) => id === other.id);
    return other && { id: other.id, name: profile?.name ?? other.name, emblem: profile?.emblem ?? other.emblem };
  };
  const matches = confirmed.map((match) => {
    const own = side(match);
    return {
      id: match.id, round: match.round, opponent: opponent(match),
      score: `${match[own].score}–${match[own === 'home' ? 'away' : 'home'].score}`,
      result: match.winner === own ? 'won' : 'lost', note: wording('Confirmed mock result', 'Confirmed result'),
    };
  });
  const other = opponent(next);
  const window = teamMatchWindow(position, phase, enabled, now);
  const inMatch = window === 'running' || window === 'paused';
  const awaitingResult = session && !inMatch && (session.status === 'ended' || now >= session.endsAt);
  const canPlay = !eliminated && !placement && phase !== 'completed';

  let statusLabel = 'Waiting';
  let statusTone = 'neutral';
  let statusNote = phase === 'phase-one' ? 'Phase One is active. This team has no tournament match.' : 'No active tournament match for this team.';
  if (eliminated) {
    statusLabel = 'Eliminated'; statusTone = 'danger'; statusNote = 'A confirmed loss ended this team’s tournament run.';
  } else if (placement || phase === 'completed') {
    statusLabel = 'Finished'; statusTone = 'success'; statusNote = 'This team’s competition record is complete.';
  } else if (inMatch) {
    statusLabel = 'In Match'; statusTone = 'live'; statusNote = session.status === 'paused' ? 'This team’s match is paused.' : 'This team’s match is active.';
  } else if (next && finalMatches.has(next.id)) {
    statusLabel = 'Awaiting Final'; statusTone = 'warning'; statusNote = 'This team has qualified for its final.';
  } else if (last || (next && next.stage > 0)) {
    statusLabel = 'Awaiting Next Stage'; statusTone = 'warning'; statusNote = 'Waiting for this team’s next stage.';
  }
  if (awaitingResult && canPlay) statusNote = 'The match window ended. Its result has not been confirmed.';
  const scheduleLabel = !canPlay ? 'No upcoming match'
    : inMatch ? session.status === 'paused' ? 'Match paused' : 'Match in progress'
    : awaitingResult ? 'Result pending'
    : session ? `Scheduled // ${matchTime(session.matchStart)}`
    : next ? `Stage ${next.stage + 1} // Time not scheduled` : 'No match scheduled';

  return {
    statusLabel, statusTone, statusNote, position,
    record: {
      hasBracket: Boolean(seed), seed, seedLabel: seed ? `#${String(seed).padStart(2, '0')}` : 'Pending',
      currentRound: (canPlay ? next?.round ?? last?.round : last?.round) ?? 'Not started',
      opponent: canPlay ? other : null,
      opponentFallback: canPlay && next ? 'Awaiting opponent' : 'No upcoming opponent',
      matchStatusLabel: inMatch && session.status === 'paused' ? 'Match paused'
        : awaitingResult && canPlay ? 'Awaiting result'
        : statusLabel === 'Waiting' && other ? 'Upcoming match' : statusLabel,
      matchTone: statusTone, scheduleLabel, matchNote: statusNote,
      finalPlacement: placement ? ['1st place', '2nd place', '3rd place'][placement - 1] : null,
      finalTone: placement === 1 ? 'champion' : 'success', matches,
      emptyTitle: bracket ? 'No tournament assignment' : 'Tournament not yet seeded',
      emptyText: bracket ? 'This team does not have a confirmed slot in the shared bracket.' : 'Seed, opponent and match history appear when the shared bracket is confirmed.',
    },
  };
}

function caseHistory(team, competition, published) {
  const results = competition.transactions.filter((entry) => entry.phase === 'phase-one' && entry.teamId === team.id);
  return published.filter((challenge) => challenge.status === 'published' && challenge.phase !== 'knockout').map((challenge, index) => {
    const id = challenge.id;
    const unlocked = team.account === 'Enabled' && resolveWave(challenge, competition.waves).wave?.unlocked;
    const caseNumber = `Case ${String(index + 1).padStart(2, '0')}`;
    if (!unlocked) return { id, caseNumber, status: 'locked' };
    const award = results.find((entry) => entry.challengeId === id && entry.type === 'award');
    const solved = competition.awarded[JSON.stringify(['phase-one', id, team.id])];
    const attempted = results.some((entry) => entry.challengeId === id);
    return {
      id, caseNumber, title: challenge.title, status: solved ? 'solved' : attempted ? 'attempted' : 'unopened',
      points: award?.amount ?? (solved ? 0 : null), attempts: null,
    };
  });
}

export function sharedTeamProfile({ team, roster, competition, tournament, published, now }) {
  const ranked = rankActiveTeams(competition.teams, competition, roster);
  const entry = ranked.find(({ id }) => id === team.id);
  const { statusLabel, statusTone, statusNote, record } = teamTournamentRecord(team.id, team.account === 'Enabled', competition.phase, tournament, roster, now);
  const cases = caseHistory(team, competition, published);
  return {
    team: { id: team.id, teamId: team.id, name: team.name, emblem: team.emblem, members: [...team.members], workstation: team.workstation },
    competition: { state: competition.phase, phaseLabel: competitionPhaseLabel(competition.phase), statusLabel, statusTone, statusNote },
    statistics: {
      rank: entry?.rank, rankTotal: ranked.length, points: entry?.points, solved: entry?.solved,
      submissions: entry?.submissions, progress: calculateInvestigationProgress(cases),
    },
    cases,
    tournament: record,
  };
}
