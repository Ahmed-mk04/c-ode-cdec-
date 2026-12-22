import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  mockCompetition, mockScoringConfig, mockWaves,
} from "../frontend/src/features/arena-editor/mockConfig.js";
import {
  competitionRemainingMs, earnedPointsAt, formatClock, isChallengeUnlocked, pointsAt, rewardAt,
} from "../frontend/src/features/arena-editor/scoring.js";
import { submitSolution } from "../frontend/src/features/arena-editor/simulation.js";

const unlockAt = Date.UTC(2026, 0, 1, 12, 0, 0);
const minute = 60_000;
const baseChallenge = {
  initialPoints: 250,
  minimumPoints: 100,
  decayIntervalSeconds: 60,
  decayAmount: 10,
  unlockAt,
  firstAcceptedAt: unlockAt,
};

describe("Arena dynamic reward calculation", () => {
  it("keeps full points until the first accepted submission", () => {
    const unsolved = rewardAt({ ...baseChallenge, firstAcceptedAt: null }, unlockAt + 300 * minute);
    assert.equal(unsolved.points, 250);
    assert.equal(unsolved.nextDeductionAt, null);
    assert.equal(unsolved.started, false);
    const atUnlock = rewardAt(baseChallenge, unlockAt);
    assert.equal(atUnlock.points, 250);
    assert.equal(atUnlock.steps, 0);
    assert.equal(atUnlock.nextDeduction, 10);
    assert.equal(atUnlock.nextDeductionAt, unlockAt + minute);
    assert.equal(atUnlock.msUntilNextDeduction, minute);
    assert.equal(atUnlock.remainingFraction, 1);

    const beforeUnlock = rewardAt(baseChallenge, unlockAt - 30_000);
    assert.equal(beforeUnlock.points, 250);
    assert.equal(beforeUnlock.nextDeductionAt, null);
    assert.equal(beforeUnlock.started, false);
  });

  it("uses independent first-accepted timestamps for each challenge", () => {
    const first = { ...baseChallenge, firstAcceptedAt: unlockAt };
    const second = { ...baseChallenge, firstAcceptedAt: unlockAt + minute };
    assert.equal(pointsAt(first, unlockAt + 2 * minute), 230);
    assert.equal(pointsAt(second, unlockAt + 2 * minute), 240);
    assert.equal(pointsAt({ ...first, firstAcceptedAt: null }, unlockAt + 2 * minute), 250);
  });

  it("deducts only at completed interval boundaries", () => {
    assert.equal(rewardAt(baseChallenge, unlockAt + 59_999).points, 250);
    assert.equal(rewardAt(baseChallenge, unlockAt + 59_999).steps, 0);

    const firstBoundary = rewardAt(baseChallenge, unlockAt + minute);
    assert.equal(firstBoundary.points, 240);
    assert.equal(firstBoundary.steps, 1);
    assert.equal(firstBoundary.nextDeductionAt, unlockAt + 2 * minute);
    assert.equal(firstBoundary.msUntilNextDeduction, minute);
    assert.equal(firstBoundary.remainingFraction, 1);

    const midInterval = rewardAt(baseChallenge, unlockAt + 5 * minute + 30_000);
    assert.equal(midInterval.points, 200);
    assert.equal(midInterval.steps, 5);
    assert.equal(midInterval.msUntilNextDeduction, 30_000);
    assert.equal(midInterval.remainingFraction, 0.5);
  });

  it("stops at the minimum reward and removes the next deduction", () => {
    const justBeforeMin = rewardAt(baseChallenge, unlockAt + 14 * minute + 59_999);
    assert.equal(justBeforeMin.points, 110);
    assert.equal(justBeforeMin.minimumReached, false);
    assert.equal(justBeforeMin.nextDeduction, 10);
    assert.equal(justBeforeMin.msUntilNextDeduction, 1);

    const atMin = rewardAt(baseChallenge, unlockAt + 15 * minute);
    assert.equal(atMin.points, 100);
    assert.equal(atMin.minimumReached, true);
    assert.equal(atMin.nextDeductionAt, null);
    assert.equal(atMin.nextDeduction, 0);
    assert.equal(atMin.msUntilNextDeduction, 0);
    assert.equal(atMin.remainingFraction, 0);

    const longAfter = rewardAt(baseChallenge, unlockAt + 500 * minute);
    assert.equal(longAfter.points, 100);
    assert.equal(longAfter.minimumReached, true);
    assert.equal(longAfter.nextDeductionAt, null);
  });

  it("reports the actual next deduction when the final step is smaller than the decay amount", () => {
    const nearMinimum = {
      initialPoints: 250, minimumPoints: 115, decayIntervalSeconds: 60, decayAmount: 30, unlockAt, firstAcceptedAt: unlockAt,
    };
    const beforeFinalDrop = rewardAt(nearMinimum, unlockAt + 4 * minute);
    assert.equal(beforeFinalDrop.points, 130);
    assert.equal(beforeFinalDrop.nextDeduction, 15, "final visible drop will not go below the minimum");
    assert.equal(beforeFinalDrop.minimumReached, false);

    const clamped = rewardAt(nearMinimum, unlockAt + 5 * minute);
    assert.equal(clamped.points, 115);
    assert.equal(clamped.minimumReached, true);
    assert.equal(clamped.nextDeductionAt, null);
  });

  it("uses the challenge's first acceptance and not participant solve counts", () => {
    const now = unlockAt + 7 * minute + 15_000;
    const first = rewardAt(baseChallenge, now);
    const withIrrelevantFields = rewardAt({ ...baseChallenge, solvers: 10_000, popularity: 99 }, now);
    assert.deepEqual(withIrrelevantFields, first);
    assert.equal(pointsAt(baseChallenge, now), 180);
    assert.equal(rewardAt(baseChallenge, now).points, 180);
  });

  it("freezes earned points after acceptance and ignores later decay", () => {
    const submittedAt = unlockAt + 2 * minute + 5_000;
    const frozen = pointsAt(baseChallenge, submittedAt);
    assert.equal(frozen, 230);
    const state = { status: "solved", earnedPoints: frozen, acceptedAt: submittedAt };
    assert.equal(earnedPointsAt(baseChallenge, state, submittedAt + 20 * minute), 230);
    assert.equal(earnedPointsAt(baseChallenge, state, unlockAt + 500 * minute), 230);

    const legacyState = { status: "solved", earnedPoints: null, acceptedAt: submittedAt };
    assert.equal(earnedPointsAt(baseChallenge, legacyState, submittedAt + 20 * minute), 230);
  });
});

