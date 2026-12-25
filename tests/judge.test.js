import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { describe, test } from 'node:test';
import { DEFAULT_LIMITS, judge, unsafeLocalSandbox } from '../judge/execute.js';
import { evaluate } from '../judge/evaluate.js';
import { generateStarter } from '../frontend/src/features/admin/challenges/languages.js';
import { matchesType, sameAnswer, TYPES } from '../frontend/src/features/admin/challenges/valueTypes.js';

const available = (command) => { try { execFileSync(command, ['--version'], { stdio: 'ignore' }); return true; } catch { return false; } };
const tools = { python: available('python3'), c: available('gcc') && available('python3'), cpp: available('g++') && available('python3') };
const sandbox = unsafeLocalSandbox();
const fn = (returnType, ...types) => ({ name: 'solve', parameters: types.map((type, index) => ({ name: `arg${index + 1}`, type })), returnType });
const add = fn('integer', 'integer', 'integer');
const addTests = [{ args: [1, 2], expected: 3 }, { args: [-5, 5], expected: 0, hidden: true }, { args: [40, 2], expected: 42, hidden: true }];
const submit = (language, code, { definition = add, tests = addTests, ...rest } = {}) =>
  judge({ mode: 'submit', definition, language, code, tests, ...rest }, sandbox);

const samples = {
  integer: [0, -2147483647, 2147483647], number: [0.1, -2.5, 3, 1e21], boolean: [true, false],
  string: ['', 'a b\n"\\ é 😀\t', '42'],
};
const valuesFor = (type) => type.startsWith('array<')
  ? [[], valuesFor(type.slice(6, -1)), [valuesFor(type.slice(6, -1))[0]]] : samples[type];
const identity = {
  python: () => 'def solve(arg1):\n    return arg1\n',
  cpp: (starter) => starter.replace('// TODO: implement', 'return arg1;'),
  c: (starter, type) => starter.replace('// TODO: implement', !type.startsWith('array<') ? 'return arg1;'
    : `*returnSize = arg1Size; ${type.startsWith('array<array<') ? '*returnColumnSizes = arg1ColSize; ' : ''}return arg1;`),
};

// Verdicts use CPU time, so running these side by side stays reliable.
describe('judge', { concurrency: 4 }, () => {
for (const language of ['python', 'c', 'cpp']) {
  test(`${language}: every value type survives the round trip`, { skip: !tools[language] }, async () => {
    for (const type of TYPES) {
      const definition = fn(type, type);
      const tests = valuesFor(type).map((value) => ({ args: [value], expected: value }));
      assert.ok(tests.every((item) => matchesType(item.expected, type)), type);
      const result = await submit(language, identity[language](generateStarter(definition, language), type), { definition, tests });
      assert.equal(result.verdict, 'accepted', `${type}: ${JSON.stringify(result)}`);
    }
  });
}

const programs = {
  python: {
    accepted: 'def solve(arg1: int, arg2: int) -> int:\n    print("debug")\n    return arg1 + arg2\n',
    'wrong-answer': 'def solve(a, b):\n    return a + b if a == 1 else 7\n',
    'compilation-error': 'def solve(a, b)\n    return a\n',
    'runtime-error': 'def solve(a, b):\n    return a // 0\n',
    'time-limit-exceeded': 'def solve(a, b):\n    while True: pass\n',
  },
  c: {
    accepted: '#include <stdio.h>\nint solve(int a, int b) { printf("debug"); return a + b; }\n',
    'wrong-answer': 'int solve(int a, int b) { return a; }\n',
    'compilation-error': 'int solve(int a, int b) { return a + ; }\n',
    'runtime-error': 'int solve(int a, int b) { int *p = 0; return *(volatile int *)p; }\n',
    'time-limit-exceeded': 'int solve(int a, int b) { volatile int x = 1; while (x) {} return a; }\n',
  },
  cpp: {
    accepted: '#include <iostream>\nusing namespace std;\nint solve(int a, int b) { cout << "debug"; return a + b; }\n',
    'wrong-answer': 'int solve(int a, int b) { return a; }\n',
    'compilation-error': 'int solve(int a) { return a; }\n',
    'runtime-error': '#include <stdexcept>\nint solve(int a, int b) { throw std::runtime_error("boom"); }\n',
    'time-limit-exceeded': 'int solve(int a, int b) { volatile int x = 1; while (x) {} return a; }\n',
  },
};
for (const [language, cases] of Object.entries(programs)) {
  test(`${language}: every verdict is real`, { skip: !tools[language] }, async () => {
    for (const [verdict, code] of Object.entries(cases)) {
      const result = await submit(language, code, { limits: { cpuSeconds: 1 } });
      assert.equal(result.verdict, verdict, JSON.stringify(result));
      assert.equal(result.total, 3);
      if (verdict === 'accepted') assert.equal(result.passed, 3);
      if (verdict === 'compilation-error') assert.ok(result.stderr.length > 0);
    }
  });
}

test('Run reports outputs and prints; Submit never leaks a hidden test', { skip: !tools.python }, async () => {
  const run = await judge({ mode: 'run', definition: add, language: 'python', code: programs.python.accepted, tests: addTests.slice(0, 1) }, sandbox);
  assert.deepEqual(run.tests, [{ name: 'Public test 1', input: '[1,2]', expected: '3', output: '3', passed: true }]);
  assert.equal(run.stdout, 'debug\n');
  const leak = await submit('python', 'def solve(a, b):\n    if a != 1: raise ValueError((a, b))\n    return 3\n');
  assert.equal(leak.verdict, 'runtime-error');
  assert.equal(leak.stderr, 'Runtime error on a hidden test.');
  assert.deepEqual(leak.hiddenTests, { passed: 0, total: 2 });
  assert.doesNotMatch(JSON.stringify(leak), /-5|42/);
});

test('answers compare by value, with tolerance or any order only when asked', () => {
  assert.ok(sameAnswer([[1, 2]], [[1, 2]]));
  assert.ok(!sameAnswer(true, 1) && !sameAnswer('1', 1) && !sameAnswer(null, []));
  assert.ok(sameAnswer(2.5000001, 2.5, { mode: 'numeric-tolerance', tolerance: 1e-5 }));
  assert.ok(!sameAnswer(2.5000001, 2.5, { mode: 'exact', tolerance: 1e-5 }));
  assert.ok(sameAnswer([2, 1, 1], [1, 2, 1], { mode: 'unordered' }));
  assert.ok(!sameAnswer([2, 2, 1], [1, 2, 1], { mode: 'unordered' }));
});

test('a test skipped after a timeout is never counted as passed', () => {
  const report = { compileError: null, tests: [{ outcome: 'timeout', duration: 2, memory: 5, stderr: '', stdout: '' }] };
  const result = evaluate({ mode: 'submit', tests: addTests, limits: DEFAULT_LIMITS, report });
  assert.equal(result.verdict, 'time-limit-exceeded');
  assert.deepEqual([result.passed, result.total], [0, 3]);
});
});
