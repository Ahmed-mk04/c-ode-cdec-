import { LIVE } from '../../live/mode.js';
import { session } from '../../live/session.js';

// Display choice only. On the published site the role comes from the session and
// the server authorizes every action; in development it is a preview option.
export function isMockRulesAdmin(search, development) {
  if (LIVE) return session().role === 'ADMIN';
  return Boolean(development && new URLSearchParams(search).get('role') === 'admin');
}
