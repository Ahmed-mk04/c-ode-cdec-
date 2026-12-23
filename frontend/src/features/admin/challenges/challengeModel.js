import { generateStarter, LANGUAGES, TYPES, validIdentifier } from './languages.js';
import { TOURNAMENT_STAGES } from '../tournament/tournamentSchedule.js';
import { resolveWave } from './waveAssignment.js';

const clone = (value) => structuredClone(value);
const text = (value) => typeof value === 'string' && value.trim().length > 0;
export const emptyChallenge = () => ({
  id: '', title: '', difficulty: 'Medium', phase: 'phase-one', waveId: null, wave: '', tournamentStage: null, statement: '', constraints: '',
  examples: [{ input: '', output: '', explanation: '' }],
  function: { name: '', parameters: [{ name: '', type: 'integer' }], returnType: 'integer' },
  reference: { language: 'python', solution: '' }, templates: {},
  publicTests: [], hiddenTests: [],
  comparison: { mode: 'exact', tolerance: 0 },
  scoring: { initialPoints: 100, decayInterval: 300, decayAmount: 10, minimumPoints: 10, wrongPenalty: 0 },
  status: 'draft',
});
const checkValue = (value, type) => type === 'integer' ? Number.isSafeInteger(value)
  : type === 'string' ? typeof value === 'string'
    : type === 'boolean' ? typeof value === 'boolean' : false;

export function normalizeChallengeAssignment(challenge, waves, { allowUnassigned = false } = {}) {
  if (challenge.phase === 'knockout') {
    const stage = challenge.tournamentStage;
    if (stage == null ? !allowUnassigned : !Number.isInteger(stage) || !TOURNAMENT_STAGES[stage]) {
      throw new Error(stage == null ? 'Tournament stage is required before publication.' : 'Tournament stage is invalid. Select an existing Tournament Stage.');
    }
    return { ...challenge, tournamentStage: stage ?? null, waveId: null, wave: '' };
  }
  if (!waves) return challenge;
  const { wave, error } = resolveWave(challenge, waves);
  if (error) throw new Error(error);
  if (!wave && !allowUnassigned) throw new Error('Wave is required before publication.');
  return { ...challenge, waveId: wave?.id ?? null, wave: wave?.name ?? '', tournamentStage: null };
}

