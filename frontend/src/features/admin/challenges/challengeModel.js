import { generateStarter, LANGUAGES, TYPES, validIdentifier } from './languages.js';
import { TOURNAMENT_STAGES, resolveTournamentStage } from '../tournament/tournamentSchedule.js';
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
  if (challenge.phase === 'sudden-death') {
    return { ...challenge, waveId: null, wave: '', tournamentStage: null,
      scoring: { initialPoints: 0, minimumPoints: 0, decayAmount: 0, decayInterval: 1, wrongPenalty: 0 } };
  }
  if (challenge.phase === 'knockout') {
    const supplied = challenge.tournamentStage;
    const stage = resolveTournamentStage(supplied);
    if (stage == null ? (!allowUnassigned || supplied != null) : !Number.isInteger(stage) || !TOURNAMENT_STAGES[stage]) {
      throw new Error(supplied == null ? 'Tournament stage is required before publication. Use Stage 1–7 or a canonical stage ID.' : 'Tournament stage is invalid. Select an existing Tournament Stage (Stage 1–7).');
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
  if (c.phase != null && !['phase-one', 'knockout', 'sudden-death'].includes(c.phase)) errors.push('Select a valid competition phase.');
  try { normalizeChallengeAssignment(c, waves, { allowUnassigned }); } catch (error) { errors.push(error.message); }
  if (!waves && !allowUnassigned && !['knockout', 'sudden-death'].includes(c.phase) && !text(c.wave) && !text(c.waveId)) errors.push('Wave is required before publication.');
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
  const s = c.phase === 'sudden-death' ? normalizeChallengeAssignment(c).scoring : c.scoring;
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

export function createChallengeAdapter({ publicStorage = null, privateStorage = null, legacyStorage = null, getWaves } = {}) {
  let records = [];
  let published = [];
  const publicKey = 'code-challenge-public-preview-v1';
  // Preserve the legacy key so full records from an existing admin tab can be migrated without deleting them.
  const privateKey = 'code-challenge-admin-session-v1';
  let stored = null;
  let storedPrivate = null;
  const listeners = new Set();
  const readRecords = (raw) => {
    const data = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(data)) throw new Error('Invalid administrator challenge data.');
    return data;
  };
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
    storedPrivate = privateStorage.getItem(privateKey);
    records = readRecords(storedPrivate);
    const legacyRaw = legacyStorage?.getItem(privateKey);
    if (legacyRaw) {
      const legacy = readRecords(legacyRaw);
      const missing = legacy.filter((item) => !records.some((record) => record.id.toLowerCase() === item.id.toLowerCase()));
      if (missing.length) {
        records = [...records, ...missing];
        privateStorage.setItem(privateKey, JSON.stringify(records));
        storedPrivate = privateStorage.getItem(privateKey);
      }
    }
  }
  readPublic();
  const readPrivate = () => {
    if (!privateStorage) return;
    const raw = privateStorage.getItem(privateKey);
    if (raw === storedPrivate) return;
    records = readRecords(raw);
    storedPrivate = raw;
  };
  const find = (id) => records.find((item) => item.id.toLowerCase() === String(id).toLowerCase());
  const adapter = {
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    refresh() { readPrivate(); readPublic(); listeners.forEach((listener) => listener()); },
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
      if (originalId && !find(originalId) && published.some((item) => item.id === originalId)) throw new Error('The full challenge record is missing. Reference solution and hidden tests cannot be recovered from the published preview.');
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
    importChallenges(challenges, status = 'draft') {
      if (!Array.isArray(challenges) || !challenges.length) throw new Error('No challenges to import.');
      if (!['draft', 'published'].includes(status)) throw new Error('Invalid import status.');
      const ids = new Set();
      const prepared = challenges.map((challenge) => {
        const next = clone(getWaves ? normalizeChallengeAssignment(challenge, getWaves(), { allowUnassigned: status !== 'published' }) : challenge);
        next.status = status;
        if (ids.has(next.id.toLowerCase())) throw new Error(`Duplicate identifier in import: ${next.id}`);
        ids.add(next.id.toLowerCase());
        return next;
      });
      const errors = prepared.flatMap((challenge) => validateChallenge(
        challenge, [...records, ...prepared], challenge.id,
        { allowUnassigned: status !== 'published', waves: getWaves?.() },
      ));
      if (errors.length) throw new Error(errors.join(' '));
      records = [...records, ...prepared];
      return clone(prepared);
    },
    publishDraftBatch() {
      const drafts = records.filter((item) => item.status === 'draft');
      if (!drafts.length) throw new Error('No imported draft challenges are available to publish.');
      const waves = getWaves?.();
      const prepared = drafts.map((challenge) => {
        const next = clone(normalizeChallengeAssignment(challenge, waves, { allowUnassigned: false }));
        next.status = 'published';
        return next;
      });
      const errors = prepared.flatMap((challenge) => validateChallenge(
        challenge, [...records, ...prepared], challenge.id, { allowUnassigned: false, waves },
      ));
      if (errors.length) throw new Error(errors.join(' '));
      records = records.map((record) => prepared.find((item) => item.id === record.id) || record);
      return clone(prepared);
    },
    replaceAllPublished(challenges) {
      if (!Array.isArray(challenges) || challenges.length !== 90) throw new Error('The rebuild must contain exactly 90 challenges.');
      const waves = getWaves?.();
      const ids = new Set();
      const prepared = challenges.map((challenge) => {
        const next = clone(normalizeChallengeAssignment(challenge, waves, { allowUnassigned: false }));
        next.status = 'published';
        const key = next.id.toLowerCase();
        if (ids.has(key)) throw new Error(`Duplicate identifier in rebuild: ${next.id}`);
        ids.add(key);
        return next;
      });
      const errors = prepared.flatMap((challenge) => validateChallenge(challenge, prepared, challenge.id, { allowUnassigned: false, waves }));
      if (errors.length) throw new Error(errors.join(' '));
      records = prepared;
      return clone(prepared);
    },
    remove(id, competition = null) {
      const hasOfficialRecord = competition && (
        (competition.submissions || []).some((item) => item.challengeId === id) ||
        (competition.transactions || []).some((item) => item.challengeId === id && ['award', 'penalty'].includes(item.type)) ||
        Object.keys(competition.awarded || {}).some((key) => key.includes(`"${id}"`))
      );
      if (hasOfficialRecord) throw new Error('This challenge has official submissions or results and cannot be deleted.');
      if (!find(id) && !published.some((item) => item.id === id)) throw new Error('Challenge not found.');
      records = records.filter((item) => item.id !== id);
      published = published.filter((item) => item.id !== id);
    },
    get: (id) => find(id) ? clone(find(id)) : null,
  };
  const saveRecord = adapter.save;
  for (const [name, method] of Object.entries(adapter)) {
    if (['subscribe', 'refresh', 'list', 'publicList', 'get'].includes(name)) continue;
    adapter[name] = (...args) => {
      if ((publicStorage && publicStorage.getItem(publicKey) !== stored) ||
          (privateStorage && privateStorage.getItem(privateKey) !== storedPrivate)) throw new Error('Challenges changed in another tab. Refresh and try again.');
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
        const affected = new Set([...before.filter((item) => !currentIds.has(item.id)), ...changed, ...(name === 'remove' ? [{ id: args[0] }] : [])].map((item) => item.id));
        const next = [...published.filter((item) => !affected.has(item.id)), ...changed.filter((item) => item.status === 'published').map(publishedChallengeProjection)];
        // The public preview must never be written if the full record cannot be saved.
        if (privateStorage) {
          const raw = JSON.stringify(records);
          privateStorage.setItem(privateKey, raw);
        }
        if (publicStorage) { const raw = JSON.stringify(next); publicStorage.setItem(publicKey, raw); stored = raw; }
        if (privateStorage) storedPrivate = JSON.stringify(records);
        published = next;
      } catch (error) {
        if (privateStorage && privateStorage.getItem(privateKey) !== storedPrivate &&
            (!publicStorage || publicStorage.getItem(publicKey) === stored)) {
          try {
            const previous = JSON.stringify(before);
            privateStorage.setItem(privateKey, previous);
            storedPrivate = previous;
          } catch { /* Report original failure. */ }
        }
        records = before; published = oldPublished;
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
    const normalized = challenge?.phase === 'knockout'
      ? { ...challenge, tournamentStage: resolveTournamentStage(challenge.tournamentStage) ?? challenge.tournamentStage }
      : challenge;
    const errors = validateChallenge(normalized, existing, '', { allowUnassigned: true, waves });
    if (challenge?.phase === 'knockout' && (challenge.waveId || String(challenge.wave ?? '').trim())) {
      errors.push('Knockout challenges accept a Tournament Stage, not a Wave assignment.');
    }
    if (challenge?.phase !== 'knockout' && challenge?.tournamentStage != null) {
      errors.push('Phase One challenges accept a Wave assignment, not a Tournament Stage.');
    }
    if (challenge?.phase === 'sudden-death' && (challenge.waveId || String(challenge.wave ?? '').trim())) {
      errors.push('Sudden Death challenges do not accept a Wave assignment.');
    }
    const conflict = !!ids[index] && (ids.filter((id) => id === ids[index]).length > 1 || existing.some((c) => c.id.toLowerCase() === ids[index]));
    if (ids[index] && ids.filter((id) => id === ids[index]).length > 1) errors.push('Duplicate identifier in import.');
    return { challenge: errors.length ? challenge : normalizeChallengeAssignment(normalized, waves, { allowUnassigned: true }), errors, conflict };
  });
}

