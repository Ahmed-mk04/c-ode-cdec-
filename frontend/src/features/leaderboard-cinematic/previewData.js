import { demoConfig, demoStandings } from "../leaderboard-c-ode/previewData";

// Fictional 12-problem set. Each problem has the same value for every team.
const problems = {
  easy: { count: 4, points: 150 },
  medium: { count: 5, points: 250 },
  hard: { count: 3, points: 350 },
};

const solvesByTeam = {
  1: { easy: 4, medium: 5, hard: 3 },
  2: { easy: 3, medium: 5, hard: 3 },
  3: { easy: 4, medium: 4, hard: 3 },
  4: { easy: 4, medium: 5, hard: 2 },
  5: { easy: 3, medium: 5, hard: 2 },
  6: { easy: 4, medium: 4, hard: 2 },
  7: { easy: 4, medium: 5, hard: 1 },
  8: { easy: 3, medium: 4, hard: 2 },
  9: { easy: 1, medium: 5, hard: 2 },
  10: { easy: 3, medium: 5, hard: 1 },
  11: { easy: 2, medium: 4, hard: 2 },
  12: { easy: 4, medium: 4, hard: 1 },
  13: { easy: 3, medium: 3, hard: 2 },
  14: { easy: 4, medium: 5, hard: 0 },
  15: { easy: 3, medium: 4, hard: 1 },
  16: { easy: 2, medium: 3, hard: 2 },
};

export const cinematicStandings = demoStandings
  .map((team) => {
    const solvedByDifficulty = solvesByTeam[team.id];
    let solved = 0;
    let points = 0;
    for (const [level, problem] of Object.entries(problems)) {
      const count = solvedByDifficulty[level];
      solved += count;
      points += count * problem.points;
    }
    return { ...team, solvedByDifficulty, solved, points };
  })
  .sort((a, b) => b.points - a.points)
  .map((entry, index) => ({ ...entry, rank: index + 1 }));

export const cinematicPhases = [
  { id: "global-ranking", label: "Global Ranking" },
  { id: "round-of-16", label: "Round of 16" },
  { id: "quarterfinals", label: "Quarterfinals" },
  { id: "semi-finals", label: "Semi-finals" },
  { id: "finals", label: "Finals" },
];

export const cinematicConfig = {
  currentPhaseId: "global-ranking",
  currentTeamId: demoConfig.currentTeamId,
  highSeedCount: demoConfig.highSeedCount,
  problemsTotal: Object.values(problems).reduce((sum, group) => sum + group.count, 0),
  initialTimerSeconds: demoConfig.initialTimerSeconds,
  updatedLabel: "Standings snapshot refreshed just now",
};