export function validateChallenge(c, existing = [], excludeId = '', { allowUnassigned = false, waves } = {}) {
  const errors = [];
  if (!c || typeof c !== 'object' || Array.isArray(c)) return ['Challenge must be an object.'];
  if (!text(c.id) || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(c.id)) errors.push('Case identifier must contain letters, numbers, hyphens or underscores.');
  else if (existing.some((item) => item.id !== excludeId && item.id.toLowerCase() === c.id.toLowerCase())) errors.push('Case identifier already exists.');
  if (!text(c.title)) errors.push('Title is required.');
  if (!text(c.statement)) errors.push('Problem statement is required.');
  if (!text(c.difficulty)) errors.push('Difficulty is required.');
  if (c.phase != null && !['phase-one', 'knockout'].includes(c.phase)) errors.push('Select a valid competition phase.');
  try { normalizeChallengeAssignment(c, waves, { allowUnassigned }); } catch (error) { errors.push(error.message); }
  if (!waves && !allowUnassigned && c.phase !== 'knockout' && !text(c.wave) && !text(c.waveId)) errors.push('Wave is required before publication.');
  if (!text(c.constraints)) errors.push('Constraints are required.');
  if (!Array.isArray(c.examples) || !c.examples.length || c.examples.some((e) => !e || !text(e.input) || !text(e.output) || !text(e.explanation))) errors.push('Provide at least one complete example (input, output and explanation).');
  const fn = c.function;
  if (!fn || !validIdentifier(fn.name)) errors.push('Function name must be a portable lowercase-leading identifier.');
  if (!Array.isArray(fn?.parameters)) errors.push('Function parameters must be an array.');
  else {
    const names = fn.parameters.map((p) => p?.name);
    if (fn.parameters.some((p) => !validIdentifier(p?.name) || !TYPES.includes(p?.type)) || new Set(names).size !== names.length) errors.push('Parameters require unique portable names and supported types.');
  }
  if (!TYPES.includes(fn?.returnType)) errors.push('Return type is unsupported.');
  if (!LANGUAGES.some((lang) => lang.id === c.reference?.language) || !text(c.reference?.solution)) errors.push('Reference solution and registered language are required.');
  if (!c.templates || typeof c.templates !== 'object' || Array.isArray(c.templates) || Object.entries(c.templates).some(([key, value]) => !LANGUAGES.some((lang) => lang.id === key) || typeof value !== 'string')) errors.push('Starter templates must be an object of registered languages and text.');
  for (const kind of ['publicTests', 'hiddenTests']) {
    if (!Array.isArray(c[kind]) || !c[kind].length) { errors.push(`At least one ${kind === 'publicTests' ? 'public' : 'hidden'} test is required.`); continue; }
    c[kind].forEach((test, index) => {
      if (!test || !Array.isArray(test.args) || !Array.isArray(fn?.parameters) || test.args.length !== fn.parameters.length || test.args.some((arg, i) => !checkValue(arg, fn.parameters[i]?.type))) errors.push(`${kind} #${index + 1}: arguments must match parameter types and count.`);
      if (!test || !checkValue(test.expected, fn?.returnType)) errors.push(`${kind} #${index + 1}: expected output must match return type.`);
    });
  }
  if (!['exact', 'unordered', 'numeric-tolerance'].includes(c.comparison?.mode)) errors.push('Select a valid output comparator.');
  if (c.comparison?.mode === 'unordered') errors.push('Unordered comparison requires a supported collection return type; collections are not yet supported.');
  if (c.comparison?.mode === 'numeric-tolerance' && (fn?.returnType !== 'integer' || typeof c.comparison.tolerance !== 'number' || !Number.isFinite(c.comparison.tolerance) || c.comparison.tolerance < 0)) errors.push('Numeric tolerance requires an integer return and a non-negative finite tolerance.');
  const s = c.scoring;
  if (!s || !['initialPoints', 'decayInterval', 'decayAmount', 'minimumPoints', 'wrongPenalty'].every((key) => Number.isSafeInteger(s[key]) && s[key] >= 0) || s.decayInterval === 0 || s.minimumPoints > s.initialPoints) errors.push('Scoring requires non-negative integers, a positive decay interval, and minimum points no greater than initial points.');
  return errors;
}

export function contestantProjection(c, language = 'python') {
  return {
    id: c.id, title: c.title, difficulty: c.difficulty, wave: c.wave,
    statement: c.statement, constraints: c.constraints,
    examples: (c.examples || []).map(({ input, output, explanation }) => ({ input, output, explanation })),
    starterCode: c.templates?.[language] || generateStarter(c.function, language),
  };
}

// Explicit allowlist: this projection never contains hidden tests or solutions.
export function publishedChallengeProjection(c) {
  return {
    id: c.id, title: c.title, difficulty: c.difficulty, status: 'published',
    phase: c.phase ?? null, waveId: c.waveId ?? null, wave: c.wave ?? '', tournamentStage: c.tournamentStage ?? null,
    statement: c.statement, constraints: c.constraints,
    examples: (c.examples || []).map(({ input, output, explanation }) => ({ input, output, explanation })),
    publicTests: (c.publicTests || []).map(({ args, expected }) => ({ args: clone(args), expected })),
    function: { name: c.function.name, parameters: c.function.parameters.map(({ name, type }) => ({ name, type })), returnType: c.function.returnType },
    templates: Object.fromEntries(['python', 'c', 'cpp'].filter((key) => typeof c.templates?.[key] === 'string').map((key) => [key, c.templates[key]])),
    scoring: {
      ...Object.fromEntries(['initialPoints', 'decayInterval', 'decayAmount', 'minimumPoints'].map((key) => [key, c.scoring[key]])),
      // The published penalty is a mock scoring rule, rather than judge data.
      wrongPenalty: c.scoring.wrongPenalty ?? 0,
    },
  };
}

