import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronDown, ChevronLeft, Clock3, CodeXml, Gem, Maximize, Minimize, Play, Send,
  SkipForward, Square,
} from "lucide-react";
import logo from "../../assets/logos/c-ode-full-logo.svg";
import EditorWorkspace, { PanelButton, useWorkspaceLayout } from "./EditorWorkspace";
import { challenges, competition, waves } from "./previewData";
import {
  competitionRemainingMs, earnedPointsAt, formatClock, isChallengeUnlocked, pointsAt, rewardAt,
} from "./scoring";
import { createChallengeState, loadChallengeStates, saveChallengeStates } from "./challengeStore";
import { loadDraft, saveDraft } from "./drafts";
import ProblemFile from "./ProblemFile";
import { ResultsPanel } from "./Results";
import CodeEditor from "./CodeEditor";
import CaseDirectory from "./CaseDirectory";
import LiveMatchScoreboard from "./LiveMatchScoreboard";
import { runPublicTests, solutionCommand, submitSolution } from "./simulation";
import { competitionClock } from "../admin/competition/competitionClock";
import "../arena-layout/arena.css";
import "./editor.css";
import "./directory.css";
import "./sharedArena.css";
import { LIVE } from "../../live/mode.js";

const languages = { python: "Python 3", c: "C", cpp: "C++" };
const fontSizes = [12, 13, 14, 15, 16, 18, 20, 22, 24];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let entryCounter = 0;
const nextEntryId = () => `e${Date.now().toString(36)}-${entryCounter++}`;

function EditorFontSize({ value, onChange }) {
  return (
    <select aria-label="Editor font size" title="Editor font size" value={value}
      onChange={(event) => onChange(Number(event.target.value))}>
      {fontSizes.map((size) => <option key={size} value={size}>{size}px</option>)}
    </select>
  );
}

function metricsLine(result) {
  return `${result.duration.toFixed(2)} s · ${result.memory} MB${LIVE ? "" : " · simulated"}`;
}

function runEntries(result) {
  const entries = [];
  if (result.stderr) entries.push({ kind: "stderr", text: result.stderr });
  if (result.stdout) entries.push({ kind: "stdout", text: result.stdout });
  result.tests.forEach((test) => entries.push({ kind: "test", ...test }));
  if (!result.stderr) entries.push({ kind: "note", text: "Process exited with code 0." });
  entries.push({ kind: "note", text: metricsLine(result) });
  return entries;
}

function submitEntries(result) {
  return [
    ...result.publicTests.map((test) => ({ kind: "test", ...test })),
    { kind: "verdict", verdict: result.verdict },
    { kind: "note", text: `${result.passed} / ${result.total} tests passed · ${metricsLine(result)}` },
  ];
}

