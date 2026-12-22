import { previewCase } from "../arena-layout/previewData";
import { mockCompetition, mockScoringConfig, mockWaves } from "./mockConfig";
import { isChallengeUnlocked } from "./scoring";

export { formatClock, isChallengeUnlocked, pointsAt, rewardAt } from "./scoring";
export const languages = { python: "Python 3", c: "C", cpp: "C++" };

// Mock competition timeline. Persisting only the start instant keeps the
// competition countdown, wave unlocks and reward decay on one shared clock
// across refreshes. The authoritative server will own this in production.
const timelineKey = "code-arena:mock-competition:v1";

function readCompetitionStart() {
  try {
    const saved = JSON.parse(localStorage.getItem(timelineKey));
    if (Number.isFinite(saved?.startedAt) && saved.startedAt > 0) return saved.startedAt;
    const now = Date.now();
    localStorage.setItem(timelineKey, JSON.stringify({ startedAt: now }));
    return now;
  } catch {
    return Date.now();
  }
}

const competitionStartedAt = readCompetitionStart();

export const competition = {
  startedAt: competitionStartedAt,
  durationSeconds: mockCompetition.durationSeconds,
  endsAt: competitionStartedAt + mockCompetition.durationSeconds * 1000,
};

const standardInput = "First line contains n. Second line contains n space-separated integers.";

function standardStarter(task) {
  return {
    python: `import sys\n\ndef main():\n    data = sys.stdin.read().split()\n    if not data:\n        return\n    n = int(data[0])\n    values = list(map(int, data[1:1 + n]))\n\n    # TODO: ${task}\n\nmain()\n`,
    c: `#include <stdio.h>\n\nint main(void) {\n    int n;\n    if (scanf("%d", &n) != 1) return 0;\n    int values[100000];\n    for (int i = 0; i < n; i++) scanf("%d", &values[i]);\n\n    /* TODO: ${task} */\n    return 0;\n}\n`,
    cpp: `#include <iostream>\n#include <vector>\n\nint main() {\n    int n;\n    if (!(std::cin >> n)) return 0;\n    std::vector<int> values(n);\n    for (int& value : values) std::cin >> value;\n\n    // TODO: ${task}\n    return 0;\n}\n`,
  };
}

function standardCase({ task, constraints, ...data }) {
  return {
    inputSpec: standardInput,
    constraints: constraints ?? ["1 ≤ n ≤ 100,000", "−10,000 ≤ value ≤ 10,000"],
    ...data,
    starterCode: data.starterCode ?? standardStarter(task),
  };
}

