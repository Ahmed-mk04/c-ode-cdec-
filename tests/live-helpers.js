// Starts the real live server on an embedded database, with a clock that tests can move.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createLiveApp } from '../backend/src/live/app.js';

// DATABASE_URL stays empty, as in .env.live during a local rehearsal.
export const env = { DATABASE_URL: '', ADMIN_PASSWORD: 'test-admin-password', PROJECTOR_PASSWORD: 'test-projector-password', LOG_LEVEL: 'silent', JUDGE_TOKEN: 'test-judge-token-0123456789' };
export const teamPassword = 'team-password';
const realNow = Date.now;
let shift = 0;
export const ahead = (ms) => { shift += ms; };
export const stopClock = () => { Date.now = realNow; };

export async function serve(database) {
  Date.now = () => realNow() + shift;
  const server = createLiveApp({ env, database }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  const client = ({ declaration, challengePhase }) => {
    let cookie = ''; const known = {}; const state = {};
    const call = async (path, body, { method = 'POST', headers = {} } = {}) => {
      const response = await fetch(`${base}${path}`, { method,
        headers: { 'Content-Type': 'application/json', 'x-c-ode': '1', cookie, ...headers }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) });
      const set = response.headers.getSetCookie()[0];
      if (set) cookie = set.split(';')[0];
      return { status: response.status, data: await response.json(), set };
    };
    const absorb = (sync) => { for (const [key, { hash, value }] of Object.entries(sync.keys)) { known[key] = hash; state[key] = value && JSON.parse(value); } return sync; };
    return {
      call, state,
      login: (name, password) => call('/api/auth/login', { name, password }),
      async sync() { const { status, data } = await call('/api/sync', { known }); assert.equal(status, 200, JSON.stringify(data)); return absorb(data); },
      async command(target, method, ...args) {
        const { status, data } = await call('/api/command', { target, method, args, known });
        if (status !== 200) throw Object.assign(new Error(data.error.message), data.error, { status });
        absorb(data.sync); return data.result;
      },
      submit: (challengeId, extra = {}) => call('/api/submissions', { id: randomUUID(), challengeId, phase: challengePhase, language: 'python', code: 'def addOne(value): return value + 1', declaration, ...extra }),
      job: (id) => call(`/api/jobs/${id}`, null, { method: 'GET' }),
    };
  };
  const judge = (path, body, token = env.JUDGE_TOKEN) => fetch(`${base}/api/judge/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) }).then(async (response) => ({ status: response.status, data: await response.json() }));
  const result = (verdict = 'accepted') => ({ verdict, stderr: verdict === 'accepted' ? '' : 'Traceback', publicTests: [{ name: 'Public test 1', passed: verdict === 'accepted' }], hiddenTests: { passed: verdict === 'accepted' ? 1 : 0, total: 1 }, passed: verdict === 'accepted' ? 2 : 0, total: 2, duration: 0.1, memory: 9 });
  const settle = async (verdict) => {
    const { data: { jobs } } = await judge('claim', { count: 16 });
    for (const job of jobs) assert.deepEqual((await judge('complete', { id: job.id, lease: job.lease, result: result(verdict) })).data, { accepted: true });
    return jobs;
  };
  return { client, judge, result, settle, stop() { server.close(); server.closeAllConnections(); } };
}
