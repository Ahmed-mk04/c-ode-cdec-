export const OFFICIAL_RANKING_VERSION = 2;
const incorrect = new Set(['wrong-answer', 'compilation-error', 'runtime-error', 'time-limit-exceeded', 'memory-limit-exceeded']);

export function phaseOneCriteria(teams, submissions = []) {
  const records = new Map(teams.map((team) => [team.id, { solved: new Set(), incorrect: 0, lastAcceptedAt: null }]));
  for (const item of submissions) {
    if (item.phase !== 'phase-one' || item.practice || !records.has(item.teamId)) continue;
    const record = records.get(item.teamId);
    if (item.verdict === 'accepted') {
      if (item.challengeId) record.solved.add(item.challengeId);
      const time = Number.isFinite(item.at) ? item.at : Date.parse(item.time);
      if (Number.isFinite(time)) record.lastAcceptedAt = Math.max(record.lastAcceptedAt ?? -Infinity, time);
    } else if (incorrect.has(item.verdict)) record.incorrect += 1;
  }
  return new Map(teams.map((team) => {
    const record = records.get(team.id);
    return [team.id, {
      solved: record.solved.size || (!submissions.some((item) => item.phase === 'phase-one' && item.teamId === team.id && item.verdict === 'accepted') ? team.solved ?? 0 : 0),
      incorrect: record.incorrect,
      lastAcceptedAt: record.lastAcceptedAt,
    }];
  }));
}

export function comparePhaseOne(a, b, criteria) {
  const first = criteria.get(a.id);
  const second = criteria.get(b.id);
  const acceptance = first.lastAcceptedAt === second.lastAcceptedAt ? 0 :
    (first.lastAcceptedAt ?? Infinity) - (second.lastAcceptedAt ?? Infinity);
  return b.points - a.points || second.solved - first.solved ||
    first.incorrect - second.incorrect || acceptance;
}

export function officialPhaseOneOrder(teams, submissions = [], random = Math.random) {
  const active = teams.filter((team) => team.active);
  const criteria = phaseOneCriteria(active, submissions);
  const sorted = [...active].sort((a, b) => comparePhaseOne(a, b, criteria));
  const draws = [];
  for (let start = 0; start < sorted.length;) {
    let end = start + 1;
    while (end < sorted.length && comparePhaseOne(sorted[start], sorted[end], criteria) === 0) end += 1;
    if (end - start > 1) {
      const group = sorted.slice(start, end);
      const teamIds = group.map((team) => team.id);
      for (let i = group.length - 1; i > 0; i -= 1) {
        const choice = Math.floor(random() * (i + 1));
        [group[i], group[choice]] = [group[choice], group[i]];
      }
      sorted.splice(start, group.length, ...group);
      draws.push({ teamIds, order: group.map((team) => team.id), startRank: start + 1 });
    }
    start = end;
  }
  return { order: sorted.map((team, index) => ({
    teamId: team.id, rank: index + 1, points: team.points,
    solved: criteria.get(team.id).solved, incorrect: criteria.get(team.id).incorrect,
    lastAcceptedAt: criteria.get(team.id).lastAcceptedAt, rankingVersion: OFFICIAL_RANKING_VERSION,
  })), draws };
}

export function rankActiveTeams(teams, competition = null, roster = null) {
  const enabled = roster && new Set(roster.filter((team) => team.account === 'Enabled').map((team) => team.id));
  const active = teams.filter((team) => team.active && (!enabled || enabled.has(team.id)));
  const confirmed = competition?.confirmedPhaseOneRankings;
  if (Array.isArray(confirmed) && ['phase-one-ended', 'knockout', 'completed'].includes(competition.phase)) {
    const byId = new Map(active.map((team) => [team.id, team]));
    return confirmed.map((entry) => byId.get(entry.teamId) && ({
      ...byId.get(entry.teamId), rank: entry.rank, points: entry.points, solved: entry.solved,
      incorrect: entry.incorrect, lastAcceptedAt: entry.lastAcceptedAt,
    })).filter(Boolean);
  }
  const criteria = phaseOneCriteria(active, competition?.submissions);
  const ordered = [...active].sort((a, b) => comparePhaseOne(a, b, criteria) || String(a.id).localeCompare(String(b.id)));
  let rank = 1;
  return ordered.map((team, index) => {
    if (index && comparePhaseOne(team, ordered[index - 1], criteria) !== 0) rank = index + 1;
    return { ...team, rank, solved: criteria.get(team.id).solved,
      provisionalTie: index > 0 && comparePhaseOne(team, ordered[index - 1], criteria) === 0 ||
        index < ordered.length - 1 && comparePhaseOne(team, ordered[index + 1], criteria) === 0 };
  });
}
