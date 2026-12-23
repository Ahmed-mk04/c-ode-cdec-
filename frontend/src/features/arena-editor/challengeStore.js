// Per-challenge participant state for the Arena preview. Each challenge keeps
// its own language, terminal transcript, judgment, submission history and
// progress so switching cases can never overwrite another case's work.
// Keep the legacy unlock-decay state intact; it cannot be interpreted as
// first-accepted global scoring data.
const storageKey = "code-arena:challenges:v2";
const maxEntries = 400;
const maxSubmissions = 50;

export function createChallengeState() {
  return {
    language: null,
    status: "unsolved",
    earnedPoints: null,
    acceptedAt: null,
    firstAcceptedAt: null,
    submissions: [],
    mode: "stdin",
    view: "terminal",
    entries: [],
    judgment: null,
    publicResults: null,
    publicTestsKey: null,
    runError: "",
  };
}

function sanitizeState(raw) {
  const base = createChallengeState();
  if (!raw || typeof raw !== "object") return base;
  const entries = Array.isArray(raw.entries)
    ? raw.entries.filter((entry) => entry && typeof entry === "object" && typeof entry.kind === "string" && entry.id != null).slice(-maxEntries)
    : [];
  const submissions = Array.isArray(raw.submissions)
    ? raw.submissions.filter((item) => item && typeof item === "object").slice(-maxSubmissions)
    : [];
  const status = raw.status === "solved" || raw.status === "attempted" ? raw.status : "unsolved";
  return {
    language: typeof raw.language === "string" ? raw.language : base.language,
    status,
    earnedPoints: Number.isFinite(raw.earnedPoints) ? raw.earnedPoints : null,
    acceptedAt: Number.isFinite(raw.acceptedAt) ? raw.acceptedAt : null,
    firstAcceptedAt: Number.isFinite(raw.firstAcceptedAt) ? raw.firstAcceptedAt : null,
    submissions,
    mode: raw.mode === "public" ? "public" : "stdin",
    view: raw.view === "judgment" ? "judgment" : "terminal",
    entries,
    judgment: raw.judgment && typeof raw.judgment === "object" ? raw.judgment : null,
    publicResults: Array.isArray(raw.publicResults) ? raw.publicResults : null,
    publicTestsKey: typeof raw.publicTestsKey === "string" ? raw.publicTestsKey : null,
    runError: typeof raw.runError === "string" ? raw.runError : "",
  };
}

export function loadChallengeStates(challenges, key = storageKey, preserveOthers = false) {
  let saved = {};
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    if (parsed && typeof parsed === "object") saved = parsed;
  } catch {
    // Storage can be unavailable in private browsing.
  }
  const ids = new Set([...challenges.map((challenge) => challenge.id), ...(preserveOthers ? Object.keys(saved) : [])]);
  return Object.fromEntries([...ids].map((id) => [
    id,
    sanitizeState(saved[id]),
  ]));
}

export function saveChallengeStates(states, key = storageKey) {
  try {
    const next = JSON.stringify(states);
    if (localStorage.getItem(key) !== next) localStorage.setItem(key, next);
  } catch {
    // Progress still works for the current session if storage is full.
  }
}