export function createChallengeAdapter({ publicStorage = null, privateStorage = null, getWaves } = {}) {
  let records = [];
  let published = [];
  const publicKey = 'code-challenge-public-preview-v1';
  const privateKey = 'code-challenge-admin-session-v1';
  let stored = null;
  const listeners = new Set();
  const readPublic = () => {
    if (!publicStorage) return;
    const raw = publicStorage.getItem(publicKey);
    if (raw === stored) return;
    const data = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(data)) throw new Error('Invalid published challenge preview.');
    published = data.filter((item) => item.status === 'published').map(publishedChallengeProjection);
    stored = raw;
  };
  if (privateStorage) {
    const raw = privateStorage.getItem(privateKey);
    if (raw) {
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) throw new Error('Invalid administrator challenge session.');
      records = data;
    }
  }
  readPublic();
  const find = (id) => records.find((item) => item.id.toLowerCase() === String(id).toLowerCase());
  const adapter = {
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    refresh() { readPublic(); listeners.forEach((listener) => listener()); },
    publicList: () => clone(published),
    list: () => clone([...records, ...published.filter((item) => !find(item.id)).map((item) => ({ ...item, _publicOnly: true }))]),
    renameWave(previous, next, waveId, waves) {
      const legacyMatch = (item) => item.phase !== 'knockout' && !item.waveId &&
        (waves ? resolveWave(item, waves).wave?.id === waveId : item.wave === previous);
      if (published.some((item) => legacyMatch(item) && !find(item.id))) throw new Error('Rename this wave from the administrator tab that owns its legacy challenges.');
      records = records.map((item) => legacyMatch(item) ? { ...item, waveId, wave: next } : item);
    },
    updateScoringBatch(changes) {
      if (!Array.isArray(changes) || !changes.length) throw new Error('Select at least one challenge.');
      const ids = new Set();
      const updated = changes.map(({ id, scoring, scoringMode, scoringProfileId }) => {
        if (ids.has(id)) throw new Error('Duplicate challenge in update.');
        ids.add(id);
        const current = records.find((item) => item.id === id);
        if (!current) throw new Error(`Challenge not found: ${id}`);
        const s = scoring;
        if (!s || !['initialPoints', 'decayInterval', 'decayAmount', 'minimumPoints', 'wrongPenalty'].every((key) => Number.isSafeInteger(s[key]) && s[key] >= 0) || s.decayInterval === 0 || s.minimumPoints > s.initialPoints) throw new Error(`Invalid scoring for ${id}.`);
        if (!['override', 'profile', 'global'].includes(scoringMode)) throw new Error('Invalid scoring source.');
        const next = { ...current, scoring: clone(s), scoringMode, scoringProfileId: scoringMode === 'profile' ? scoringProfileId : null };
        if (next.status === 'published') {
          const errors = validateChallenge(next, records, id);
          if (errors.length) throw new Error(errors.join(' '));
        }
        return next;
      });
      records = records.map((record) => updated.find((item) => item.id === record.id) || record);
      return clone(updated);
    },
    save(challenge, originalId = '') {
      if (!challenge || !text(challenge.id)) throw new Error('Case identifier is required to save a draft.');
      if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(challenge.id)) throw new Error('Invalid case identifier.');
      if (originalId && !find(originalId) && published.some((item) => item.id === originalId)) throw new Error('This mock challenge can only be edited in the administrator tab that created it.');
      if (records.some((item) => item.id.toLowerCase() === challenge.id.toLowerCase() && item.id !== originalId)) throw new Error('Case identifier already exists.');
      if (published.some((item) => item.id.toLowerCase() === challenge.id.toLowerCase() && item.id !== originalId && !find(item.id))) throw new Error('Case identifier already exists.');
      const next = clone(getWaves && challenge.status !== 'archived'
        ? normalizeChallengeAssignment(challenge, getWaves(), { allowUnassigned: challenge.status !== 'published' })
        : challenge);
      if (next.status === 'published') {
        const errors = validateChallenge(next, records, originalId);
        if (errors.length) throw new Error(errors.join(' '));
      }
      records = [...records.filter((item) => item.id !== originalId), next];
      return clone(next);
    },
    importDrafts(challenges) {
      return challenges.map((challenge) => saveRecord({ ...challenge, status: 'draft' }));
    },
    remove(id) { if (!find(id) && published.some((item) => item.id === id)) throw new Error('This mock challenge can only be removed in the administrator tab that created it.'); records = records.filter((item) => item.id !== id); },
    get: (id) => find(id) ? clone(find(id)) : null,
  };
  const saveRecord = adapter.save;
  for (const [name, method] of Object.entries(adapter)) {
    if (['subscribe', 'refresh', 'list', 'publicList', 'get'].includes(name)) continue;
    adapter[name] = (...args) => {
      if (publicStorage && publicStorage.getItem(publicKey) !== stored) throw new Error('Challenges changed in another tab. Refresh and try again.');
      const before = clone(records);
      const oldPublished = published;
      let result;
      try {
        result = method(...args);
        const previous = new Map(before.map((item) => [item.id, JSON.stringify(item)]));
        const changed = records.filter((item) => previous.get(item.id) !== JSON.stringify(item) ||
          (name === 'save' && item.id === result?.id && item.status === 'published' &&
            published.find((entry) => entry.id === item.id)?.scoring.wrongPenalty !== item.scoring.wrongPenalty));
        const currentIds = new Set(records.map((item) => item.id));
        const affected = new Set([...before.filter((item) => !currentIds.has(item.id)), ...changed].map((item) => item.id));
        const next = [...published.filter((item) => !affected.has(item.id)), ...changed.filter((item) => item.status === 'published').map(publishedChallengeProjection)];
        if (privateStorage) privateStorage.setItem(privateKey, JSON.stringify(records));
        if (publicStorage) { const raw = JSON.stringify(next); publicStorage.setItem(publicKey, raw); stored = raw; }
        published = next;
      } catch (error) {
        records = before; published = oldPublished;
        if (privateStorage) { try { privateStorage.setItem(privateKey, JSON.stringify(before)); } catch { /* Report original failure. */ } }
        throw error;
      }
      listeners.forEach((listener) => listener());
      return result;
    };
  }
  return adapter;
}

