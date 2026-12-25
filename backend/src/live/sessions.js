import { ApiError, forbidden, unauthenticated } from "./errors.js";
import { randomToken, sameSecret, sha256, verifyPassword } from "./secrets.js";

// Longer than a non-stop 24-hour event: nobody is logged out in the middle.
export const SESSION_MS = 72 * 60 * 60 * 1000;
// A closed or crashed browser frees its account after this silence.
export const IDLE_MS = 2 * 60 * 1000;
const SEEN_MS = 15 * 1000;
const WINDOW_MS = 5 * 60 * 1000;
const MAX_FAILURES = 10;
const normalize = (value) => String(value ?? "").trim().replace(/\s+/g, " ").toLowerCase();

export function createSessions({ database, store, accounts, now = () => Date.now() }) {
  async function identify(name, password) {
    const staff = accounts.find((account) => normalize(account.login) === normalize(name));
    if (staff) return staff.password && sameSecret(password, staff.password) ? { role: staff.role, account: staff.role } : null;
    const { rows: [meta] } = await database.query("select version from c_ode.meta where id = 1");
    const world = await store.read(Number(meta.version));
    const team = world.teams.list().find((entry) => normalize(entry.name) === normalize(name));
    const { rows } = await database.query("select password_hash from c_ode.credentials where team_id = $1", [team?.id ?? ""]);
    if (!(await verifyPassword(password, rows[0]?.password_hash))) return null;
    if (team.account !== "Enabled") throw new ApiError(403, "FORBIDDEN", "This team account is disabled. Ask the administrator.");
    return { role: "TEAM", account: `TEAM:${team.id}`, teamId: team.id, team };
  }

  return {
    async login({ name, password, address }) {
      if (typeof name !== "string" || typeof password !== "string" || name.length > 100 || password.length > 200) {
        throw new ApiError(422, "VALIDATION_ERROR", "Enter your team name and password.");
      }
      const key = sha256(`${normalize(name)}|${address}`);
      const since = now() - WINDOW_MS;
      const { rows: [{ count }] } = await database.query(
        "select count(*) as count from c_ode.login_failures where key = $1 and at > $2", [key, since]);
      if (Number(count) >= MAX_FAILURES) {
        throw new ApiError(429, "RATE_LIMITED", "Too many attempts. Wait a few minutes and try again.");
      }
      const identity = await identify(name, password);
      if (!identity) {
        await database.query("insert into c_ode.login_failures (key, at) values ($1, $2)", [key, now()]);
        await database.query("delete from c_ode.login_failures where at < $1", [since]);
        throw new ApiError(401, "UNAUTHENTICATED", "Team name or password not recognized.");
      }
      const token = randomToken();
      const at = now();
      await database.query(
        `update c_ode.sessions set revoked_at = $2
         where account = $1 and revoked_at is null and (last_seen < $3 or expires_at < $2)`,
        [identity.account, at, at - IDLE_MS]);
      const { rows } = await database.query(
        `insert into c_ode.sessions (token_hash, account, role, team_id, created_at, last_seen, expires_at)
         values ($1, $2, $3, $4, $5, $5, $6) on conflict do nothing returning role`,
        [sha256(token), identity.account, identity.role, identity.teamId ?? null, at, at + SESSION_MS]);
      if (!rows.length) {
        throw new ApiError(409, "SESSION_ACTIVE", "This account is already connected on another computer.");
      }
      return { token, role: identity.role, team: identity.team ?? null };
    },

    // One small query per request: the session and the current state version.
    async resolve(token) {
      if (!token) throw unauthenticated();
      const { rows: [row] } = await database.query(
        `select s.role, s.team_id, s.last_seen, m.version, m.epoch, m.due_at
         from c_ode.sessions s, c_ode.meta m
         where s.token_hash = $1 and s.revoked_at is null and s.expires_at > $2 and m.id = 1`,
        [sha256(token), now()]);
      if (!row) throw unauthenticated();
      if (now() - Number(row.last_seen) > SEEN_MS) {
        await database.query("update c_ode.sessions set last_seen = $2 where token_hash = $1", [sha256(token), now()]);
      }
      return {
        role: row.role, teamId: row.team_id, version: Number(row.version), epoch: Number(row.epoch),
        dueAt: row.due_at === null ? null : Number(row.due_at),
      };
    },
    async logout(token) {
      if (token) await database.query("update c_ode.sessions set revoked_at = $2 where token_hash = $1 and revoked_at is null", [sha256(token), now()]);
    },
    async presence() {
      const { rows } = await database.query(
        "select team_id, last_seen from c_ode.sessions where role = 'TEAM' and revoked_at is null and expires_at > $1", [now()]);
      return Object.fromEntries(rows.map((row) => {
        const silence = now() - Number(row.last_seen);
        return [row.team_id, silence < 45_000 ? "Connected" : silence < IDLE_MS ? "Reconnecting" : "Offline"];
      }));
    },
  };
}
export const requireRole = (session, ...roles) => {
  if (!roles.includes(session.role)) throw forbidden();
};