export const importTemplate = {
  version: 1,
  challenges: [{
      ...emptyChallenge(), id: 'CASE-001', title: 'Add one', phase: 'phase-one', wave: 'Wave 1',
    statement: 'Return the input plus one.', constraints: 'Input is an integer.',
    examples: [{ input: '1', output: '2', explanation: 'One plus one equals two.' }],
    function: { name: 'addOne', parameters: [{ name: 'value', type: 'integer' }], returnType: 'integer' },
    reference: { language: 'python', solution: 'def addOne(value):\n    return value + 1' },
    publicTests: [{ args: [1], expected: 2 }], hiddenTests: [{ args: [2], expected: 3 }],
  }],
};

export function buildTestChallengeRegistry(waves = []) {
  if (!Array.isArray(waves) || waves.length < 3) throw new Error('The test rebuild requires three existing waves.');
  const scoring = { initialPoints: 100, decayInterval: 300, decayAmount: 10, minimumPoints: 10, wrongPenalty: 10 };
  const make = (id, phase, assignment) => ({
    ...emptyChallenge(), id, title: `Test challenge ${id}`, difficulty: 'Medium', phase,
    waveId: phase === 'phase-one' ? assignment : null, wave: '', tournamentStage: phase === 'knockout' ? assignment : null,
    statement: 'Return the input plus one.', constraints: 'The input is an integer.',
    examples: [{ input: '1', output: '2', explanation: 'One plus one equals two.' }],
    function: { name: `solve${id.replace(/[^A-Za-z0-9]/g, '')}`, parameters: [{ name: 'value', type: 'integer' }], returnType: 'integer' },
    reference: { language: 'python', solution: 'def solve(value):\n    return value + 1' },
    templates: {}, publicTests: [{ args: [1], expected: 2 }], hiddenTests: [{ args: [2], expected: 3 }],
    comparison: { mode: 'exact', tolerance: 0 }, scoring: { ...scoring }, status: 'published',
  });
  const result = [];
  waves.slice(0, 3).forEach((wave, waveIndex) => {
    for (let index = 0; index < (waveIndex ? 5 : 10); index += 1) {
      result.push(make(`TEST-P1-W${waveIndex + 1}-${String(index + 1).padStart(2, '0')}`, 'phase-one', wave.id));
    }
  });
  for (let stage = 0; stage < 7; stage += 1) {
    for (let index = 0; index < 10; index += 1) {
      result.push(make(`TEST-P2-S${stage + 1}-${String(index + 1).padStart(2, '0')}`, 'knockout', stage));
    }
  }
  return result;
}
