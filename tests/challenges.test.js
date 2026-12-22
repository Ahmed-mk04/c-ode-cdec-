import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { contestantProjection, createChallengeAdapter, emptyChallenge, importTemplate, parseImport, validateChallenge } from '../frontend/src/features/admin/challenges/challengeModel.js';
import { generateStarter, LANGUAGES, TYPES } from '../frontend/src/features/admin/challenges/languages.js';

const sample = () => structuredClone(importTemplate.challenges[0]);
describe('Challenge management mock model', () => {
  it('validates complete records and preserves incomplete drafts', () => {
    const adapter = createChallengeAdapter();
    const draft = { ...emptyChallenge(), id: 'draft-1' };
    adapter.save(draft);
    assert.equal(adapter.get('draft-1').status, 'draft');
    assert.throws(() => adapter.save({ ...draft, status: 'published' }, draft.id));
    assert.deepEqual(validateChallenge(sample()), []);
    const challenge = sample(); challenge.status = 'published';
    adapter.save(challenge);
    assert.equal(adapter.get(challenge.id).status, 'published');
    challenge.title = 'Updated';
    adapter.save(challenge, challenge.id);
    assert.equal(adapter.get(challenge.id).title, 'Updated');
  });
  it('rejects duplicate identifiers regardless of case', () => {
    const adapter = createChallengeAdapter(); adapter.save(sample());
    assert.throws(() => adapter.save({ ...sample(), id: 'case-001' }), /already exists/);
  });
  it('validates both test groups, types, comparison and scoring', () => {
    const challenge = sample();
    challenge.publicTests[0].args = ['wrong'];
    challenge.hiddenTests[0].expected = false;
    challenge.scoring.minimumPoints = challenge.scoring.initialPoints + 1;
    challenge.comparison = { mode: 'numeric-tolerance', tolerance: -1 };
    const errors = validateChallenge(challenge).join(' ');
    assert.match(errors, /publicTests/); assert.match(errors, /hiddenTests/);
    assert.match(errors, /Scoring/); assert.match(errors, /tolerance/);
    challenge.comparison = { mode: 'unordered' };
    assert.match(validateChallenge(challenge).join(' '), /collection/);
  });
  it('isolates contestant preview data', () => {
    const challenge = sample();
    challenge.examples[0].hiddenTests = challenge.hiddenTests;
    challenge.examples[0].reference = challenge.reference;
    const projection = contestantProjection(challenge);
    assert.equal(projection.title, challenge.title);
    assert.equal(Object.hasOwn(projection, 'hiddenTests'), false);
    assert.equal(Object.hasOwn(projection, 'publicTests'), false);
    assert.equal(Object.hasOwn(projection, 'reference'), false);
    assert.deepEqual(Object.keys(projection.examples[0]), ['input', 'output', 'explanation']);
    assert.ok(!JSON.stringify(projection).includes(challenge.reference.solution));
  });
});

describe('JSON import', () => {
  it('accepts versioned single and multi-challenge input', () => {
    assert.equal(parseImport(JSON.stringify(importTemplate))[0].errors.length, 0);
    assert.equal(parseImport(JSON.stringify({ version: 1, challenge: sample() }))[0].errors.length, 0);
    const second = { ...sample(), id: 'CASE-002' };
    assert.ok(parseImport(JSON.stringify({ version: 1, challenges: [sample(), second] })).every((entry) => !entry.conflict && !entry.errors.length));
  });
  it('rejects malformed JSON, invalid schema and invalid tests', () => {
    assert.throws(() => parseImport('{'), /Invalid JSON/);
    assert.throws(() => parseImport('{"version":2}'), /version 1/);
    const challenge = sample(); challenge.hiddenTests = [{ args: [], expected: 'wrong' }];
    assert.ok(parseImport(JSON.stringify({ version: 1, challenge }))[0].errors.length);
  });
  it('marks all duplicate and existing identifiers as conflicts', () => {
    const a = sample(); const b = { ...sample(), id: a.id.toLowerCase() };
    assert.ok(parseImport(JSON.stringify({ version: 1, challenges: [a, b] })).every((item) => item.conflict));
    assert.equal(parseImport(JSON.stringify(importTemplate), [a])[0].conflict, true);
  });
});

describe('Starter registry', () => {
  it('provides templates for 20 languages without claiming execution', () => {
    assert.equal(LANGUAGES.length, 20);
    for (const language of LANGUAGES) {
      assert.equal(language.executionSupported, false);
      assert.ok(generateStarter(sample().function, language.id).includes('addOne'), language.id);
    }
  });
  it('supports scalar mappings and rejects unsupported types and invalid identifiers', () => {
    for (const type of TYPES) for (const language of LANGUAGES) {
      assert.ok(generateStarter({ name: 'solve', parameters: [{ name: 'value', type }], returnType: type }, language.id));
    }
    assert.throws(() => generateStarter({ name: 'solve', parameters: [], returnType: 'integer[]' }, 'python'), /Unsupported type mapping/);
    assert.throws(() => generateStarter({ name: 'class', parameters: [], returnType: 'integer' }, 'python'), /identifier/);
    assert.throws(() => generateStarter({ name: 'int', parameters: [], returnType: 'integer' }, 'c'), /identifier/);
    assert.throws(() => generateStarter({ name: 'solve', parameters: [null], returnType: 'integer' }, 'python'), /identifiers/);
    assert.throws(() => generateStarter({ name: 'solve', parameters: [{ name: 'x', type: 'integer' }, { name: 'x', type: 'integer' }], returnType: 'integer' }, 'python'), /unique/);
  });
});