export function parseImport(raw, existing = [], waves = []) {
  let data;
  try { data = JSON.parse(raw); } catch { throw new Error('Invalid JSON file.'); }
  if (!data || data.version !== 1) throw new Error('Expected version 1 import schema.');
  const challenges = data.challenges ?? (data.challenge ? [data.challenge] : null);
  if (!Array.isArray(challenges) || !challenges.length) throw new Error('Expected a challenge or non-empty challenges array.');
  const ids = challenges.map((c) => typeof c?.id === 'string' ? c.id.toLowerCase() : '');
  return challenges.map((challenge, index) => {
    const errors = validateChallenge(challenge, existing, '', { allowUnassigned: true, waves });
    if (challenge?.phase === 'knockout' && (challenge.waveId || String(challenge.wave ?? '').trim())) {
      errors.push('Knockout challenges accept a Tournament Stage, not a Wave assignment.');
    }
    if (challenge?.phase !== 'knockout' && challenge?.tournamentStage != null) {
      errors.push('Phase One challenges accept a Wave assignment, not a Tournament Stage.');
    }
    const conflict = !!ids[index] && (ids.filter((id) => id === ids[index]).length > 1 || existing.some((c) => c.id.toLowerCase() === ids[index]));
    if (ids[index] && ids.filter((id) => id === ids[index]).length > 1) errors.push('Duplicate identifier in import.');
    return { challenge: errors.length ? challenge : normalizeChallengeAssignment(challenge, waves, { allowUnassigned: true }), errors, conflict };
  });
}

export const importTemplate = {
  version: 1,
  challenges: [{
    ...emptyChallenge(), id: 'CASE-001', title: 'Add one', wave: 'Wave 1',
    statement: 'Return the input plus one.', constraints: 'Input is an integer.',
    examples: [{ input: '1', output: '2', explanation: 'One plus one equals two.' }],
    function: { name: 'addOne', parameters: [{ name: 'value', type: 'integer' }], returnType: 'integer' },
    reference: { language: 'python', solution: 'def addOne(value):\n    return value + 1' },
    publicTests: [{ args: [1], expected: 2 }], hiddenTests: [{ args: [2], expected: 3 }],
  }],
};
