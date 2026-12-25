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
  return now >= challenge.unlockAt && (challenge.availableUntil == null || now < challenge.availableUntil);
}

export function competitionRemainingMs(competition, now) {
  return Math.max(0, competition.endsAt - now);
}

// Time the decay clock was stopped between two instants. A pause that ended
// before the first acceptance, or began after the submission, must not count.
export function pausedBetween(clock, from, to) {
  if (!clock || !Number.isFinite(from)) return 0;
  const open = Number.isFinite(clock.pausedAt) && clock.pausedAt < to ? to - Math.max(from, clock.pausedAt) : 0;
  if (!Array.isArray(clock.pauses)) return (clock.pausedDurationMs ?? 0) + open;
  return clock.pauses.filter((pause) => pause.at >= from && pause.at < to)
    .reduce((total, pause) => total + pause.durationMs, 0) + open;
}

// Preview only: decay starts at the challenge's first accepted submission,
// never at its unlock time. The eventual backend owns the global timestamp.
export function rewardAt(challenge, now) {
  const {
    initialPoints, minimumPoints, decayAmount, decayIntervalSeconds, firstAcceptedAt, pausedDurationMs = 0,
  } = challenge;
  const intervalMs = Math.max(1, decayIntervalSeconds) * SECOND_MS;
  const started = Number.isFinite(firstAcceptedAt) && firstAcceptedAt <= now;
  const elapsedMs = started ? Math.max(0, now - firstAcceptedAt - pausedDurationMs) : 0;
  const steps = Math.floor(elapsedMs / intervalMs);
  const points = Math.max(minimumPoints, initialPoints - steps * decayAmount);
  const minimumReached = points <= minimumPoints;
  const nextDeductionAt = minimumReached || !started || decayAmount <= 0 ? null : firstAcceptedAt + pausedDurationMs + (steps + 1) * intervalMs;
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
    started,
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
