import assert from "node:assert/strict";
import { test } from "node:test";
import { buildDoubleElimination } from "../frontend/src/features/bracket/doubleElimination.js";
import { teams, snapshots } from "../frontend/src/features/bracket/previewData.js";

test("16 seeds enter once; 14 losses before the Winners Final feed distinct lower slots", () => {
  const { upper, lower, winnersFinal, placements } = buildDoubleElimination(teams);
  assert.deepEqual(upper.map(r => r.matches.length), [8, 4, 2, 1]);
  assert.deepEqual(lower.map(r => r.matches.length), [4, 4, 2, 2, 1]);
  const slots = m => [m.home, m.away];
  assert.deepEqual(new Set(upper[0].matches.flatMap(slots).map(s => s.team)), new Set(teams));
  const entries = lower.flatMap(r => r.matches.flatMap(slots)).filter(s => s.outcome === "loser");
  assert.deepEqual(entries.map(s => s.source).sort(), upper.slice(0, -1).flatMap(r => r.matches.map(m => m.id)).sort());
  assert.equal(winnersFinal.status, "upcoming");
  assert.equal(winnersFinal.dropTo, undefined);
  assert.deepEqual(placements, [null, null, null]);
});

test("unresolved slots cannot be scored and ties do not advance a team", () => {
  assert.throws(() => buildDoubleElimination(teams, { W9: [8, 4] }), /W9/);
  assert.throws(() => buildDoubleElimination(teams, { W1: [4, 4] }), /W1/);
  assert.throws(() => buildDoubleElimination(teams, { GF: [4, 3] }), /Unknown match/);
  const { winnersFinal, losersFinal } = buildDoubleElimination(teams, snapshots["In progress"]);
  assert.equal(winnersFinal.status, "upcoming");
  assert.equal(losersFinal.status, "upcoming");
});

test("each final independently determines its placements", () => {
  const open = snapshots["In progress"];
  const upper = buildDoubleElimination(teams, { ...open, W15: [4, 6] });
  assert.deepEqual(upper.placements, [upper.winnersFinal.away.team, upper.winnersFinal.home.team, null]);
  const lower = buildDoubleElimination(teams, { ...open, L13: [7, 5] });
  assert.deepEqual(lower.placements, [null, null, lower.losersFinal.home.team]);
});

test("28 cases resolve all places and every eliminated team has two losses", () => {
  const { upper, lower, placements } = buildDoubleElimination(teams, snapshots.Completed);
  const matches = [...upper, ...lower].flatMap(r => r.matches);
  assert.equal(matches.length, 28);
  assert.equal(new Set(matches.map(m => m.caseNumber)).size, 28);
  assert.equal(new Set(placements).size, 3);
  for (const team of teams) {
    const losses = matches.filter(m => m.loser === team).length;
    assert.equal(losses, team === placements[0] ? 0 : placements.includes(team) ? 1 : 2);
  }
  for (const match of matches) {
    for (const [id, team] of [[match.advanceTo, match.qualified], [match.dropTo, match.loser]]) {
      if (!id) continue;
      const to = matches.find(m => m.id === id);
      assert.ok(to.home.team === team || to.away.team === team);
    }
  }
});