it("does not expose individual simulated hidden-test results", () => {
  const result = submitSolution({
    problem: { publicTests: [{ input: "1", output: "2" }] },
    language: "python",
    code: "print(2)",
  });
  assert.equal(Object.hasOwn(result, "hiddenTests"), false);
  assert.equal(JSON.stringify(result).includes("Hidden test"), false);
});

describe("Arena shared timeline helpers", () => {
  it("formats and clamps countdowns", () => {
    assert.equal(formatClock(2 * 60 * 60 * 1000), "02:00:00");
    assert.equal(formatClock(1), "00:00:01");
    assert.equal(formatClock(61_000), "00:01:01");
    assert.equal(formatClock(0), "00:00:00");
    assert.equal(formatClock(-5_000), "00:00:00");
  });

  it("derives remaining competition time from one shared end timestamp", () => {
    const competition = { startedAt: 1_000, durationSeconds: 120, endsAt: 121_000 };
    assert.equal(competitionRemainingMs(competition, 1_000), 120_000);
    assert.equal(competitionRemainingMs(competition, 61_000), 60_000);
    assert.equal(competitionRemainingMs(competition, 130_000), 0);
  });

  it("unlocks challenges at their own timestamp", () => {
    assert.equal(isChallengeUnlocked({ unlockAt }, unlockAt - 1), false);
    assert.equal(isChallengeUnlocked({ unlockAt }, unlockAt), true);
    assert.equal(isChallengeUnlocked({ unlockAt }, unlockAt + 1), true);
  });
});

describe("Arena mock scoring configuration", () => {
  const ids = mockWaves.flatMap((wave) => wave.challenges);

  it("defines a full schedule inside the competition duration", () => {
    assert.ok(mockCompetition.durationSeconds > 0);
    assert.equal(mockWaves.length, 2);
    assert.ok(mockWaves.some((wave) => wave.unlockOffsetSeconds > 0), "one wave should still be scheduled to unlock");
    for (const wave of mockWaves) {
      assert.ok(wave.unlockOffsetSeconds >= 0, `${wave.id} cannot unlock before the competition`);
      assert.ok(wave.unlockOffsetSeconds <= mockCompetition.durationSeconds, `${wave.id} must unlock before the competition ends`);
      assert.ok(wave.challenges.length > 0);
    }
  });

  it("configures every scheduled challenge independently", () => {
    assert.equal(new Set(ids).size, ids.length, "challenge ids must be unique");
    assert.deepEqual([...ids].sort(), Object.keys(mockScoringConfig).sort());
    for (const id of ids) {
      const config = mockScoringConfig[id];
      assert.ok(Number.isFinite(config.initialPoints) && config.initialPoints > 0, `${id} initial points`);
      assert.ok(Number.isFinite(config.minimumPoints) && config.minimumPoints >= 0, `${id} minimum points`);
      assert.ok(config.minimumPoints < config.initialPoints, `${id} minimum must be below initial`);
      assert.ok(Number.isFinite(config.decayIntervalSeconds) && config.decayIntervalSeconds > 0, `${id} decay interval`);
      assert.ok(Number.isFinite(config.decayAmount) && config.decayAmount > 0, `${id} decay amount`);
    }
  });

  it("decays from initial to the configured floor without going lower", () => {
    for (const id of ids) {
      const config = mockScoringConfig[id];
      const challenge = { ...config, unlockAt, firstAcceptedAt: unlockAt };
      assert.equal(rewardAt(challenge, unlockAt).points, config.initialPoints, `${id} starts at initial points`);
      const intervalsToFloor = Math.ceil((config.initialPoints - config.minimumPoints) / config.decayAmount);
      const atFloor = rewardAt(challenge, unlockAt + intervalsToFloor * config.decayIntervalSeconds * 1000);
      assert.equal(atFloor.points, config.minimumPoints, `${id} reaches its configured minimum`);
      assert.equal(atFloor.minimumReached, true, `${id} reports minimum reached`);
      assert.equal(atFloor.nextDeductionAt, null, `${id} removes the next deduction at minimum`);
      assert.equal(rewardAt(challenge, unlockAt + (intervalsToFloor + 100) * config.decayIntervalSeconds * 1000).points,
        config.minimumPoints, `${id} stays at the minimum`);
    }
  });
});
