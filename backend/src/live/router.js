import { promisify } from "node:util";
import { gzip } from "node:zlib";
import express from "express";
import { createCommands } from "./commands.js";
import { createJobs } from "./jobs.js";
import { createProjector } from "./projection.js";
import { createSessions, requireRole, SESSION_MS } from "./sessions.js";
import { createStore } from "./store.js";
import { sameSecret } from "./secrets.js";
import { ApiError, forbidden, unauthenticated } from "./errors.js";

const small = express.json({ limit: "300kb" });
const large = express.json({ limit: "4mb" }); // Vercel stops at 4.5 MB.
const compress = promisify(gzip);

async function send(req, res, body) {
  const text = JSON.stringify(body);
  res.type("json");
  res.vary("Accept-Encoding");
  if (text.length < 2048 || !req.acceptsEncodings("gzip")) return res.send(text);
  res.setHeader("Content-Encoding", "gzip");
  return res.send(await compress(text, { level: 4 }));
}

export function createLiveRouter({ database, accounts, judgeToken, secureCookies = false, trustProxy = false, now = () => Date.now() }) {
  const store = createStore({ database, now });
  const sessions = createSessions({ database, store, accounts, now });
  const jobs = createJobs({ database, store, now });
  const command = createCommands({ reservedNames: accounts.map((account) => account.login), now });
  const project = createProjector();
  const cookie = secureCookies ? "__Host-c-ode" : "c-ode";
  const router = express.Router();

  const token = (req) => new RegExp(`(?:^|; )${cookie}=([\\w-]+)`).exec(req.headers.cookie ?? "")?.[1];
  const setCookie = (res, value, maxAge) => res.cookie(cookie, value, {
    httpOnly: true, sameSite: "strict", secure: secureCookies, path: "/", maxAge,
  });
  const address = (req) => (trustProxy && req.headers["x-real-ip"]) || req.socket.remoteAddress || "unknown";
  // Another website can neither read the cookie nor add this header.
  const sameSite = (req, _res, next) => {
    const site = req.headers["sec-fetch-site"];
    next(req.headers["x-c-ode"] === "1" && (!site || site === "same-origin") ? undefined : forbidden());
  };
  const signedIn = async (req, _res, next) => {
    req.session = await sessions.resolve(token(req));
    next();
  };
  const only = (...roles) => (req, _res, next) => { requireRole(req.session, ...roles); next(); };

  let presence = { at: 0, value: {} };
  // When a deadline passes, every open page asks at once: one update is enough.
  let ticking = null;
  const tick = () => (ticking ??= store.change(() => {}).finally(() => { ticking = null; }));
  async function sync(session, known = {}) {
    let { version, epoch } = session;
    if (session.dueAt !== null && session.dueAt <= now()) {
      await tick();
      const { rows: [meta] } = await database.query("select version, epoch from c_ode.meta where id = 1");
      version = Number(meta.version);
      epoch = Number(meta.epoch);
    }
    const world = await store.read(version);
    if (now() - presence.at > 3000) presence = { at: now(), value: await sessions.presence() };
    const team = session.teamId && world.teams.list().find((entry) => entry.id === session.teamId);
    const keys = Object.fromEntries(Object.entries(project(world, session))
      .filter(([key, { hash }]) => known?.[key] !== hash));
    return {
      now: now(), epoch, role: session.role, keys, presence: presence.value,
      team: team ? { id: team.id, name: team.name, members: team.members, station: team.workstation } : null,
    };
  }
  const latest = async (session) => {
    const { rows: [meta] } = await database.query("select version, epoch, due_at from c_ode.meta where id = 1");
    return { ...session, version: Number(meta.version), epoch: Number(meta.epoch), dueAt: meta.due_at === null ? null : Number(meta.due_at) };
  };

  router.use((_req, res, next) => { res.setHeader("Cache-Control", "no-store"); next(); });

  // For the installer: confirms that the settings and the database work.
  router.get("/health", async (_req, res) => {
    try {
      await database.query("select 1");
      res.json({ ok: true });
    } catch {
      throw new ApiError(503, "DATABASE_UNAVAILABLE", "The database cannot be reached. Check DATABASE_URL.");
    }
  });
  router.post("/auth/login", sameSite, small, async (req, res) => {
    const result = await sessions.login({ name: req.body?.name, password: req.body?.password, address: address(req) });
    setCookie(res, result.token, SESSION_MS);
    res.json({ role: result.role, team: result.team && { id: result.team.id, name: result.team.name, members: result.team.members, station: result.team.workstation } });
  });
  router.post("/auth/logout", sameSite, async (req, res) => {
    await sessions.logout(token(req));
    setCookie(res, "", 0);
    res.json({ ok: true });
  });
  router.post("/sync", sameSite, signedIn, small, async (req, res) => {
    await send(req, res, await sync(req.session, req.body?.known));
  });
  router.post("/command", sameSite, signedIn, only("ADMIN"), large, async (req, res) => {
    const { target, method, args = [], known } = req.body ?? {};
    const result = await store.change((scope) => command(scope, target, method, args));
    if (target === "teams") presence.at = 0;
    await send(req, res, { result, sync: await sync(await latest(req.session), known) });
  });
  router.post("/submissions", sameSite, signedIn, only("TEAM"), small, async (req, res) => {
    res.status(202).json(await jobs.submit(req.session.teamId, req.body));
  });
  router.post("/runs", sameSite, signedIn, only("TEAM"), small, async (req, res) => {
    res.status(202).json(await jobs.run(req.session.teamId, req.body, req.session.version));
  });
  router.get("/jobs/:id", signedIn, only("TEAM"), async (req, res) => {
    res.json(await jobs.status(req.session.teamId, req.params.id, req.session.version));
  });
  router.get("/submissions/:id/source", signedIn, only("ADMIN"), async (req, res) => {
    res.json(await jobs.source(req.params.id, req.session.version));
  });
  router.get("/assets/:id", async (req, res) => {
    const { rows: [asset] } = await database.query("select mime, data from c_ode.assets where id = $1", [req.params.id]);
    if (!asset) throw new ApiError(404, "NOT_FOUND", "Image not found.");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("Content-Security-Policy", "default-src 'none'");
    res.type(asset.mime).send(Buffer.from(asset.data, "base64"));
  });

  const judgeOnly = (req, _res, next) => {
    const given = /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1];
    next(judgeToken && given && sameSecret(given, judgeToken) ? undefined : unauthenticated());
  };
  router.post("/judge/claim", judgeOnly, small, async (req, res) => {
    res.json({ jobs: await jobs.claim(Math.max(1, Math.min(16, Number(req.body?.count) || 1))) });
  });
  router.post("/judge/complete", judgeOnly, small, async (req, res) => {
    res.json(await jobs.complete(req.body ?? {}));
  });
  return router;
}