// Participant-facing mock catalog. Hidden test data and grading data belong
// on the server and are never part of this file.
const rawCases = [
  {
    id: "missing-log",
    number: previewCase.number,
    title: previewCase.title,
    difficulty: "Easy",
    story: previewCase.statement[0],
    statement: previewCase.statement[1],
    inputSpec: "The first line contains n. The second line contains n − 1 space-separated record IDs.",
    outputSpec: "Print the single missing record ID.",
    examples: [
      { ...previewCase.examples[0], explanation: "The recovered records contain every ID from 1 to 5 except 4." },
      { ...previewCase.examples[1], explanation: "The first record is missing. IDs 2 through 6 are present." },
    ],
    publicTests: [
      { input: "3\n1 2", output: "3" },
      { input: "7\n7 3 1 6 2 4", output: "5" },
    ],
    constraints: previewCase.constraints,
    starterCode: {
      python: "import sys\n\ndef main():\n    data = sys.stdin.read().split()\n    n = int(data[0])\n    records = list(map(int, data[1:]))\n\n    # TODO: find and print the missing record ID\n\nmain()\n",
      c: "#include <stdio.h>\n\nint main(void) {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    int records[100000];\n    for (int i = 0; i < n - 1; i++) scanf(\"%d\", &records[i]);\n\n    /* TODO: find and print the missing record ID */\n    return 0;\n}\n",
      cpp: "#include <iostream>\n#include <vector>\n\nint main() {\n    int n;\n    if (!(std::cin >> n)) return 0;\n    std::vector<int> records(n - 1);\n    for (int& id : records) std::cin >> id;\n\n    // TODO: find and print the missing record ID\n    return 0;\n}\n",
    },
  },
  {
    id: "archive-count",
    number: "02",
    title: "Archive Count",
    difficulty: "Easy",
    statement: "The archive contains 24 cabinets. Each holds 15 folders, and each folder holds 12 records. Return the total number of records in the archive.",
    inputSpec: "No input.",
    outputSpec: "Print the total number of records.",
    publicTests: [{ input: "", output: "4320" }],
    starterCode: {
      python: "def main():\n    cabinets = 24\n    folders = 15\n    records = 12\n\n    # TODO: print the total number of records\n\nmain()\n",
      c: "#include <stdio.h>\n\nint main(void) {\n    int cabinets = 24;\n    int folders = 15;\n    int records = 12;\n\n    /* TODO: print the total number of records */\n    return 0;\n}\n",
      cpp: "#include <iostream>\n\nint main() {\n    int cabinets = 24;\n    int folders = 15;\n    int records = 12;\n\n    // TODO: print the total number of records\n    return 0;\n}\n",
    },
  },
  {
    id: "night-shift",
    number: "03",
    title: "Night Shift",
    difficulty: "Medium",
    story: "Two witnesses disagree about how long the evidence room was empty.",
    statement: "Find the longest interval between consecutive door events recorded during a single night shift.",
    evidence: ["The recorder stores elapsed minutes from the start of the shift. Events appear in chronological order."],
    inputSpec: "One line of space-separated event times in minutes.",
    outputSpec: "Print the longest interval in minutes.",
    examples: [
      { input: "5 12 24 30", output: "12", explanation: "The gaps are 7, 12, and 6, so the longest interval is 12 minutes." },
    ],
    publicTests: [{ input: "0 15 15 40", output: "25" }],
    constraints: ["2 ≤ events ≤ 100,000", "0 ≤ time ≤ 10,000", "Events are listed in chronological order."],
    starterCode: {
      python: "import sys\n\ndef main():\n    times = list(map(int, sys.stdin.read().split()))\n\n    # TODO: print the longest interval between consecutive events\n\nmain()\n",
      c: "#include <stdio.h>\n\nint main(void) {\n    int times[100000];\n    int count = 0;\n    while (scanf(\"%d\", &times[count]) == 1) count++;\n\n    /* TODO: print the longest interval between consecutive events */\n    return 0;\n}\n",
      cpp: "#include <iostream>\n#include <vector>\n\nint main() {\n    std::vector<int> times;\n    int time;\n    while (std::cin >> time) times.push_back(time);\n\n    // TODO: print the longest interval between consecutive events\n    return 0;\n}\n",
    },
  },
  standardCase({
    id: "silent-corridor",
    number: "04",
    title: "Silent Corridor",
    difficulty: "Easy",
    story: "A motion sensor in the east corridor logged a series of readings before it went dark.",
    statement: "Given n sensor readings, count how many readings are below zero.",
    outputSpec: "Print the number of negative readings.",
    examples: [{ input: "5\n3 -1 0 -4 2", output: "2", explanation: "-1 and -4 are below zero." }],
    publicTests: [{ input: "4\n-2 5 -7 -1", output: "3" }],
    task: "print the number of negative readings",
  }),
  standardCase({
    id: "cipher-ledger",
    number: "05",
    title: "Cipher Ledger",
    difficulty: "Medium",
    story: "The cipher ledger stores a list of encoded amounts, and the auditors need a checksum.",
    statement: "Given n encoded values, print their sum modulo 97.",
    outputSpec: "Print the sum of the values modulo 97.",
    examples: [{ input: "3\n10 20 40", output: "70" }],
    publicTests: [{ input: "4\n50 50 50 50", output: "6" }],
    task: "print the sum of the values modulo 97",
  }),
  standardCase({
    id: "broken-chain",
    number: "06",
    title: "Broken Chain",
    difficulty: "Easy",
    story: "The custody chain lists n record identifiers, but one identifier was entered twice.",
    statement: "Given n identifiers where exactly one value appears more than once, print the duplicated identifier.",
    outputSpec: "Print the duplicated identifier.",
    examples: [{ input: "5\n2 4 1 4 5", output: "4" }],
    publicTests: [{ input: "4\n9 3 9 7", output: "9" }],
    task: "find and print the duplicated identifier",
  }),
  standardCase({
    id: "cold-storage",
    number: "07",
    title: "Cold Storage",
    difficulty: "Easy",
    story: "The evidence freezer recorded temperatures overnight and one sensor may have failed.",
    statement: "Given n temperature readings, print the lowest reading.",
    outputSpec: "Print the minimum temperature.",
    examples: [{ input: "5\n4 -2 7 0 -5", output: "-5" }],
    publicTests: [{ input: "3\n12 8 15", output: "8" }],
    task: "find and print the lowest temperature",
  }),
  standardCase({
    id: "redacted-file",
    number: "08",
    title: "Redacted File",
    difficulty: "Medium",
    story: "A redacted case file contains numbered evidence markers, some divisible by three.",
    statement: "Given n evidence markers, count how many are divisible by 3.",
    outputSpec: "Print the number of markers divisible by 3.",
    examples: [{ input: "5\n3 4 6 7 9", output: "3" }],
    publicTests: [{ input: "4\n9 10 12 14", output: "2" }],
    task: "count how many values are divisible by 3",
  }),
  standardCase({
    id: "double-entry",
    number: "09",
    title: "Double Entry",
    difficulty: "Medium",
    story: "An evidence intake sheet lists values in order, but the auditor only needs every other entry.",
    statement: "Given n values, print the sum of the values at odd positions (1-based).",
    outputSpec: "Print the sum of values at positions 1, 3, 5, and so on.",
    examples: [{ input: "5\n10 20 30 40 50", output: "90", explanation: "Positions 1, 3, and 5 hold 10, 30, and 50." }],
    publicTests: [{ input: "4\n1 2 3 4", output: "4" }],
    task: "sum the values at odd 1-based positions",
  }),
  standardCase({
    id: "final-alibi",
    number: "10",
    title: "Final Alibi",
    difficulty: "Hard",
    story: "The suspect repeated the same statement several times during the interview.",
    statement: "Given n values, find the length of the longest contiguous run of identical values.",
    outputSpec: "Print the length of the longest run.",
    examples: [{ input: "8\n1 2 2 2 3 3 4 4", output: "3", explanation: "The value 2 repeats three times in a row." }],
    publicTests: [{ input: "6\n5 5 1 1 1 1", output: "4" }],
    task: "find and print the length of the longest identical run",
  }),
  standardCase({
    id: "sealed-vault",
    number: "11",
    title: "Sealed Vault",
    difficulty: "Hard",
    story: "The vault ledger lists deposit values, and the auditor needs the second largest distinct deposit.",
    statement: "Given n values, print the second largest distinct value.",
    outputSpec: "Print the second largest distinct value.",
    examples: [{ input: "5\n4 9 2 9 7", output: "7" }],
    publicTests: [{ input: "4\n10 10 8 6", output: "8" }],
    task: "find and print the second largest distinct value",
  }),
  standardCase({
    id: "ghost-signal",
    number: "12",
    title: "Ghost Signal",
    difficulty: "Medium",
    story: "A repeating signal was recorded overnight and the strongest reading appeared several times.",
    statement: "Given n values, count how many times the maximum value occurs.",
    outputSpec: "Print the number of occurrences of the maximum value.",
    examples: [{ input: "6\n3 7 7 2 7 1", output: "3" }],
    publicTests: [{ input: "5\n4 4 2 4 1", output: "3" }],
    task: "count how many times the maximum value occurs",
  }),
  standardCase({
    id: "paper-trail",
    number: "13",
    title: "Paper Trail",
    difficulty: "Medium",
    story: "The first and last receipts in the paper trail anchor the entire transaction sequence.",
    statement: "Given n values, print the sum of the first and last values.",
    outputSpec: "Print the sum of the first and last values.",
    examples: [{ input: "5\n8 1 2 3 6", output: "14" }],
    publicTests: [{ input: "4\n7 2 2 5", output: "12" }],
    task: "print the sum of the first and last values",
  }),
  standardCase({
    id: "midnight-audit",
    number: "14",
    title: "Midnight Audit",
    difficulty: "Hard",
    story: "During the midnight audit, the entries should have been sorted but several pairs are out of order.",
    statement: "Given n values, count how many adjacent pairs are out of order (left value greater than right value).",
    outputSpec: "Print the number of out-of-order adjacent pairs.",
    examples: [{ input: "5\n3 5 2 4 1", output: "2", explanation: "The pairs 5 > 2 and 4 > 1 are out of order." }],
    publicTests: [{ input: "4\n9 1 3 2", output: "2" }],
    task: "count adjacent pairs where the left value is greater than the right",
  }),
  standardCase({
    id: "last-witness",
    number: "15",
    title: "Last Witness",
    difficulty: "Expert",
    story: "The final witness gave a range of timings, and the spread between the extremes is the missing clue.",
    statement: "Given n values, print the difference between the maximum and minimum values.",
    outputSpec: "Print the range of the values.",
    examples: [{ input: "5\n12 4 19 7 10", output: "15", explanation: "19 − 4 = 15." }],
    publicTests: [{ input: "3\n6 2 9", output: "7" }],
    task: "print the difference between the maximum and minimum values",
  }),
  // CASES_INSERT
];

