import { rankActiveTeams } from '../../leaderboard-c-ode/sharedStandings.js';
import { teamTournamentRecord } from '../../my-team/sharedTeamProfile.js';

const teamRecord = (competition, teamId) => {
  const record = (competition?.teams || []).find((team) => team.id === teamId);
  return Boolean(
    (record && (record.points !== 0 || record.solved > 0 || record.submissions > 0)) ||
    (competition?.transactions || []).some((entry) => entry.teamId === teamId) ||
    (competition?.submissions || []).some((entry) => entry.teamId === teamId) ||
    (competition?.confirmedPhaseOneRankings || []).some((entry) => entry.teamId === teamId)
  );
};

// Reads official competition data without copying it into team storage.
export function officialTeamData({ team, roster, competition, tournament, now = Date.now() }) {
  const record = (competition?.teams || []).find((item) => item.id === team.id);
  const ranked = rankActiveTeams(competition?.teams || [], competition, roster).find((item) => item.id === team.id);
  const seeded = tournament?.teams?.length
    ? teamTournamentRecord(team.id, team.account === 'Enabled', competition?.phase || 'preparation', tournament, roster, now)
    : null;
  return {
    ...team,
    rank: ranked?.rank ?? null,
    points: record?.points ?? 0,
    solved: record?.solved ?? 0,
    submissions: record?.submissions ?? 0,
    seed: seeded ? seeded.record.seed : team.seed,
    matchStatus: seeded ? seeded.statusLabel : team.matchStatus,
    hasOfficialRecords: Boolean(
      team.hasOfficialRecords ||
      seeded?.record?.seed ||
      teamRecord(competition, team.id) ||
      (tournament?.teams || []).some((item) => item.id === team.id)
    ),
  };
}

// Audit summaries intentionally exclude credentials, emblems and session details.
export const teamAuditSummary = (team) => ({
  name: team.name,
  members: [...team.members],
  workstation: team.workstation,
  account: team.account,
  musicMuted: Boolean(team.musicMuted),
});
