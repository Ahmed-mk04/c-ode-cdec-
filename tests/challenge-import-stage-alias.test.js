import test from 'node:test';
import assert from 'node:assert/strict';
import { parseImport } from '../frontend/src/features/admin/challenges/challengeModel.js';
import { resolveTournamentStage } from '../frontend/src/features/admin/tournament/tournamentSchedule.js';

test('JSON import normalizes Stage 1 aliases', () => {
  const challenge = {
    id: 'ALIAS-01', title: 'Alias', difficulty: 'Easy', phase: 'knockout',
    tournamentStage: 'Stage 1', statement: 'Return input.', constraints: 'Integer.',
    examples: [{ input: '1', output: '1', explanation: 'Same.' }],
    function: { name: 'identity', parameters: [{ name: 'value', type: 'integer' }], returnType: 'integer' },
    reference: { language: 'python', solution: 'def identity(value):\n    return value' },
    templates: { python: 'def identity(value):\n    return value', c: '', cpp: '' },
    publicTests: [{ args: [1], expected: 1 }], hiddenTests: [{ args: [2], expected: 2 }],
    comparison: { mode: 'exact', tolerance: 0 },
    scoring: { initialPoints: 100, decayInterval: 1, decayAmount: 1, minimumPoints: 1, wrongPenalty: 0 },
  };
  assert.equal(resolveTournamentStage('Stage 1'), 0);
  const result = parseImport(JSON.stringify({ version: 1, challenges: [challenge] }));
  assert.deepEqual(result[0].errors, []);
  assert.equal(result[0].challenge.tournamentStage, 0);
});
