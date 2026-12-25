// Value types shared by challenge authoring, starter code and the judge.
// `integer` is a safe JSON integer; `number` also accepts decimals.
export const SCALARS = ['integer', 'number', 'string', 'boolean'];
export const TYPES = [
  'integer', 'string', 'boolean', 'number',
  'array<integer>', 'array<string>', 'array<boolean>', 'array<number>',
  'array<array<integer>>', 'array<array<string>>',
];

// 'array<array<integer>>' -> { depth: 2, scalar: 'integer' }
export function describeType(type) {
  if (!TYPES.includes(type)) return null;
  let depth = 0;
  let scalar = type;
  while (scalar.startsWith('array<')) { depth += 1; scalar = scalar.slice(6, -1); }
  return { depth, scalar };
}

const scalarMatches = {
  integer: (value) => Number.isSafeInteger(value),
  number: (value) => typeof value === 'number' && Number.isFinite(value),
  string: (value) => typeof value === 'string',
  boolean: (value) => typeof value === 'boolean',
};
export function matchesType(value, type) {
  const shape = describeType(type);
  if (!shape) return false;
  const check = (item, depth) => depth === 0
    ? scalarMatches[shape.scalar](item)
    : Array.isArray(item) && item.every((entry) => check(entry, depth - 1));
  return check(value, shape.depth);
}

export const isNumericType = (type) => ['integer', 'number'].includes(describeType(type)?.scalar);
export const isCollectionType = (type) => (describeType(type)?.depth ?? 0) > 0;

// The judge and the authoring screens must agree on what "equal" means.
export function sameAnswer(actual, expected, comparison = { mode: 'exact', tolerance: 0 }) {
  const mode = comparison?.mode ?? 'exact';
  const tolerance = mode === 'numeric-tolerance' ? comparison.tolerance ?? 0 : 0;
  const equal = (left, right) => {
    if (typeof right === 'number') return typeof left === 'number' && (left === right || Math.abs(left - right) <= tolerance);
    if (Array.isArray(right)) return Array.isArray(left) && left.length === right.length && right.every((item, index) => equal(left[index], item));
    return left === right;
  };
  if (mode === 'unordered' && Array.isArray(expected)) {
    if (!Array.isArray(actual) || actual.length !== expected.length) return false;
    const remaining = [...actual];
    return expected.every((item) => {
      const index = remaining.findIndex((candidate) => equal(candidate, item));
      if (index < 0) return false;
      remaining.splice(index, 1);
      return true;
    });
  }
  return equal(actual, expected);
}
