import { cinematicConfig, cinematicStandings } from "../leaderboard-cinematic/previewData";

// Replay a short sequence of solves, including moves across the seed boundary.
const events = [
  ["9", "easy"], ["12", "medium"], ["6", "hard"], ["15", "medium"],
  ["8", "hard"], ["11", "easy"], ["16", "medium"], ["14", "hard"],
  ["7", "hard"], ["13", "medium"], ["10", "easy"], ["5", "hard"],
];
const awards = { easy: 150, medium: 250, hard: 350 };
const capacity = cinematicStandings[0].solvedByDifficulty; // Full 12/12 solve.

export function applyDemoSolve(entries, [id, level]) {
  const team = entries.find((entry) => entry.id === id);
  if (!team || !(team.solvedByDifficulty[level] < capacity[level])) return entries;
  const counts = team.solvedByDifficulty;
  const updated = {
    ...team,
    solvedByDifficulty: { ...counts, [level]: counts[level] + 1 },
    solved: team.solved + 1,
    points: team.points + awards[level],
  };
  return entries
    .map((entry) => entry === team ? updated : entry)
    .sort((a, b) => b.points - a.points)
    .map((entry, index) => ({ ...entry, previousRank: entry.rank, rank: index + 1 }));
}

// A future socket adapter can publish complete snapshots with a server deadline.
// Only this demo source computes points and rankings locally.
export function subscribeDemo(publish) {
  let entries = cinematicStandings;
  let step = 0;
  const endsAt = Date.now() + cinematicConfig.initialTimerSeconds * 1000;
  publish({ entries, endsAt });
  const timer = window.setInterval(() => {
    if (Date.now() >= endsAt) {
      window.clearInterval(timer);
      return;
    }
    if (step === events.length) {
      entries = cinematicStandings;
      step = 0;
      publish({ entries, endsAt, replay: true });
      return;
    }
    const event = events[step++];
    entries = applyDemoSolve(entries, event);
    publish({ entries, endsAt, gain: { id: event[0], points: awards[event[1]] } });
  }, 10000);
  return () => window.clearInterval(timer);
}
