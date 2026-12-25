// Trusted side of the judge: compares answers and builds the exact result
// objects that the Arena already displays.
import { sameAnswer } from '../frontend/src/features/admin/challenges/valueTypes.js';

const faults = { timeout: 'time-limit-exceeded', memory: 'memory-limit-exceeded', error: 'runtime-error' };
const signals = {
  SIGSEGV: 'invalid memory access (segmentation fault)', SIGFPE: 'arithmetic error (division by zero)',
  SIGABRT: 'the program aborted', SIGXFSZ: 'too much output', SIGBUS: 'invalid memory access (bus error)',
};

function faultMessage(run, limits) {
  if (run.outcome === 'timeout') return `Time limit exceeded: process stopped after ${limits.cpuSeconds.toFixed(2)} s.`;
  if (run.outcome === 'memory') return `Memory limit exceeded: more than ${limits.memoryMb} MB.`;
  const reason = run.signal ? signals[run.signal] ?? run.signal : `exit status ${run.exitCode}`;
  return run.stderr.trim() || `Runtime error: ${reason}.`;
}

export function evaluate({ mode, tests, comparison, limits, report }) {
  const publicCount = tests.filter((test) => !test.hidden).length;
  const base = {
    duration: Math.max(0, ...report.tests.map((run) => run.duration)),
    memory: Math.ceil(Math.max(0, ...report.tests.map((run) => run.memory))),
  };
  const outcomes = tests.map((test, index) => {
    const run = report.tests[index];
    if (!run) return { verdict: null, passed: false, output: '' };
    if (run.outcome !== 'ok') return { verdict: faults[run.outcome], passed: false, output: '', message: faultMessage(run, limits) };
    let answer;
    try { answer = JSON.parse(run.result); } catch { return { verdict: 'runtime-error', passed: false, output: '', message: 'The answer could not be read.' }; }
    const passed = sameAnswer(answer, test.expected, comparison);
    return { verdict: passed ? 'accepted' : 'wrong-answer', passed, output: JSON.stringify(answer) };
  });
  const failure = outcomes.findIndex((item) => !item.passed);
  const compileError = report.compileError;

  if (mode === 'run') {
    const fault = outcomes.find((item) => item.message);
    return {
      mode: 'public', verdict: compileError ? 'compilation-error' : fault?.verdict ?? 'finished',
      stdout: report.tests.map((run) => run.stdout).join('').slice(0, 16384),
      stderr: compileError ?? fault?.message ?? '',
      tests: compileError ? [] : tests.map((test, index) => ({
        name: `Public test ${index + 1}`, input: JSON.stringify(test.args), expected: JSON.stringify(test.expected),
        output: outcomes[index].output, passed: outcomes[index].passed,
      })),
      ...base,
    };
  }

  const verdict = compileError ? 'compilation-error' : failure < 0 ? 'accepted' : outcomes[failure].verdict;
  // Contestant output on a hidden test could echo its input, so it stays here.
  const detail = failure >= publicCount
    ? outcomes[failure].message && `${{ 'time-limit-exceeded': 'Time limit exceeded', 'memory-limit-exceeded': 'Memory limit exceeded' }[verdict] ?? 'Runtime error'} on a hidden test.`
    : outcomes[failure]?.message;
  const passed = (from, to) => outcomes.slice(from, to).filter((item) => item.passed).length;
  return {
    verdict, stderr: compileError ?? detail ?? '',
    publicTests: outcomes.slice(0, publicCount).map((item, index) => ({ name: `Public test ${index + 1}`, passed: item.passed })),
    hiddenTests: { passed: passed(publicCount), total: tests.length - publicCount },
    passed: passed(0), total: tests.length, ...base,
  };
}
