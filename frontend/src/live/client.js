// The only file that talks to the server.
import { COMMANDS, KEYS } from './commands.js';
import { homeFor, identityUrl, session, setSession } from './session.js';

const SYNC_MS = 2000;
const values = new Map();
const known = {};
const listeners = new Set();
const browserNow = Date.now.bind(Date);
let offset = 0;
let bestTrip = Infinity;
let roster = null;
let presence = {};
let failures = 0;
let timer = null;
let current = null;

export const liveStorage = {
  getItem: (key) => values.get(key) ?? null,
  setItem() { throw new Error('This change must be made by the server.'); },
};
export const onLiveChange = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

async function request(path, body, { signal } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin', cache: 'no-store', signal,
      headers: { 'x-c-ode': '1', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw Object.assign(new Error('The server cannot be reached. Check the connection.'), { offline: true });
  }
  const data = await response.json().catch(() => null);
  if (response.ok && data) return data;
  const { code = 'UNAVAILABLE', message = 'The server is unavailable. Try again.', fields } = data?.error ?? {};
  // A gateway page instead of our JSON means the request may be tried again.
  throw Object.assign(new Error(message), { code, fields, status: response.status, offline: !data?.error });
}

function rosterText() {
  if (!roster) return null;
  const own = session().team?.id;
  const teams = roster.teams.map((team) => {
    const connection = team.id === own ? (failures > 1 ? 'Reconnecting' : 'Connected') : presence[team.id] ?? 'Offline';
    return { ...team, connection, session: { ...team.session, state: { Connected: 'active', Reconnecting: 'reconnecting' }[connection] ?? 'offline' } };
  });
  return JSON.stringify({ ...roster, teams });
}

function publish(changed) {
  const text = rosterText();
  if (text !== liveStorage.getItem(KEYS.teams)) { values.set(KEYS.teams, text); changed.add(KEYS.teams); }
  if (changed.size) listeners.forEach((listener) => listener([...changed]));
}

// "Reset competition" also erases the code drafts kept by this browser.
function followEpoch(epoch) {
  const key = 'code-live-epoch';
  try {
    const previous = localStorage.getItem(key);
    localStorage.setItem(key, String(epoch));
    if (previous === null || previous === String(epoch)) return;
    Object.keys(localStorage).filter((name) => name.startsWith('code-arena:mock-team:')).forEach((name) => localStorage.removeItem(name));
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
  } catch { /* Drafts are optional when the browser refuses storage. */ }
}

function absorb(sync, sentAt) {
  const receivedAt = browserNow();
  const trip = receivedAt - sentAt;
  const measured = sync.now - (sentAt + receivedAt) / 2;
  // Every countdown follows the server clock, using the fastest exchange.
  if (trip <= bestTrip || Math.abs(measured - offset) > trip + 500) { offset = measured; bestTrip = Math.max(trip, 20); }
  setSession({ role: sync.role, team: sync.team });
  followEpoch(sync.epoch);
  const changed = new Set();
  for (const [name, { hash, value }] of Object.entries(sync.keys)) {
    known[name] = hash;
    if (name === 'teams') { roster = value && JSON.parse(value); continue; }
    if (value === null) values.delete(KEYS[name]); else values.set(KEYS[name], value);
    changed.add(KEYS[name]);
  }
  presence = sync.presence;
  failures = 0;
  publish(changed);
}

function leave() {
  clearTimeout(timer);
  window.dispatchEvent(new Event('code-team-logout'));
  const projector = session().role === 'PROJECTOR' || window.location.pathname.startsWith('/projector');
  setSession({ role: null, team: null });
  // A full load guarantees that nothing of the previous account stays in memory.
  window.location.assign(projector ? '/projector/login' : '/login');
}

export function sync() {
  current ??= (async () => {
    const sentAt = browserNow();
    try { absorb(await request('/sync', { known }), sentAt); }
    catch (error) {
      if (error.status === 401) { if (session().role) leave(); }
      else { failures += 1; if (failures === 2) publish(new Set()); }
      throw error;
    } finally { current = null; }
  })();
  return current;
}

