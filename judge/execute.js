import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { buildProgram } from './harness.js';
import { evaluate } from './evaluate.js';

export const DEFAULT_LIMITS = { cpuSeconds: 2, memoryMb: 256, compileSeconds: 20 };
const runnerPath = fileURLToPath(new URL('./runner.py', import.meta.url));

function pipe(command, args, input, { timeoutMs, onTimeout }) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['pipe', 'pipe', 'pipe'] });
    const output = [];
    let errors = '';
    let size = 0;
    const timer = setTimeout(() => { onTimeout?.(); child.kill('SIGKILL'); }, timeoutMs);
    child.stdout.on('data', (chunk) => { size += chunk.length; if (size < 64 * 1024 * 1024) output.push(chunk); });
    child.stderr.on('data', (chunk) => { errors = (errors + chunk).slice(-4000); });
    child.stdin.on('error', () => {});
    child.on('error', (error) => { clearTimeout(timer); reject(error); });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) reject(new Error(`Judge sandbox failed (${code}). ${errors}`));
      else resolve(Buffer.concat(output).toString('utf8'));
    });
    child.stdin.end(input);
  });
}

// Real isolation: no network, no privileges, read-only disk, bounded memory.
export function dockerSandbox({ image = 'c-ode-judge' } = {}) {
  return (job, timeoutMs) => {
    const name = `c-ode-${randomUUID()}`;
    return pipe('docker', ['run', '--rm', '-i', '--name', name, '--network', 'none', '--cpus', '1',
      '--memory', '512m', '--memory-swap', '512m', '--pids-limit', '128', '--read-only',
      '--tmpfs', '/work:rw,exec,nosuid,nodev,size=128m,mode=1777', '--cap-drop', 'ALL',
      '--security-opt', 'no-new-privileges', '--user', '65534:65534', image],
    JSON.stringify({ ...job, workRoot: '/work' }), { timeoutMs, onTimeout: () => spawn('docker', ['kill', name], { stdio: 'ignore' }).on('error', () => {}) });
  };
}

// NOT isolated. Only for a developer testing trusted code on their own machine.
export function unsafeLocalSandbox({ python = 'python3' } = {}) {
  return (job, timeoutMs) => pipe(python, ['-I', runnerPath], JSON.stringify(job), { timeoutMs });
}

export async function judge({ mode, definition, language, code, tests, comparison, limits = {} }, sandbox) {
  const applied = { ...DEFAULT_LIMITS, ...limits };
  const program = buildProgram({ definition, language, code, tests });
  const timeoutMs = (applied.compileSeconds * program.compile.length + (applied.cpuSeconds * 3 + 2) * tests.length + 15) * 1000;
  const report = JSON.parse(await sandbox({ ...program, ...applied }, timeoutMs));
  if (report.tests.some((run) => run.exitCode === 97)) throw new Error('The judge harness could not prepare a test.');
  return evaluate({ mode, tests, comparison, limits: applied, report });
}
