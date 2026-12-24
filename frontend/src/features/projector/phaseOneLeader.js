export function officialPhaseOneLeader(competition, roster) {
  if (!['phase-one-ended', 'knockout', 'completed'].includes(competition?.phase)) return null;
  const confirmed = competition.confirmedPhaseOneRankings;
  if (!Array.isArray(confirmed)) return null;
  const first = confirmed.find((entry) => entry.rank === 1);
  if (!first || !Number.isFinite(first.points) || !Number.isFinite(first.solved)) return null;
  const team = roster.find((entry) => entry.id === first.teamId);
  if (!team?.name) return null;
  return { ...team, rank: first.rank, points: first.points, solved: first.solved };
}
