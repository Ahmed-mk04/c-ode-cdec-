import { teams } from '../../bracket/previewData.js';
import { OFFICIAL_RANKING_VERSION } from '../../leaderboard-c-ode/sharedStandings.js';

// Separate preview fixtures, never written to the team or competition adapters.
export const demoRankings = teams.map((team, index) => ({
  id: `DEMO-${String(index + 1).padStart(2, '0')}`,
  name: team.name,
  points: 8400 - index * 300,
  rank: index + 1,
}));
export const demoChallenges = [
  { id: 'DEMO-CASE-01', title: 'Missing Evidence', status: 'published', phase: 'knockout', tournamentStage: 0 },
  { id: 'DEMO-CASE-02', title: 'Signal Analysis', status: 'published', phase: 'knockout', tournamentStage: 0 },
  { id: 'DEMO-CASE-03', title: 'The Cipher Trail', status: 'published', phase: 'knockout', tournamentStage: 0 },
];

export function confirmedSeeds(snapshot, roster) {
  const rankings = snapshot?.confirmedPhaseOneRankings;
  if (!Array.isArray(rankings) || rankings.length < 16 ||
      rankings.some((entry) => entry.rankingVersion !== OFFICIAL_RANKING_VERSION)) return [];
  const eligible = new Map(roster.filter((team) => team.account === 'Enabled').map((team) => [team.id, team]));
  const ordered = [...rankings].sort((a, b) => a.rank - b.rank).slice(0, 16);
  if (ordered.some((entry, index) => entry.rank !== index + 1 || !Number.isFinite(entry.points) || !eligible.has(entry.teamId)) || new Set(ordered.map((entry) => entry.teamId)).size !== 16) return [];
  return ordered.map((entry) => ({ ...eligible.get(entry.teamId), rank: entry.rank, points: entry.points }));
}