const caseById = new Map(rawCases.map((item) => [item.id, item]));

export const waves = mockWaves.map((wave) => {
  if (wave.unlockOffsetSeconds < 0 || wave.unlockOffsetSeconds > mockCompetition.durationSeconds) {
    throw new Error(`Wave unlock offset is outside the competition duration: ${wave.id}`);
  }
  const unlockAt = competition.startedAt + wave.unlockOffsetSeconds * 1000;
  const cases = wave.challenges.map((id) => {
    const item = caseById.get(id);
    const scoring = mockScoringConfig[id];
    if (!item) throw new Error(`Unknown challenge in directory config: ${id}`);
    if (!scoring) throw new Error(`Missing scoring configuration for challenge: ${id}`);
    return {
      ...item,
      waveId: wave.id,
      unlockAt,
      ...scoring,
    };
  });
  return { id: wave.id, label: wave.label, unlockAt, cases };
});

export const challenges = waves.flatMap((wave) => wave.cases);
export const problems = challenges;

export function challengeStatus(challenge, state, now = Date.now()) {
  if (!isChallengeUnlocked(challenge, now)) return "locked";
  if (state?.status === "solved") return "solved";
  if (state?.status === "attempted" || (state?.submissions?.length ?? 0) > 0) return "attempted";
  return "unsolved";
}
