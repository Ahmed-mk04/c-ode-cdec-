import { KEYS } from "../../../frontend/src/live/commands.js";
import { teamMatchContext } from "../../../frontend/src/features/admin/tournament/teamMatchContext.js";
import { resolveWave } from "../../../frontend/src/features/admin/challenges/waveAssignment.js";
import { sha256 } from "./secrets.js";

const pick = (source, names) =>
  Object.fromEntries(names.filter((name) => source[name] !== undefined).map((name) => [name, source[name]]));

function rosterFor(world, teamId) {
  const teams = world.teams.list().map((team) => ({
    ...pick(team, ["id", "name", "members", "emblem", "account"]),
    workstation: team.id === teamId ? team.workstation : "",
    musicMuted: team.id === teamId && team.musicMuted,
    connection: "Offline", session: {}, activity: [],
  }));
  return JSON.stringify({ teams, next: teams.length + 1 });
}

// What the public ranking and match score need, without other teams' details.
function scoresFor(raw, teamId) {
  if (!raw) return null;
  const data = JSON.parse(raw);
  const own = (entry) => entry.teamId === teamId;
  return JSON.stringify({
    ...data,
    activity: [],
    submissions: data.submissions.map(({ code: _code, stderr: _stderr, ...entry }) => own(entry) ? entry : {
      ...pick(entry, ["id", "teamId", "phase", "verdict", "time", "matchId", "attemptId", "acceptanceSequence"]),
      ...(entry.verdict === "accepted" ? { challengeId: entry.challengeId } : {}),
    }),
    transactions: data.transactions
      .filter((entry) => own(entry) || entry.phase === "knockout")
      .map(({ actor: _actor, reason: _reason, stderr: _stderr, ...entry }) => entry),
    pendingSubmissions: data.pendingSubmissions.map(({ code: _code, ...entry }) => ({ ...entry, code: "" })),
  });
}

function contextFor(raw) {
  return raw && JSON.stringify({ ...JSON.parse(raw), activity: [] });
}

const redacted = (item) => ({
  ...item,
  ...(item.phase === "knockout" ? {} : { title: "Classified file" }),
  statement: "", constraints: "", examples: [], publicTests: [], templates: {},
  function: { name: "solve", parameters: [], returnType: "integer" },
});

// Statements only leave the server once the team may open them.
export function visibleChallenges(world, { role, teamId }) {
  const now = world.now();
  const { waves } = world.competition.snapshot();
  const tournament = world.tournament.snapshot();
  const { confirmed, next } = teamMatchContext(tournament, teamId);
  const stages = new Set([...confirmed, ...(next ? [next] : [])].map((match) => match.stage));
  const enabled = role === "TEAM" && world.teams.list().some((team) => team.id === teamId && team.account === "Enabled");
  const started = (session) => (session.introRemainingMs ?? null) === null && now >= session.matchStart;
  const open = (item) => {
    if (!enabled) return false;
    if (item.phase === "knockout") {
      return stages.has(item.tournamentStage) && tournament.sessions.some((session) =>
        session.index === item.tournamentStage && session.challengeIds.includes(item.id) && started(session));
    }
    if (item.phase === "sudden-death") {
      return tournament.sessions.some((session) => session.suddenDeaths?.some((attempt) =>
        attempt.challengeId === item.id && started(attempt) &&
        Object.values(attempt.participants).some((ids) => ids.includes(teamId))));
    }
    return Boolean(resolveWave(item, waves).wave?.unlocked);
  };
  return world.challenges.publicList()
    .filter((item) => item.phase !== "sudden-death" || open(item))
    .map((item) => (open(item) ? item : redacted(item)));
}

function rulesFor(raw) {
  if (!raw) return null;
  const { published, drafts } = JSON.parse(raw);
  return JSON.stringify({ published, drafts: Object.fromEntries(Object.keys(drafts).map((id) => [id, ""])) });
}

function build(world, viewer) {
  const raw = (key) => world.storage.getItem(KEYS[key]);
  if (viewer.role === "ADMIN") return Object.fromEntries(Object.keys(KEYS).map((key) => [key, raw(key)]));
  return {
    teams: rosterFor(world, viewer.teamId),
    scores: scoresFor(raw("scores"), viewer.teamId),
    context: contextFor(raw("context")),
    tournament: raw("tournament"),
    published: JSON.stringify(visibleChallenges(world, viewer)),
    challenges: null,
    rules: rulesFor(raw("rules")),
  };
}

export function createProjector() {
  let owner = null;
  let views = new Map();
  return (world, viewer) => {
    if (owner !== world) { owner = world; views = new Map(); }
    const id = `${viewer.role}:${viewer.teamId ?? ""}`;
    const now = world.now();
    const known = views.get(id);
    if (known && now < known.until) return known.keys;
    const values = build(world, viewer);
    const keys = Object.fromEntries(Object.entries(values).map(([key, value]) =>
      [key, { hash: value === null ? "-" : sha256(value).slice(0, 16), value }]));
    // A match start reveals its cases without any change in the database.
    const session = world.tournament.snapshot().sessions.at(-1);
    const starts = [session?.matchStart, session?.suddenDeaths?.at(-1)?.matchStart].filter((time) => time > now);
    views.set(id, { keys, until: Math.min(Infinity, ...starts) });
    return keys;
  };
}
