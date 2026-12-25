// The judge machine: asks the site for waiting solutions, runs them in Docker
// and sends the verdict back. It only makes outgoing calls, so any computer
// with Docker works, without opening a port.
//   SITE_URL=https://… JUDGE_TOKEN=… node judge/worker.js
import { execFileSync } from 'node:child_process';
import { availableParallelism, totalmem } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dockerSandbox, judge, unsafeLocalSandbox } from './execute.js';

export function createWorker({ siteUrl, token, sandbox, slots, log = console.log, fetchImpl = fetch, idleMs = 1000 }) {
  let active = 0;
  let stopped = false;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const call = async (path, body) => {
    const response = await fetchImpl(new URL(`/api/judge/${path}`, siteUrl), {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body), signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw Object.assign(new Error(`The site answered ${response.status}.`), { status: response.status });
    return response.json();
  };
  const deliver = async (body) => {
    // A verdict is precious: keep trying while the network is down.
    for (let attempt = 0; attempt < 8; attempt += 1) {
      try { return await call('complete', body); }
      catch (error) {
        log(`Verdict not delivered (${error.message}). New attempt…`);
        await wait(Math.min(15_000, 500 * 2 ** attempt));
      }
    }
    return null;
  };
  const work = async ({ id, lease, ...job }) => {
    const startedAt = Date.now();
    try {
      const result = await judge(job, sandbox);
      await deliver({ id, lease, result });
      log(`${job.mode} ${job.language} → ${result.verdict} (${Date.now() - startedAt} ms)`);
    } catch (error) {
      log(`Judge failure: ${error.message}`);
      await deliver({ id, lease, error: true });
    } finally { active -= 1; }
  };
  return {
    stop() { stopped = true; },
    async run() {
      let failures = 0;
      let lastJob = Date.now();
      while (!stopped) {
        const free = slots - active;
        if (free <= 0) { await wait(50); continue; }
        try {
          const { jobs } = await call('claim', { count: free });
          if (failures) log('Connected to the site again.');
          failures = 0;
          active += jobs.length;
          jobs.forEach((job) => { void work(job); });
          if (jobs.length) lastJob = Date.now();
          // Every question counts in the hosting quota: ask less often in a long silence.
          await wait(jobs.length ? 100 : Date.now() - lastJob > 10 * 60_000 ? 3 * idleMs : idleMs);
        } catch (error) {
          if (error.status === 401) throw new Error('JUDGE_TOKEN is not the one configured on the site.');
          if (!failures) log(`The site cannot be reached (${error.message}). Waiting…`);
          failures += 1;
          await wait(Math.min(10_000, 1000 * failures));
        }
      }
      while (active) await wait(50);
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { SITE_URL: siteUrl, JUDGE_TOKEN: token, JUDGE_UNSAFE_LOCAL: local, JUDGE_SLOTS: requested } = process.env;
  if (!siteUrl || !token) {
    console.error('Set SITE_URL (the address of the site) and JUDGE_TOKEN (same value as on the site).');
    process.exit(1);
  }
  let sandbox;
  if (local === '1') {
    console.warn('WARNING: no isolation. Never use JUDGE_UNSAFE_LOCAL during the event.');
    sandbox = unsafeLocalSandbox();
  } else {
    try { execFileSync('docker', ['image', 'inspect', 'c-ode-judge'], { stdio: 'ignore' }); }
    catch {
      console.error('Docker is not ready. Start Docker, then run: docker build -t c-ode-judge judge');
      process.exit(1);
    }
    sandbox = dockerSandbox();
  }
  const slots = Number(requested) || Math.max(1, Math.min(8, availableParallelism() - 1, Math.floor(totalmem() / 2 ** 30 / 1.5)));
  const worker = createWorker({ siteUrl, token, sandbox, slots });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { console.log('Finishing current work…'); worker.stop(); });
  console.log(`Judge ready: ${slots} solution(s) at the same time.`);
  worker.run().catch((error) => { console.error(error.message); process.exit(1); });
}
