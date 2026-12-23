import { competitionPhaseLabel, teamTournamentRecord } from '../my-team/sharedTeamProfile.js';
import { teamMatchContext, teamMatchWindow } from '../admin/tournament/teamMatchContext.js';
import { formatClock } from '../arena-editor/scoring.js';
import { participantMusicAllowed } from '../admin/competition/competitionMock.js';

export const MATCH_RESULT_MS = 10000;

export function matchPresentation({ competition, tournament, team, now }) {
  if (team?.account !== 'Enabled') return null;
  const position = teamMatchContext(tournament, team.id);
  const { next, last, session } = position;
  if (teamMatchWindow(position, competition.phase, true, now) === 'intro' &&
      session.countdownSeconds > 0 && now >= session.countdownStartedAt) {
    return { type: 'intro', match: next, start: session.countdownStartedAt, duration: session.matchStart - session.countdownStartedAt };
  }
  const start = tournament?.confirmedAt?.[last?.id];
  if (last && ['knockout', 'completed'].includes(competition.phase) && last.stage === tournament.sessions.at(-1)?.index &&
      Number.isFinite(start) && now >= start && now < start + MATCH_RESULT_MS) {
    const loserPlaced = tournament.bracket.placements.some((team) => team?.id === last.loser?.id);
    return { type: 'result', match: last, start, duration: MATCH_RESULT_MS, eliminated: !last.dropTo && !loserPlaced };
  }
  return null;
}

export function sharedWaitingData({ competition, tournament, team, roster, practice, now }) {
  const enabled = team.account === 'Enabled';
  const { statusLabel: status, statusNote, record, position } = teamTournamentRecord(team.id, enabled, competition.phase, tournament, roster, now);
  const { next, session } = position;
  const window = teamMatchWindow(position, competition.phase, enabled, now);
  const phaseOne = competition.phase === 'phase-one';
  const paused = window === 'paused' || competition.phase === 'phase-one-paused';
  let state = 'PRE_COMPETITION';
  if (status === 'Eliminated') state = 'ELIMINATED';
  else if (status === 'Finished') state = 'COMPETITION_FINISHED';
  else if (paused) state = 'COMPETITION_PAUSED';
  else if (next && (position.confirmed.length === 0 || window === 'intro' || window === 'running')) state = 'MATCH_WAITING';
  else if (status === 'Awaiting Next Stage' || status === 'Awaiting Final') state = 'AWAITING_OPPONENT';
  else if (competition.phase === 'phase-one-ended') state = 'PHASE_TRANSITION';

  const officialAccess = enabled && (window === 'running' || (phaseOne && competition.waves.some((wave) => wave.unlocked)));
  const remaining = window === 'intro' ? session.matchStart - now
    : window === 'running' ? session.endsAt - now
    : window === 'paused' ? session.remainingMs : null;
  return {
    state, mock: true,
    team: { name: team.name, emblem: team.emblem, terminal: team.workstation },
    connection: { Connected: 'connected', Reconnecting: 'reconnecting', Offline: 'disconnected' }[team.connection] ?? 'disconnected',
    connectedTeams: roster.filter(({ connection }) => connection === 'Connected').length,
    totalTeams: roster.length,
    announcement: competition.announcement,
    permissions: {
      viewOfficialChallenges: officialAccess, runOfficialCode: officialAccess, submitOfficialSolutions: officialAccess,
      viewRankings: true, viewTeamInformation: true, viewCompetitionRules: true, accessPractice: practice,
    },
    context: {
      detail: statusNote,
      heading: window === 'running' ? 'MATCH IN PROGRESS' : phaseOne ? 'PHASE ONE ACTIVE' : status === 'Awaiting Final' && !paused ? 'AWAITING YOUR FINAL' : undefined,
      message: window === 'running' ? 'Your assigned match is active. Open Arena when ready.'
        : phaseOne ? 'Open Arena to view challenges released for your team.' : undefined,
      progressLabel: remaining != null ? `${window === 'intro' ? 'MATCH STARTS IN' : 'MATCH TIME REMAINING'} // ${formatClock(remaining)}`
        : officialAccess ? 'ARENA AVAILABLE' : undefined,
      items: [
        { label: 'COMPETITION', value: competitionPhaseLabel(competition.phase) },
        { label: 'PARTICIPATION', value: status },
        { label: 'PARTICIPANT MUSIC', value: participantMusicAllowed(competition, team) ? 'Allowed · no track configured' : 'Muted' },
        ...(next ? [{ label: 'MATCH', value: `${next.round} // ${next.id}` }] : []),
      ],
      opponent: record.opponent,
      showOpponent: Boolean(next),
      officialStartTime: session ? new Date(session.matchStart).toISOString() : undefined,
    },
  };
}
