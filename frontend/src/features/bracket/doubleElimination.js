// Inputs are in seed order. Each slot keeps its source even before a team qualifies.
export function buildDoubleElimination(teams, results = {}, suddenDeathWinners = {}) {
  if (teams.length !== 16 || new Set(teams.map(team => team.id)).size !== 16) {
    throw new Error("The bracket requires 16 distinct teams.");
  }

  const seed = n => ({ team: teams[n - 1] });
  const advance = (match, outcome = "winner") => ({
    team: outcome === "winner" ? match.qualified : match.loser,
    source: match.id,
    outcome,
  });
  const drop = match => advance(match, "loser");

  function play(id, first, second) {
    const scores = results[id];
    const finished = scores != null;
    const tieWinner = suddenDeathWinners[id]?.winnerId;
    const resolvedTie = scores?.[0] === scores?.[1] &&
      [first.team?.id, second.team?.id].includes(tieWinner) && tieWinner != null;
    if (finished && (!first.team || !second.team || !Array.isArray(scores) ||
      scores.length !== 2 || !scores.every(Number.isFinite) || (scores[0] === scores[1] && !resolvedTie))) {
      throw new Error(`Invalid or premature result for ${id}`);
    }
    const winner = finished ? (resolvedTie ? (first.team.id === tieWinner ? "home" : "away") : (scores[0] > scores[1] ? "home" : "away")) : null;
    const sides = {
      home: { ...first, score: scores?.[0] ?? null },
      away: { ...second, score: scores?.[1] ?? null },
    };
    return {
      id, ...sides, winner,
      status: finished ? "finished" : "upcoming",
      qualified: winner ? sides[winner].team : null,
      loser: winner ? sides[winner === "home" ? "away" : "home"].team : null,
    };
  }

  function pair(prefix, start, slots) {
    return Array.from({ length: slots.length / 2 }, (_, i) =>
      play(`${prefix}${start + i}`, slots[2 * i], slots[2 * i + 1]));
  }
  const winners = matches => matches.map(match => advance(match));
  const round = (name, matches) => ({ name, matches });
  const w1 = pair("W", 1, [1,16,8,9,4,13,5,12,2,15,7,10,3,14,6,11].map(seed));
  const w2 = pair("W", 9, winners(w1));
  const w3 = pair("W", 13, winners(w2));
  const w4 = play("W15", ...winners(w3));

  // Alternate consolidation rounds with crossovers from the upper bracket.
  // Swap halves on entry to delay repeat pairings.
  const l1 = pair("L", 1, w1.map(drop));
  const l2 = l1.map((m, i) => play(`L${5 + i}`, advance(m), drop(w2[3 - i])));
  const l3 = pair("L", 9, winners(l2));
  const l4 = l3.map((m, i) => play(`L${11 + i}`, advance(m), drop(w3[1 - i])));
  const l5 = play("L13", ...winners(l4));

  const upper = [round("Round of 16", w1), round("Quarterfinals", w2),
    round("Semifinals", w3), round("Winners Final", [w4])];
  const lower = [round("Round 1", l1), round("Round 2", l2), round("Round 3", l3),
    round("Round 4", l4), round("Losers Final", [l5])];

  // C-ODE's two finals are terminal: the Winners Final runner-up places second.
  const all = [...upper, ...lower].flatMap(r => r.matches);
  const byId = new Map(all.map(m => [m.id, m]));
  for (const id of Object.keys(results)) {
    if (!byId.has(id)) throw new Error(`Unknown match: ${id}`);
  }
  for (const [i, match] of all.entries()) {
    match.caseNumber = i + 1;
    for (const slot of [match.home, match.away]) {
      if (!slot.source) continue;
      const source = byId.get(slot.source);
      if (slot.outcome === "loser") source.dropTo = match.id;
      else source.advanceTo = match.id;
    }
  }
  return {
    upper, lower,
    winnersFinal: w4, losersFinal: l5,
    placements: [w4.qualified, w4.loser, l5.qualified],
  };
}
