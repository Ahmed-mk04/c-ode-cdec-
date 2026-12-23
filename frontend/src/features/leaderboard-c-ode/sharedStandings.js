export function rankActiveTeams(teams) {
  return teams.filter((team) => team.active)
    .sort((a, b) => b.points - a.points)
    .map((team, index) => ({ ...team, rank: index + 1 }));
}
