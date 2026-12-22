/**
 * Preview-only authentication adapter for the C-ODE Team Login page.
 *
 * Replace `authenticateTeam` with a request to the real competition auth
 * service when backend integration is added. Keep the `{ ok, team }` /
 * `{ ok: false, code, message }` contract so `TeamLogin` does not need to
 * change. Never log or return the submitted password.
 */
export const MOCK_TEAMS = Object.freeze([
  Object.freeze({ id: 'cipher-works', name: 'Cipher Works', password: 'CIPHER-2900', members: ['Maya Chen', 'Arjun Patel'], station: 'PC-01' }),
  Object.freeze({ id: 'shadow', name: 'Shadow', password: 'SHADOW-2450', members: ['Agent 01', 'Agent 02'], station: 'PC-02' }),
  Object.freeze({ id: 'phantom', name: 'Phantom', password: 'PHANTOM-2100', members: ['Agent 03', 'Agent 04'], station: 'PC-03' }),
]);

export const MOCK_AUTH_LATENCY_MS = 900;

export function normalizeTeamName(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Authentication aborted', 'AbortError'));
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Authentication aborted', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Mock credential check. Team names are matched case-insensitively with
 * normalized spacing; passwords are exact. The short latency keeps the
 * classified-access scanning state visible without slowing the ceremony flow.
 */
export async function authenticateTeam({ teamName, password } = {}, { signal, latencyMs = MOCK_AUTH_LATENCY_MS } = {}) {
  await wait(latencyMs, signal);
  if (signal?.aborted) throw new DOMException('Authentication aborted', 'AbortError');

  const normalized = normalizeTeamName(teamName);
  const team = MOCK_TEAMS.find((entry) => normalizeTeamName(entry.name) === normalized);

  if (!team || team.password !== String(password ?? '')) {
    return { ok: false, code: 'INVALID_CREDENTIALS', message: 'Team name or password not recognized.' };
  }

  return {
    ok: true,
    team: { id: team.id, name: team.name, members: [...team.members], station: team.station },
  };
}