function nextDelay() {
  if (failures) return Math.min(8000, 1000 * failures);
  const read = (key) => { try { return JSON.parse(values.get(key) ?? 'null'); } catch { return null; } };
  const stage = read(KEYS.tournament)?.sessions?.at(-1);
  const attempt = stage?.suddenDeaths?.at(-1);
  const moments = [read(KEYS.context)?.phaseOneClock?.endsAt, stage?.matchStart, stage?.endsAt, attempt?.endsAt]
    .map((time) => time - Date.now()).filter((delay) => delay > 0);
  // Ask again right when a match starts or a timer ends.
  return Math.min(SYNC_MS, ...moments.map((delay) => delay + 60 + Math.random() * 250));
}
function schedule() {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    if (session().role) await sync().catch(() => {});
    schedule();
  }, nextDelay());
}

function followIdentity() {
  const next = identityUrl(window.location, session());
  if (next) window.history.replaceState(null, '', next);
}

// Runs before the first screen, so that every module starts with real data.
export async function boot() {
  Date.now = () => Math.round(browserNow() + offset);
  if (window.location.pathname === '/logout') {
    await request('/auth/logout', {}).catch(() => {});
    window.history.replaceState(null, '', '/login');
  }
  for (;;) {
    try { await sync(); break; }
    catch (error) {
      if (error.status === 401) break;
      document.getElementById('root').textContent = `C-ODE · ${error.message}`;
      await wait(3000);
    }
  }
  document.getElementById('root').textContent = '';
  followIdentity();
  // Registered before the screens, so they always read the corrected address.
  window.addEventListener('popstate', followIdentity);
  window.addEventListener('code-route-change', followIdentity);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && session().role) sync().catch(() => {});
  });
  schedule();
}

export async function command(target, method, args) {
  const given = args.slice(0, COMMANDS[target][method]);
  while (given.length && given.at(-1) === undefined) given.pop();
  await current?.catch(() => {});
  const sentAt = browserNow();
  const answer = await request('/command', { target, method, args: given, known });
  absorb(answer.sync, sentAt);
  return answer.result ?? undefined;
}
export const remote = (adapter, target) => ({
  ...adapter,
  ...Object.fromEntries(Object.keys(COMMANDS[target]).map((method) => [method, (...args) => command(target, method, args)])),
});

export async function authenticate({ teamName, password }, { signal } = {}) {
  try {
    const { role, team } = await request('/auth/login', { name: teamName, password }, { signal });
    await sync();
    try { sessionStorage.removeItem('code-team-logo-intro-v1'); } catch { /* unavailable storage */ }
    return { ok: true, role, team: team ?? { id: role, name: role === 'ADMIN' ? 'Administrator' : 'Projector', members: [role === 'ADMIN' ? 'Competition control' : 'Live display'], station: '' } };
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    return { ok: false, code: error.code, message: error.message };
  }
}
export function openHome() {
  window.history.pushState(null, '', homeFor(session()));
  window.dispatchEvent(new PopStateEvent('popstate'));
}

const orderFor = (data, language, code) => ({
  id: crypto.randomUUID(), challengeId: data.id, phase: data.phase, attemptId: data.attemptId ?? null,
  language, code, declaration: data.starterCode[language].declaration,
});
// The same identifier is sent again after a network failure: it counts once.
async function send(path, order) {
  for (let attempt = 0; ; attempt += 1) {
    try { return await request(path, order); }
    catch (error) {
      if (!error.offline || attempt >= 5) throw error;
      await wait(700 * (attempt + 1));
    }
  }
}
async function follow(id, wanted = () => true) {
  for (let pause = 400; wanted(); pause = Math.min(1500, pause * 1.25)) {
    await wait(pause);
    try {
      const answer = await request(`/jobs/${id}`);
      if (answer.status === 'done') return answer;
    } catch (error) { if (!error.offline) throw error; }
  }
  return null;
}
export async function submitToJudge(data, language, code) {
  const order = orderFor(data, language, code);
  await send('/submissions', order);
  const { result, delta, earned, at } = await follow(order.id);
  await sync().catch(() => {});
  return { result, delta, earned, at };
}
export async function runPublicTestsOnJudge(data, language, code, wanted) {
  const order = orderFor(data, language, code);
  await send('/runs', order);
  return (await follow(order.id, wanted))?.result ?? null;
}
export const submissionSource = (id) => request(`/submissions/${encodeURIComponent(id)}/source`).then(({ code }) => code);
