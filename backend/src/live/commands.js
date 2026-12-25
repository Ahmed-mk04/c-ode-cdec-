import { randomUUID } from "node:crypto";
import { COMMANDS } from "../../../frontend/src/live/commands.js";
import { confirmedSeeds } from "../../../frontend/src/features/admin/tournament/tournamentDemo.js";
import { hashPassword } from "./secrets.js";
import { invalid } from "./errors.js";

const IMAGE = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/;
const signatures = {
  "image/png": (bytes) => bytes.subarray(1, 4).toString("latin1") === "PNG",
  "image/jpeg": (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8,
  "image/webp": (bytes) => bytes.subarray(8, 12).toString("latin1") === "WEBP",
};

// Uploaded emblems are stored once and served by address, not copied in every update.
async function storeEmblem(tx, emblem) {
  const value = emblem || "";
  if (value === "" || /^\/(?:images\/[\w./-]+|api\/assets\/[\w-]+)$/.test(value)) return value;
  const [, mime, data] = IMAGE.exec(value) ?? [];
  const bytes = Buffer.from(data ?? "", "base64");
  if (!mime || bytes.length > 2 * 1024 * 1024 || !signatures[mime](bytes)) {
    throw invalid("Use a PNG, JPEG or WebP image up to 2 MB.");
  }
  const id = randomUUID();
  await tx.query("insert into c_ode.assets (id, mime, data) values ($1, $2, $3)", [id, mime, data]);
  return `/api/assets/${id}`;
}

const normalizeName = (name) => String(name ?? "").trim().replace(/\s+/g, " ").toLowerCase();
function checkPassword(password) {
  if (typeof password !== "string" || password.length < 8 || password.length > 64) {
    throw invalid("Please correct the highlighted fields.", { password: "Use 8 to 64 characters." });
  }
}

export function createCommands({ reservedNames = [], now = () => Date.now() }) {
  const reserved = new Set(reservedNames.map(normalizeName));
  const checkName = (fields) => {
    if (reserved.has(normalizeName(fields?.name))) {
      throw invalid("Please correct the highlighted fields.", { name: "This team name is reserved." });
    }
  };
  const savePassword = async (tx, teamId, password) => tx.query(
    `insert into c_ode.credentials (team_id, password_hash) values ($1, $2)
     on conflict (team_id) do update set password_hash = excluded.password_hash`,
    [teamId, await hashPassword(password)]);
  const closeSessions = (tx, teamId) => tx.query(
    "update c_ode.sessions set revoked_at = $2 where account = $1 and revoked_at is null", [`TEAM:${teamId}`, now()]);

  const special = {
    teams: {
      async create({ tx, world }, [fields]) {
        checkName(fields);
        checkPassword(fields?.password);
        const team = world.teams.create({ ...fields, emblem: await storeEmblem(tx, fields.emblem) });
        await savePassword(tx, team.id, fields.password);
        return team;
      },
      async update({ tx, world }, [id, fields]) {
        checkName(fields);
        return world.teams.update(id, { ...fields, emblem: await storeEmblem(tx, fields?.emblem) });
      },
      async setEnabled({ tx, world }, [id, enabled]) {
        const team = world.teams.setEnabled(id, Boolean(enabled));
        if (!enabled) await closeSessions(tx, id);
        return team;
      },
      async resetCredential({ tx, world }, [id, password]) {
        checkPassword(password);
        const team = world.teams.resetCredential(id);
        await savePassword(tx, id, password);
        await closeSessions(tx, id);
        return team;
      },
      async terminate({ tx, world }, [id]) {
        const team = world.teams.terminate(id);
        await closeSessions(tx, id);
        return team;
      },
      async remove({ tx, world }, [id]) {
        const state = world.competition.snapshot();
        const official = [...state.submissions, ...state.transactions, ...state.pendingSubmissions].some((entry) => entry.teamId === id) ||
          world.tournament.snapshot().teams.some((team) => team.id === id);
        world.teams.remove(id, { hasOfficialRecords: official });
        await closeSessions(tx, id);
        await tx.query("delete from c_ode.credentials where team_id = $1", [id]);
      },
    },
    challenges: {
      remove: ({ world }, [id]) => world.challenges.remove(id, world.competition.snapshot()),
    },
    competition: {
      transition: ({ world }, [action]) => { world.competition.transition(action, { shared: true, participantOpening: true }); },
      async resetCompetition({ tx, world, newEpoch }) {
        world.competition.resetCompetition();
        await tx.query("delete from c_ode.jobs");
        await tx.query("delete from c_ode.sources");
        newEpoch();
      },
      renameWave: ({ world }, [id, name]) => world.competition.renameWave(id, name, world.challenges),
      removeWave: ({ world }, [id]) => world.competition.removeWave(id, world.challenges.list()),
      startTournamentStage: ({ world }) => world.competition.startTournamentStage(world.challenges.list(), true),
      pauseTournamentStage: ({ world }) => world.competition.pauseTournamentStage(true),
      resumeTournamentStage: ({ world }) => world.competition.resumeTournamentStage(true),
      endTournamentStage: ({ world }) => world.competition.endTournamentStage(true),
    },
    tournament: {
      seed({ world }) {
        const seeds = confirmedSeeds(world.competition.snapshot(), world.teams.list());
        world.tournament.seed(seeds.map(({ id, name, members, emblem, account, rank, points }) =>
          ({ id, name, members, emblem, account, rank, points })));
      },
    },
  };

  return async (scope, target, method, args) => {
    if (!Object.hasOwn(COMMANDS, target) || !Object.hasOwn(COMMANDS[target], method) || !Array.isArray(args)) {
      throw invalid("Unknown command.");
    }
    const given = args.slice(0, COMMANDS[target][method]);
    try {
      const run = special[target]?.[method];
      const result = await (run ? run(scope, given) : scope.world[target][method](...given));
      if (target === "teams") scope.world.competition.syncTeams(scope.world.teams.list());
      return result ?? null;
    } catch (error) {
      // The rules refuse with a clear sentence; anything else is a real fault.
      if (error.status || error.constructor !== Error || error.severity) throw error;
      throw invalid(error.message, error.fields);
    }
  };
}