function SolutionWorkspace({ data, teamKey, caseState, onCaseChange, fontSize, setFontSize, workspace, now, submissionGate, submitting, cooldownUntil, onSubmissionState, onSimulatedVerdict, onPublicRun, submissionOpen }) {
  const { layout, change, reveal } = workspace;
  const [drafts, setDrafts] = useState(() => Object.fromEntries(
    Object.entries(data.starterCode).map(([id, text]) => [id, loadDraft(data.id, id, text, teamKey)])
  ));
  const [views] = useState(() => new Map());
  const [status, setStatus] = useState("idle");
  const [phase, setPhase] = useState(null);
  const [submitError, setSubmitError] = useState("");
  const token = useRef(0);
  const revision = useRef(0);
  const changeRef = useRef(onCaseChange);
  changeRef.current = onCaseChange;
  const activeRef = useRef(false);

  const languageIds = Object.keys(data.starterCode);
  const language = caseState.language && data.starterCode[caseState.language] ? caseState.language : languageIds[0];
  const starter = data.starterCode[language];
  const publicTestsKey = JSON.stringify(data.publicTests);
  const currentResults = !teamKey || caseState.publicTestsKey === publicTestsKey;
  const view = caseState.view === "judgment" ? "judgment" : "terminal";
  const judgment = caseState.judgment ?? null;
  const draft = drafts[language];
  const running = status !== "idle";
  const busy = running || phase !== null;
  activeRef.current = running || phase !== null;

  const clearRun = { publicResults: null, publicTestsKey: null, runError: "" };
  const setLanguage = (value) => {
    revision.current += 1;
    onCaseChange({ language: value, ...clearRun });
  };
  const setView = (value) => onCaseChange({ view: value });

  useEffect(() => () => {
    token.current += 1;
    if (activeRef.current) {
      changeRef.current((old) => ({
        entries: [...(old.entries ?? []), {
          kind: "note", text: "^C · process stopped when leaving the case.", id: nextEntryId(),
        }].slice(-400),
      }));
    }
  }, []);

  function append(items, extra = {}) {
    const next = items.map((item) => ({ ...item, id: nextEntryId() }));
    onCaseChange((old) => ({
      ...extra,
      entries: [...(old.entries ?? []), ...next].slice(-400),
    }));
  }

  function edit(text) {
    revision.current += 1;
    const next = { ...draft, code: text };
    next.unsaved = !saveDraft(next);
    setDrafts((previous) => ({ ...previous, [language]: next }));
    if (caseState.publicResults || caseState.runError) onCaseChange(clearRun);
  }

  function stop() {
    if (!running) return;
    token.current += 1;
    setStatus("idle");
    setPhase(null);
    append([{ kind: "note", text: "^C · process stopped by user." }]);
  }

  async function run() {
    if (busy || !submissionOpen(data) || !isChallengeUnlocked(data, Date.now())) return;
    const code = draft.code;
    const command = solutionCommand(language);
    setView("terminal");
    reveal();
    const runId = ++token.current;
    const runRevision = revision.current;
    append([{
      kind: "command",
      text: `run ${command} --public-tests`,
    }], clearRun);
    setStatus("running");

    setPhase("Compiling solution…");
    await wait(300);
    if (token.current !== runId) return;
    setPhase("Running public tests…");
    await wait(240);
    if (token.current !== runId) return;
    let result;
    try {
      result = onPublicRun
        ? await onPublicRun(data, language, code, () => token.current === runId)
        : runPublicTests({ problem: data, language, code });
    } catch (error) {
      if (token.current !== runId) return;
      setPhase(null);
      setStatus("idle");
      append([{ kind: "stderr", text: error.message }], { runError: error.message });
      return;
    }
    if (token.current !== runId || !result) return;
    setPhase(null);
    setStatus("idle");
    if (revision.current === runRevision && isChallengeUnlocked(data, Date.now())) {
      append(runEntries(result), { publicResults: result.tests, publicTestsKey, runError: result.stderr });
    }
  }

  function recordSubmission(result, scoring) {
    const submittedAt = scoring?.at ?? Date.now();
    const entries = submitEntries(result).map((entry) => ({ ...entry, id: nextEntryId() }));
    const submission = {
      id: nextEntryId(), at: submittedAt, language,
      verdict: result.verdict, passed: result.passed, total: result.total,
    };
    const awarded = scoring?.earned ?? pointsAt(data, submittedAt);
    const accepted = result.verdict === "accepted";
    onCaseChange((old) => {
      const alreadySolved = old.status === "solved";
      const frozenEarned = old.earnedPoints
        ?? (old.acceptedAt != null ? pointsAt(data, old.acceptedAt) : null);
      return {
        judgment: scoring ? { ...result, scoreDelta: scoring.delta } : result,
        entries: [...(old.entries ?? []), ...entries].slice(-400),
        status: alreadySolved ? "solved" : accepted ? "solved" : "attempted",
        firstAcceptedAt: old.firstAcceptedAt ?? (accepted ? submittedAt : null),
        earnedPoints: alreadySolved ? frozenEarned : accepted ? awarded : null,
        acceptedAt: alreadySolved ? (old.acceptedAt ?? null) : accepted ? submittedAt : null,
        submissions: [...(old.submissions ?? []), submission].slice(-50),
      };
    });
  }

  async function submit() {
    if (busy || !submissionOpen(data) || submissionGate.current.pending || Date.now() < submissionGate.current.until || !isChallengeUnlocked(data, Date.now())) return;
    submissionGate.current.pending = true;
    submissionGate.current.until = Date.now() + 3000;
    onSubmissionState(true, submissionGate.current.until);
    const code = draft.code;
    const submitId = ++token.current;
    setSubmitError("");
    setView("judgment");
    reveal();
    append([{ kind: "command", text: `submit ${solutionCommand(language)} --case ${data.number}` }]);
    setPhase("Compiling and evaluating tests…");
    try {
      const scoring = await onSimulatedVerdict?.(data, language, code);
      const result = scoring?.result ?? submitSolution({ problem: data, language, code });
      if (token.current === submitId) recordSubmission(result, scoring);
    } catch (error) {
      if (token.current === submitId) setSubmitError(error.message);
    } finally {
      submissionGate.current.pending = false;
      onSubmissionState(false, submissionGate.current.until);
      if (token.current === submitId) setPhase(null);
    }
  }

  const editor = (
    <section className="arena-pane ae-editor">
      <header className="ae-toolbar">
        <span className="ae-editor-title"><CodeXml />Solution Editor</span>
        <EditorFontSize value={fontSize} onChange={setFontSize} />
        <select aria-label="Programming language" value={language} onChange={(event) => setLanguage(event.target.value)}>
          {languageIds.map((id) => <option key={id} value={id}>{languages[id]}</option>)}
        </select>
        <PanelButton icon={layout.focus ? Minimize : Maximize} pressed={layout.focus}
          label={layout.focus ? "Exit Focus Mode" : "Enter Focus Mode"}
          onClick={() => change({ focus: !layout.focus })} />
      </header>
      <CodeEditor {...{ language, draft, views, fontSize }} signature={starter.signature} declaration={starter.declaration} onEdit={edit} />
      {draft.legacyCode !== null && <details className="ae-helper"><summary>Previous program draft preserved — expand to copy</summary><pre>{draft.legacyCode}</pre></details>}
      <footer className="arena-actions">
        <span className="ae-sync" data-modified={draft.unsaved} role="status">
          {draft.unsaved ? "Local save failed" : "Saved"}
        </span>
        <button type="button" className={running ? "ae-stop" : undefined}
          disabled={phase !== null} onClick={running ? stop : run}>
          {running ? <Square /> : <Play />}{running ? "Stop" : "Run"}
        </button>
        <button type="button" disabled={caseState.status === "solved" || busy || submitting || now < cooldownUntil} onClick={submit}>
          <Send />{submitting ? "Judging…" : now < cooldownUntil ? `Submit (${Math.ceil((cooldownUntil - now) / 1000)}s)` : "Submit"}
        </button>
      </footer>
    </section>
  );

  return (
    <EditorWorkspace layout={layout} change={change} editor={editor}
      file={<ProblemFile data={data} caseState={caseState} now={now}
        onCollapse={() => change({ fileClosed: true })} />}
      results={<ResultsPanel view={view} onView={setView}
        publicTests={data.publicTests} publicResults={currentResults ? caseState.publicResults : null}
        runError={currentResults ? caseState.runError : ""} submitError={submitError} phase={phase} status={status} judgment={judgment}
        onCollapse={() => change({ consoleClosed: true })} />} />
  );
}

