import { randomToken } from "./secrets.js";
import { ApiError, invalid } from "./errors.js";
import { buildSharedArenaWaves } from "../../../frontend/src/features/arena-editor/sharedArenaData.js";
import { isChallengeUnlocked } from "../../../frontend/src/features/arena-editor/scoring.js";
import { resolveWave } from "../../../frontend/src/features/admin/challenges/waveAssignment.js";
import { TOURNAMENT_STAGES } from "../../../frontend/src/features/admin/tournament/tournamentSchedule.js";
import { SUDDEN_DEATH_SCORING } from "../../../frontend/src/features/admin/tournament/suddenDeath.js";

const COOLDOWN_MS = 3000;
// The browser starts the same 3 seconds slightly before the server does.
const NETWORK_TOLERANCE_MS = 400;
const LEASE_MS = 4 * 60 * 1000;
const MAX_ATTEMPTS = 3;
const MAX_CODE = 64 * 1024;
const LANGUAGES = ["python", "c", "cpp"];
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const closed = (message = "This case is not open for your team.") => new ApiError(409, "SUBMISSION_CLOSED", message);

function readRequest(body) {
  const { id, challengeId, phase, language, code, declaration, attemptId = null } = body ?? {};
  if (typeof id !== "string" || !UUID.test(id) || typeof challengeId !== "string" || typeof phase !== "string") throw invalid("Invalid request.");
  if (!LANGUAGES.includes(language)) throw invalid("Choose Python, C or C++.");
  if (typeof code !== "string" || !code.trim()) throw invalid("Write a solution first.");
  if (Buffer.byteLength(code) > MAX_CODE || code.includes("\0")) throw invalid("This solution is too long.");
  return { id, challengeId, phase, language, code, declaration, attemptId };
}

// The server alone decides whether the case is open for this team right now.
function openCase(world, teamId, request) {
  const now = world.now();
  const competition = world.competition.snapshot();
  const tournament = world.tournament.snapshot();
  const session = tournament.sessions.at(-1);
  if (competition.phase === "phase-one-paused" || (competition.phase === "knockout" &&
      (session?.status === "paused" || session?.suddenDeaths?.at(-1)?.status === "paused"))) {
    throw new ApiError(409, "PAUSED", "The competition is paused.");
  }
  const team = world.teams.list().find((entry) => entry.id === teamId);
  const entry = buildSharedArenaWaves({
    records: world.challenges.publicList(), competition, tournament, teamId, teamEnabled: team?.account === "Enabled",
  }).flatMap((wave) => wave.cases).find((item) => item.id === request.challengeId);
  if (!entry || entry.phase !== request.phase || !isChallengeUnlocked(entry, now) ||
      (request.phase === "phase-one" && (competition.phase !== "phase-one" || now >= competition.phaseOneClock?.endsAt)) ||
      (request.phase === "sudden-death" && entry.attemptId !== request.attemptId)) throw closed();
  if (entry.starterCode[request.language].declaration !== request.declaration) {
    throw new ApiError(409, "STALE_STATE", "The published case changed. Review it and submit again.");
  }
  const record = world.challenges.get(entry.id);
  if (!record) throw closed();
  const knockout = request.phase === "knockout";
  const death = request.phase === "sudden-death";
  return {
    entry, record,
    context: {
      scoring: death ? SUDDEN_DEATH_SCORING : record.scoring,
      problem: { publicTests: [] }, teamName: team.name, challengeTitle: record.title,
      stage: death ? "Sudden Death" : knockout
        ? `Stage ${record.tournamentStage + 1} · ${TOURNAMENT_STAGES[record.tournamentStage].name}`
        : resolveWave(record, competition.waves).wave?.name,
    },
  };
}

const jobPayload = (mode, record, { language, code }) => JSON.stringify({
  mode, language, code, definition: record.function, comparison: record.comparison,
  tests: [
    ...record.publicTests.map(({ args, expected }) => ({ args, expected })),
    ...(mode === "submit" ? record.hiddenTests.map(({ args, expected }) => ({ args, expected, hidden: true })) : []),
  ],
});
const INTERNAL_ERROR = {
  verdict: "internal-error", publicTests: [], hiddenTests: null, passed: 0, total: 0, duration: 0, memory: 0,
  stderr: "The judge could not run this submission. No points were removed. Please submit again.",
};

