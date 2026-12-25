// The approved competition rules, running on the server. These are the very same
// modules as the frontend, so scores, timers and brackets cannot diverge.
import { createMockTeamsAdapter } from "../../../frontend/src/features/admin/teams/mockTeamsAdapter.js";
import { createChallengeAdapter } from "../../../frontend/src/features/admin/challenges/challengeModel.js";
import { createTournamentSchedule } from "../../../frontend/src/features/admin/tournament/tournamentSchedule.js";
import { createCompetitionMock } from "../../../frontend/src/features/admin/competition/competitionMock.js";
import { lockSharedScores } from "../../../frontend/src/features/admin/competition/lockSharedScores.js";
import { createMockRulesStore } from "../../../frontend/src/features/protocol/mockRulesStore.js";

export function memoryStorage(entries = []) {
  const values = new Map(entries);
  const changed = new Set();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem(key, value) {
      if (values.get(key) === value) return;
      values.set(key, value);
      changed.add(key);
    },
    entries: () => new Map(values),
    changed,
  };
}

export function createWorld({ storage, now = () => Date.now(), actor = "Administrator" }) {
  let competition;
  const teams = createMockTeamsAdapter({ storage, initialTeams: [], live: true });
  const eligible = () => teams.list().filter((team) => team.account === "Enabled").map((team) => team.id);
  const challenges = createChallengeAdapter({
    publicStorage: storage,
    privateStorage: storage,
    getWaves: () => competition.snapshot().waves,
  });
  const tournament = createTournamentSchedule({
    storage,
    now,
    hasPendingStage: (index) =>
      competition.snapshot().pendingSubmissions.some(
        (entry) => ["knockout", "sudden-death"].includes(entry.phase) &&
          ((entry.stageIndex ?? null) === null || entry.stageIndex === index)
      ),
  });
  competition = lockSharedScores(
    createCompetitionMock({
      teams: teams.list(), now, actor, tournament, storage, tournamentMode: "shared",
      resetTournament: () => tournament.resetCompetition(),
      getChallenges: () => challenges.list(),
      getEligibleTeamIds: eligible,
      judgeSubmission: null,
    }),
    {
      // The database transaction already gives this code exclusive access.
      locks: { request: (_name, run) => run() },
      refreshRoster() {}, stageSchedule: tournament, now,
    }
  );
  competition.syncTeams(teams.list());
  const rules = createMockRulesStore({ storage, requirePersistence: true });
  const world = { teams, challenges, tournament, competition, rules, now, storage };

  // Applies every deadline that has passed.
  world.tick = () => {
    const state = competition.snapshot();
    if (state.phase === "phase-one" && state.phaseOneClock?.endsAt <= now()) {
      competition.transition("endPhaseOne", { shared: true });
    }
    const session = tournament.snapshot().sessions.at(-1);
    if (state.phase === "knockout" && session?.status === "running" && now() >= session.endsAt) {
      competition.endTournamentStage(true, session.index);
    } else if (session?.status === "ended" && session.lifecycle !== "COMPLETED") {
      competition.resumeStageBarrier();
    }
    const attempt = session?.suddenDeaths?.at(-1);
    if (attempt && attempt.status !== "ended") competition.resumeSuddenDeathBarrier();
  };
  world.nextDeadline = () => {
    const state = competition.snapshot();
    const session = tournament.snapshot().sessions.at(-1);
    const attempt = session?.suddenDeaths?.at(-1);
    const times = [
      state.phase === "phase-one" && state.phaseOneClock?.endsAt,
      state.phase === "knockout" && session?.status === "running" && session.endsAt,
      attempt?.status === "running" && attempt.endsAt,
      // A deadline in the past is waiting for a pending verdict, which will settle it.
    ].filter((time) => Number.isFinite(time) && time > now());
    return times.length ? Math.min(...times) : null;
  };
  return world;
}
