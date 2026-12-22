// Mock organizer configuration for the Arena preview. These values mirror the
// shape a future Admin Dashboard / authoritative backend will supply.
// All durations are in seconds and all point values are integers.
export const mockCompetition = {
  durationSeconds: 2 * 60 * 60,
};

export const mockWaves = [
  {
    id: "wave-01",
    label: "Wave 01",
    unlockOffsetSeconds: 0,
    challenges: [
      "missing-log", "archive-count", "night-shift", "silent-corridor",
      "cipher-ledger", "broken-chain", "cold-storage", "redacted-file",
      "double-entry", "final-alibi",
    ],
  },
  {
    id: "wave-02",
    label: "Wave 02",
    unlockOffsetSeconds: 30 * 60,
    challenges: [
      "sealed-vault", "ghost-signal", "paper-trail", "midnight-audit",
      "last-witness",
    ],
  },
];

export const mockScoringConfig = {
  "missing-log": { initialPoints: 150, decayIntervalSeconds: 300, decayAmount: 10, minimumPoints: 60 },
  "archive-count": { initialPoints: 100, decayIntervalSeconds: 240, decayAmount: 10, minimumPoints: 50 },
  "night-shift": { initialPoints: 250, decayIntervalSeconds: 420, decayAmount: 20, minimumPoints: 100 },
  "silent-corridor": { initialPoints: 150, decayIntervalSeconds: 360, decayAmount: 15, minimumPoints: 60 },
  "cipher-ledger": { initialPoints: 200, decayIntervalSeconds: 480, decayAmount: 20, minimumPoints: 80 },
  "broken-chain": { initialPoints: 200, decayIntervalSeconds: 300, decayAmount: 25, minimumPoints: 80 },
  "cold-storage": { initialPoints: 150, decayIntervalSeconds: 600, decayAmount: 10, minimumPoints: 60 },
  "redacted-file": { initialPoints: 300, decayIntervalSeconds: 540, decayAmount: 30, minimumPoints: 120 },
  "double-entry": { initialPoints: 250, decayIntervalSeconds: 360, decayAmount: 25, minimumPoints: 100 },
  "final-alibi": { initialPoints: 350, decayIntervalSeconds: 600, decayAmount: 50, minimumPoints: 140 },
  "sealed-vault": { initialPoints: 300, decayIntervalSeconds: 420, decayAmount: 25, minimumPoints: 120 },
  "ghost-signal": { initialPoints: 350, decayIntervalSeconds: 480, decayAmount: 35, minimumPoints: 140 },
  "paper-trail": { initialPoints: 400, decayIntervalSeconds: 540, decayAmount: 40, minimumPoints: 160 },
  "midnight-audit": { initialPoints: 250, decayIntervalSeconds: 360, decayAmount: 20, minimumPoints: 100 },
  "last-witness": { initialPoints: 500, decayIntervalSeconds: 600, decayAmount: 50, minimumPoints: 200 },
};