export default function ArenaEditor({ sharedWaves = null, sharedCompetition, teamKey = null, admin = null, onSimulatedVerdict, onPublicRun, onOfficialRequestOpen, matchScoreboard = null, practice = false }) {
  const workspace = useWorkspaceLayout();
  const [fontSize, setFontSize] = useState(14);
  const currentWaves = sharedWaves ?? waves;
  const currentChallenges = sharedWaves ? sharedWaves.flatMap((wave) => wave.cases) : challenges;
  const progressKey = teamKey ? `code-arena:mock-team:${teamKey}:v1` : undefined;
  const [states, setStates] = useState(() => progressKey
    ? loadChallengeStates([], progressKey, true)
    : loadChallengeStates(currentChallenges));
  const sharedStates = useRef(states);
  const [selectedId, setSelectedId] = useState(() =>
    (currentChallenges.find((item) => isChallengeUnlocked(item, Date.now())) ?? currentChallenges[0])?.id ?? null);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const submissionGate = useRef({ pending: false, until: 0 });
  const [submissionState, setSubmissionState] = useState({ pending: false, until: 0 });
  const onSubmissionState = useCallback((pending, until) => setSubmissionState({ pending, until }), []);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!progressKey) saveChallengeStates(states);
  }, [states, progressKey]);

  useEffect(() => {
    if (!progressKey) return undefined;
    const sync = (event) => {
      if (event.key !== progressKey && event.key !== null) return;
      sharedStates.current = loadChallengeStates([], progressKey, true);
      setStates(sharedStates.current);
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [progressKey]);

  // One shared clock drives the competition timer, wave unlock countdowns,
  // Case File reward countdowns, directory cards and the points indicator.
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const interval = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  const updateCase = useCallback((caseId, patch) => {
    const update = (previous) => {
      const old = Object.hasOwn(previous, caseId) ? previous[caseId] : createChallengeState();
      const next = typeof patch === "function" ? patch(old) : patch;
      return { ...previous, [caseId]: { ...old, ...next } };
    };
    if (!progressKey) {
      setStates(update);
      return;
    }
    // Applying a local change to the latest saved state avoids rewriting another
    // tab's progress with this tab's older snapshot.
    sharedStates.current = update({ ...sharedStates.current, ...loadChallengeStates([], progressKey, true) });
    saveChallengeStates(sharedStates.current, progressKey);
    setStates(sharedStates.current);
  }, [progressKey]);

  const scoredWaves = currentWaves.map((wave) => ({
    ...wave,
    cases: wave.cases.map((item) => ({
      ...item, firstAcceptedAt: onSimulatedVerdict ? item.firstAcceptedAt : states[item.id]?.firstAcceptedAt ?? null,
      pausedDurationMs: item.pausedDurationMs ?? 0,
    })),
  }));
  const scoredChallenges = scoredWaves.flatMap((wave) => wave.cases);
  const unlocked = scoredChallenges.filter((item) => isChallengeUnlocked(item, now));
  const selected = sharedWaves ? (unlocked.find((item) => item.id === selectedId) ?? unlocked[0]) : (scoredChallenges.find((item) => item.id === selectedId) ?? unlocked[0] ?? scoredChallenges[0]);
  const currentIndex = unlocked.findIndex((item) => item.id === selected?.id);
  const previous = currentIndex > 0 ? unlocked[currentIndex - 1] : null;
  const next = currentIndex >= 0 && currentIndex < unlocked.length - 1 ? unlocked[currentIndex + 1] : null;
  const localState = Object.hasOwn(states, selected?.id) ? states[selected.id] : createChallengeState();
  // Local editor progress is only a cache. Persisted accepted settlements own
  // solved status and the originally earned amount, including zero-point awards.
  const accepted = sharedCompetition?.submissions?.filter((entry) =>
    entry.teamId === teamKey && entry.challengeId === selected?.id &&
    entry.phase === selected?.phase && entry.verdict === 'accepted' &&
    (!['knockout', 'sudden-death'].includes(entry.phase) || entry.matchId === selected?.matchId) &&
    (entry.phase !== 'sudden-death' || entry.attemptId === selected?.attemptId))
    .sort((a, b) => Date.parse(a.time) - Date.parse(b.time))[0];
  const selectedState = accepted
    ? { ...localState, status: 'solved', earnedPoints: accepted.amount, acceptedAt: Date.parse(accepted.time) }
    : selected?.phase === 'sudden-death' ? { ...localState, status: 'unsolved' } : localState;
  const solved = selectedState.status === "solved";
  const currentValue = selected ? rewardAt(selected, now).points : 0;
  const displayPoints = selected && solved ? earnedPointsAt(selected, selectedState, now) : currentValue;
  const problem = selected ? { ...selected, points: displayPoints, earnedPoints: solved ? displayPoints : null } : null;
  const clock = sharedWaves ? competitionClock(sharedCompetition, now) : { remainingMs: competitionRemainingMs(competition, now) };
  const submissionOpen = (entry) => (!sharedWaves || !sharedCompetition ||
    (entry.phase === 'phase-one'
      ? sharedCompetition.phase === 'phase-one' && sharedCompetition.phaseOneClock?.endsAt > Date.now()
      : !['knockout', 'sudden-death'].includes(entry.phase) || onOfficialRequestOpen?.(entry) === true));
  const competitionTimer = clock ? formatClock(clock.remainingMs) : "--:--:--";

  const selectChallenge = useCallback((challenge) => {
    if (!challenge || !isChallengeUnlocked(challenge, Date.now())) return;
    setSelectedId(challenge.id);
    setDirectoryOpen(false);
    triggerRef.current?.focus();
  }, []);

  const closeDirectory = useCallback((reason) => {
    setDirectoryOpen(false);
    if (reason === "escape" || reason === "close") triggerRef.current?.focus();
  }, []);

  return (
    <main className={`arena ae${sharedWaves || practice ? ' ae-shared' : ''}${matchScoreboard?.visible ? ' ae-has-match-scoreboard' : ''}`}>
      <header className="arena-bar flex items-center justify-between">
        <div className="flex items-center ae-bar-left">
          <img src={logo} alt="C-ODE" />
          {practice && <span>MOCK PRACTICE</span>}
          <div className="ae-case-anchor">
            <button ref={triggerRef} type="button" className="ae-case-trigger" aria-haspopup="dialog"
              aria-expanded={directoryOpen} aria-controls="case-directory" title="Open Case Directory"
              onClick={() => setDirectoryOpen((value) => !value)}>
              <span>{problem ? `Case ${problem.number}` : 'Case Directory'}</span><ChevronDown aria-hidden="true" />
            </button>
            <CaseDirectory open={directoryOpen} onClose={closeDirectory} triggerRef={triggerRef}
              waves={scoredWaves} states={states} selectedId={problem?.id} onSelect={selectChallenge} now={now} admin={admin} />
          </div>
          <div className="ae-case-nav" role="group" aria-label="Case navigation">
            <button type="button" aria-label="Previous case" title="Previous unlocked case"
              disabled={!previous} onClick={() => selectChallenge(previous)}>
              <ChevronLeft aria-hidden="true" /><span>Previous</span>
            </button>
            <button type="button" aria-label="Skip to next case" title="Skip to next unlocked case"
              disabled={!next} onClick={() => selectChallenge(next)}>
              <SkipForward aria-hidden="true" /><span>Skip</span>
            </button>
          </div>
        </div>
        <span className="arena-time flex items-center gap-2" role="timer"
          aria-label={!clock ? "Competition countdown inactive" : clock.paused ? "Competition countdown paused" : "Competition countdown"}><Clock3 />{competitionTimer}</span>
        <span className="flex items-center gap-2"><Gem />{problem?.points ?? 0} PTS</span>
      </header>
      {matchScoreboard?.error && <div role="status">Live match scoreboard unavailable. Arena remains available.</div>}
      <LiveMatchScoreboard data={matchScoreboard} />
      {problem && <SolutionWorkspace key={JSON.stringify([problem.id, Object.values(problem.starterCode).map(({ declaration }) => declaration)])} data={problem} teamKey={teamKey} caseState={selectedState}
        onCaseChange={(patch) => updateCase(problem.id, patch)} fontSize={fontSize}
        setFontSize={setFontSize} workspace={workspace} now={now}
        submissionGate={submissionGate} submitting={submissionState.pending}
         cooldownUntil={submissionState.until} onSubmissionState={onSubmissionState} onSimulatedVerdict={onSimulatedVerdict} onPublicRun={onPublicRun} submissionOpen={submissionOpen} />}
      {!problem && <div className="ae-empty-shared">No cases are open{LIVE ? "" : " in this development preview"}. Open Case Directory to view waves.</div>}
    </main>
  );
}