export function createJobs({ database, store, now = () => Date.now() }) {
  const insert = (client, { id, kind, teamId, challengeId, payload }) => client.query(
    `insert into c_ode.jobs (id, kind, team_id, challenge_id, status, payload, created_at)
     values ($1, $2, $3, $4, 'queued', $5, $6)`, [id, kind, teamId, challengeId, payload, now()]);

  function settle({ world, tx }, id, result) {
    const pending = world.competition.snapshot().pendingSubmissions.find((entry) => entry.id === id);
    if (!pending) return undefined;
    const { verdict, publicTests, hiddenTests, passed, total, duration, memory, stderr = "" } = result;
    world.competition.finishSubmission(id, {
      teamId: pending.teamId, challengeId: pending.challengeId, phase: pending.phase, matchId: pending.matchId,
      attemptId: pending.attemptId, code: pending.code, language: pending.language, scoring: pending.scoring,
      verdict, publicTests, hiddenTests: hiddenTests?.total ? hiddenTests : null, passed, total, duration, memory,
    });
    return tx.query("update c_ode.sources set stderr = $2 where id = $1", [id, String(stderr).slice(0, 4000)]);
  }

  return {
    async submit(teamId, body) {
      const request = readRequest(body);
      await store.change(async ({ tx, world }) => {
        const state = world.competition.snapshot();
        const mine = (entry) => entry.teamId === teamId;
        // A repeated request after a network failure never counts twice.
        if (state.pendingSubmissions.some((entry) => entry.id === request.id && mine(entry)) ||
            state.submissions.some((entry) => entry.requestId === request.id && mine(entry))) return;
        const { entry, record, context } = openCase(world, teamId, request);
        if (state.pendingSubmissions.some(mine)) throw new ApiError(409, "SUBMISSION_IN_FLIGHT", "Your previous submission is still being judged.");
        const last = Math.max(0, ...state.submissions.filter(mine).slice(0, 5).map((item) => Date.parse(item.time)));
        if (now() - last < COOLDOWN_MS - NETWORK_TOLERANCE_MS) throw new ApiError(429, "COOLDOWN_ACTIVE", "Wait a few seconds before submitting again.");
        if (state.submissions.some((item) => mine(item) && item.challengeId === entry.id && item.phase === entry.phase &&
            item.verdict === "accepted" && (entry.phase === "phase-one" || item.matchId === entry.matchId))) {
          throw new ApiError(409, "CONFLICT", "Your team already solved this case.");
        }
        try {
          world.competition.acceptSubmission({
            id: request.id, teamId, challengeId: entry.id, phase: entry.phase, matchId: entry.matchId ?? null,
            attemptId: entry.attemptId ?? null, at: now(), code: `ref:${request.id}`, language: request.language, context,
          });
        } catch (error) { throw closed(error.message); }
        await tx.query("insert into c_ode.sources (id, team_id, code) values ($1, $2, $3)", [request.id, teamId, request.code]);
        await insert(tx, { id: request.id, kind: "submit", teamId, challengeId: entry.id, payload: jobPayload("submit", record, request) });
      });
      return { id: request.id };
    },

    async run(teamId, body, version) {
      const request = readRequest(body);
      const world = await store.read(version);
      const { entry, record } = openCase(world, teamId, request);
      await database.transaction(async (tx) => {
        // A new Run replaces the team's waiting one; at most one more is executing.
        await tx.query("delete from c_ode.jobs where team_id = $1 and kind = 'run' and status <> 'running'", [teamId]);
        const { rows: [{ count }] } = await tx.query("select count(*) as count from c_ode.jobs where team_id = $1 and kind = 'run'", [teamId]);
        if (Number(count) > 1) throw new ApiError(429, "RATE_LIMITED", "Your previous run is still finishing. Try again in a moment.");
        await insert(tx, { id: request.id, kind: "run", teamId, challengeId: entry.id, payload: jobPayload("run", record, request) });
      });
      return { id: request.id };
    },

    async status(teamId, id, version) {
      const { rows: [job] } = await database.query(
        "select kind, status, result, created_at, (select last_seen from c_ode.judge where id = 1) as judge from c_ode.jobs where id = $1 and team_id = $2", [id, teamId]);
      if (!job) throw new ApiError(404, "NOT_FOUND", "This request no longer exists.");
      if (job.kind === "run") {
        if (job.status === "done") return { status: "done", result: JSON.parse(job.result) };
        const waiting = now() - Number(job.created_at);
        if (waiting > 20_000 && now() - Number(job.judge ?? 0) > 20_000) {
          throw new ApiError(503, "JUDGE_UNAVAILABLE", "The judge is not answering. Tell an organiser. Nothing was counted.");
        }
        return { status: "pending" };
      }
      const state = (await store.read(version)).competition.snapshot();
      const record = state.submissions.find((entry) => entry.requestId === id);
      if (!record) return { status: "pending" };
      const award = state.transactions.find((entry) => entry.type === "award" && entry.teamId === teamId &&
        entry.phase === record.phase && entry.challengeId === record.challengeId);
      const { rows: [source] } = await database.query("select stderr from c_ode.sources where id = $1", [id]);
      const { verdict, publicTests, passed, total, duration, memory } = record;
      return {
        status: "done",
        result: { verdict, publicTests: publicTests ?? [], passed, total, duration, memory, stderr: source?.stderr ?? "" },
        delta: record.amount, earned: award?.amount ?? 0, at: Date.parse(record.time),
      };
    },

    async source(id, version) {
      const record = (await store.read(version)).competition.snapshot().submissions.find((entry) => entry.id === id);
      const { rows: [source] } = await database.query("select code from c_ode.sources where id = $1", [record?.requestId ?? ""]);
      if (!source) throw new ApiError(404, "NOT_FOUND", "No source was recorded for this submission.");
      return { code: source.code };
    },

    // Called by the judge machine, which has Docker and polls for work.
    async claim(count) {
      const at = now();
      await database.query(
        `insert into c_ode.judge (id, last_seen) values (1, $1)
         on conflict (id) do update set last_seen = excluded.last_seen where c_ode.judge.last_seen < $1 - 5000`, [at]);
      const { rows: lost } = await database.query(
        "select id, kind from c_ode.jobs where status = 'running' and lease_until < $1 and attempts >= $2", [at, MAX_ATTEMPTS]);
      for (const job of lost) await this.finish(job, INTERNAL_ERROR);
      const lease = randomToken();
      const { rows } = await database.query(
        `update c_ode.jobs set status = 'running', attempts = attempts + 1, lease = $1, lease_until = $2
         where id in (
           select id from c_ode.jobs
           where status = 'queued' or (status = 'running' and lease_until < $3)
           order by (kind = 'run'), created_at limit $4 for update skip locked)
         returning id, payload`, [lease, at + LEASE_MS, at, count]);
      return rows.map((row) => ({ id: row.id, lease, ...JSON.parse(row.payload) }));
    },
    async finish({ id, kind }, result) {
      if (kind === "submit") {
        await store.change(async (scope) => {
          await settle(scope, id, result);
          await scope.tx.query("update c_ode.jobs set status = 'done', payload = null, lease = null where id = $1", [id]);
        });
      } else {
        const shown = result === INTERNAL_ERROR
          ? { mode: "public", verdict: "internal-error", stdout: "", stderr: "The judge could not run this code. Try again.", tests: [], duration: 0, memory: 0 }
          : result;
        await database.query("update c_ode.jobs set status = 'done', payload = null, lease = null, result = $2 where id = $1", [id, JSON.stringify(shown)]);
      }
    },
    async complete({ id, lease, result, error }) {
      const { rows: [job] } = await database.query(
        "select id, kind, attempts from c_ode.jobs where id = $1 and lease = $2 and status = 'running'", [String(id), String(lease)]);
      if (!job) return { accepted: false };
      if (error && job.attempts < MAX_ATTEMPTS) {
        await database.query("update c_ode.jobs set status = 'queued', lease = null where id = $1 and lease = $2", [id, lease]);
      } else await this.finish(job, error ? INTERNAL_ERROR : result);
      return { accepted: true };
    },
  };
}
