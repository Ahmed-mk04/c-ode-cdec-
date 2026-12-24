import test from 'node:test';
import assert from 'node:assert/strict';
import { officialPhaseOneLeader } from '../frontend/src/features/projector/phaseOneLeader.js';
import { createCompetitionMock } from '../frontend/src/features/admin/competition/competitionMock.js';

test('projector leader is frozen confirmed rank 1, not a live or demo ranking', () => {
  const roster = [
    { id: 'A', name: 'Alpha', emblem: '/alpha.svg', members: ['A 1', 'A 2'] },
    { id: 'B', name: 'Bravo', emblem: '/bravo.svg', members: ['B 1', 'B 2'] },
  ];
  const store = new Map();
  const storage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  const control = createCompetitionMock({ teams: roster, storage });
  const snapshot = () => createCompetitionMock({ teams: roster, storage }).snapshot();
  assert.equal(officialPhaseOneLeader(snapshot(), roster), null);
  control.transition('startPhaseOne');
  control.adjust('B', 400, 'Phase One result');
  control.transition('endPhaseOne');
  assert.equal(officialPhaseOneLeader(snapshot(), roster), null);
  control.confirmPhaseOneRankings();
  const leader = officialPhaseOneLeader(snapshot(), roster);
  assert.equal(leader.id, 'B');
  assert.equal(leader.name, 'Bravo');
  assert.equal(leader.emblem, '/bravo.svg');
  assert.equal(leader.rank, 1);
  assert.equal(leader.points, 400);
  control.adjust('A', 900, 'Later adjustment');
  assert.equal(officialPhaseOneLeader(snapshot(), roster).id, 'B');
  control.resetCompetition();
  assert.equal(officialPhaseOneLeader(snapshot(), roster), null);
  assert.equal(officialPhaseOneLeader({ ...snapshot(), phase: 'phase-one-ended', confirmedPhaseOneRankings: [{ teamId: 'A', rank: 1, points: 900, solved: 1 }] }, roster)?.id, 'A');
  assert.equal(officialPhaseOneLeader({ ...snapshot(), confirmedPhaseOneRankings: [{ teamId: 'A', rank: 1, points: 900, solved: 1 }] }, roster), null);
});
