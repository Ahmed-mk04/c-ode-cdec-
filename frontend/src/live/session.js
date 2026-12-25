// Who is connected, as confirmed by the server. The server checks every request
// again: this only chooses which approved screens are displayed.
let current = { role: null, team: null };
export const session = () => current;
export const setSession = (next) => { current = next; };

const PROJECTOR = '/projector/live-ranking';
const OPEN = ['/', '/login'];
export const homeFor = ({ role, team }) => ({
  ADMIN: '/settings?role=admin', PROJECTOR, TEAM: `/waiting-room?team=${team?.id}`,
}[role] ?? '/login');

// The approved screens read the identity from the address. Here it always comes
// from the session, so typing another team or role changes nothing.
export function identityUrl({ pathname, search, hash }, { role, team }) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path.startsWith('/preview')) return null;
  if (path.startsWith('/projector')) {
    if (role && role !== 'PROJECTOR') return homeFor({ role, team });
    return null; // The projector screens manage their own login page.
  }
  if (!role) return OPEN.includes(path) ? null : '/login';
  if (role === 'PROJECTOR') return PROJECTOR;
  if (path === '/login') return homeFor({ role, team });
  const params = new URLSearchParams(search);
  params.delete('role'); params.delete('team'); params.delete('demo');
  if (role === 'ADMIN') params.set('role', 'admin'); else params.set('team', team.id);
  const next = `${path}?${params}`;
  return next === `${path}${search}` ? null : `${next}${hash ?? ''}`;
}
