// Pure competition-timing and dynamic-scoring rules for the Arena preview.
// The UI reads every timer, unlock state and reward from these helpers so a
// later authoritative server can replace this module without changing the UI.
export const SECOND_MS = 1000;

const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));

export function formatClock(ms) {
  const total = Math.max(0, Math.ceil(ms / SECOND_MS));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

export function isChallengeUnlocked(challenge, now) {
  return now >= challenge.unlockAt;
}

export function competitionRemainingMs(competition, now) {
  return Math.max(0, competition.endsAt - now);
}

// currentPoints = max(minimumPoints,
//   initialPoints - floor(elapsedSinceUnlock / decayIntervalSeconds) * decayAmount)
// Rewards depend only on the challenge's own schedule, never on participation.
export function rewardAt(challenge, now) {
  const {
    initialPoints, minimumPoints, decayAmount, decayIntervalSeconds, unlockAt,
  } = challenge;
  const intervalMs = Math.max(1, decayIntervalSeconds) * SECOND_MS;
  const elapsedMs = Math.max(0, now - unlockAt);
  const steps = Math.floor(elapsedMs / intervalMs);
  const points = Math.max(minimumPoints, initialPoints - steps * decayAmount);
  const minimumReached = points <= minimumPoints;
  const nextDeductionAt = minimumReached ? null : unlockAt + (steps + 1) * intervalMs;
  const msUntilNextDeduction = nextDeductionAt == null ? 0 : Math.max(0, nextDeductionAt - now);
  const nextDeduction = minimumReached ? 0 : Math.min(decayAmount, points - minimumPoints);
  const remainingFraction = minimumReached ? 0 : clamp(msUntilNextDeduction / intervalMs, 0, 1);

  return {
    points,
    steps,
    minimumReached,
    nextDeduction,
    nextDeductionAt,
    msUntilNextDeduction,
    remainingFraction,
  };
}

export function pointsAt(challenge, now) {
  return rewardAt(challenge, now).points;
}

// Earned points are frozen on the first Accepted submission. Missing legacy
// earned values fall back to the reward at the recorded acceptance time.
export function earnedPointsAt(challenge, state, now) {
  if (Number.isFinite(state?.earnedPoints)) return state.earnedPoints;
  return rewardAt(challenge, state?.acceptedAt ?? now).points;
}
