import { generateStarter, LANGUAGES, TYPES, validIdentifier } from './languages.js';

const clone = (value) => structuredClone(value);
const text = (value) => typeof value === 'string' && value.trim().length > 0;
export const emptyChallenge = () => ({
  id: '', title: '', difficulty: 'Medium', wave: '', statement: '', constraints: '',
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

export function validateChallenge(c, existing = [], excludeId = '') {
  const errors = [];
  if (!c || typeof c !== 'object' || Array.isArray(c)) return ['Challenge must be an object.'];
  if (!text(c.id) || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(c.id)) errors.push('Case identifier must contain letters, numbers, hyphens or underscores.');
  else if (existing.some((item) => item.id !== excludeId && item.id.toLowerCase() === c.id.toLowerCase())) errors.push('Case identifier already exists.');
  if (!text(c.title)) errors.push('Title is required.');
  if (!text(c.statement)) errors.push('Problem statement is required.');
  if (!text(c.difficulty)) errors.push('Difficulty is required.');
  if (!text(c.wave)) errors.push('Wave is required.');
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

export function createChallengeAdapter() {
  let records = [];
  const find = (id) => records.find((item) => item.id.toLowerCase() === String(id).toLowerCase());
  return {
    list: () => clone(records),
    save(challenge, originalId = '') {
      if (!challenge || !text(challenge.id)) throw new Error('Case identifier is required to save a draft.');
      if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(challenge.id)) throw new Error('Invalid case identifier.');
      if (records.some((item) => item.id.toLowerCase() === challenge.id.toLowerCase() && item.id !== originalId)) throw new Error('Case identifier already exists.');
      const next = clone(challenge);
      if (next.status === 'published') {
        const errors = validateChallenge(next, records, originalId);
        if (errors.length) throw new Error(errors.join(' '));
      }
      records = [...records.filter((item) => item.id !== originalId), next];
      return clone(next);
    },
    remove(id) { records = records.filter((item) => item.id !== id); },
    get: (id) => find(id) ? clone(find(id)) : null,
  };
}

export function parseImport(raw, existing = []) {
  let data;
  try { data = JSON.parse(raw); } catch { throw new Error('Invalid JSON file.'); }
  if (!data || data.version !== 1) throw new Error('Expected version 1 import schema.');
  const challenges = data.challenges ?? (data.challenge ? [data.challenge] : null);
  if (!Array.isArray(challenges) || !challenges.length) throw new Error('Expected a challenge or non-empty challenges array.');
  const ids = challenges.map((c) => typeof c?.id === 'string' ? c.id.toLowerCase() : '');
  return challenges.map((challenge, index) => {
    const errors = validateChallenge(challenge, existing);
    const conflict = !!ids[index] && (ids.filter((id) => id === ids[index]).length > 1 || existing.some((c) => c.id.toLowerCase() === ids[index]));
    if (ids[index] && ids.filter((id) => id === ids[index]).length > 1) errors.push('Duplicate identifier in import.');
    return { challenge, errors, conflict };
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
