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
import {
  createInteractiveSession, runPublicTests, solutionCommand, submitSolution,
} from "./simulation";
import "../arena-layout/arena.css";
import "./editor.css";
import "./directory.css";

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
  return `${result.duration.toFixed(2)} s · ${result.memory} MB · simulated`;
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

function sessionEntries(events) {
  const entries = [];
  for (const event of events) {
    if (event.type === "stdout") entries.push({ kind: "stdout", text: event.text });
    else if (event.type === "stderr") entries.push({ kind: "stderr", text: event.text });
    else if (event.type === "exit") {
      if (event.code != null) entries.push({ kind: "note", text: `Process exited with code ${event.code}.` });
      entries.push({ kind: "note", text: metricsLine(event) });
    }
  }
  return entries;
}

function submitEntries(result) {
  return [
    ...result.publicTests.map((test) => ({ kind: "test", ...test })),
    ...result.hiddenTests.map((test) => ({ kind: "test", ...test })),
    { kind: "verdict", verdict: result.verdict },
    { kind: "note", text: `${result.passed} / ${result.total} tests passed · ${metricsLine(result)}` },
  ];
}

function SolutionWorkspace({ data, caseState, onCaseChange, fontSize, setFontSize, workspace, now }) {
  const { layout, change, reveal } = workspace;
  const [drafts, setDrafts] = useState(() => Object.fromEntries(
    Object.entries(data.starterCode).map(([id, text]) => [id, loadDraft(data.id, id, text)])
  ));
  const [views] = useState(() => new Map());
  const [status, setStatus] = useState("idle");
  const [typed, setTyped] = useState("");
  const [phase, setPhase] = useState(null);
  const session = useRef(null);
  const token = useRef(0);
  const changeRef = useRef(onCaseChange);
  changeRef.current = onCaseChange;
  const activeRef = useRef(false);

  const languageIds = Object.keys(data.starterCode);
  const language = caseState.language && data.starterCode[caseState.language] ? caseState.language : languageIds[0];
  const mode = caseState.mode === "public" ? "public" : "stdin";
  const view = caseState.view === "judgment" ? "judgment" : "terminal";
  const judgment = caseState.judgment ?? null;
  const entries = caseState.entries ?? [];
  const draft = drafts[language];
  const running = status !== "idle";
  const busy = running || phase !== null;
  activeRef.current = running || phase !== null;

  const setLanguage = (value) => onCaseChange({ language: value });
  const setMode = (value) => onCaseChange({ mode: value });
  const setView = (value) => onCaseChange({ view: value });

  useEffect(() => () => {
    token.current += 1;
    session.current = null;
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
    const next = { ...draft, code: text };
    next.unsaved = !saveDraft(next);
    setDrafts((previous) => ({ ...previous, [language]: next }));
  }

  function finishSession(events) {
    session.current = null;
    setStatus("idle");
    setPhase(null);
    setTyped("");
    append(sessionEntries(events));
  }

  function stop() {
    if (!running) return;
    token.current += 1;
    session.current = null;
    setStatus("idle");
    setPhase(null);
    setTyped("");
    append([{ kind: "note", text: "^C · process stopped by user." }]);
  }

  function sendLine(line) {
    const active = session.current;
    if (!active || status !== "waiting") return;
    setTyped("");
    append([{ kind: "stdin", text: line }]);
    const step = active.send(line);
    if (step.state === "finished") finishSession(step.events);
  }

  async function run() {
    if (busy) return;
    const code = draft.code;
    const command = solutionCommand(language);
    setView("terminal");
    reveal();
    const runId = ++token.current;
    append([{
      kind: "command",
      text: mode === "public" ? `run ${command} --public-tests` : `run ${command}`,
    }]);
    setStatus("running");

    if (mode === "public") {
      setPhase("Compiling solution…");
      await wait(300);
      if (token.current !== runId) return;
      setPhase("Running public tests…");
      await wait(240);
      if (token.current !== runId) return;
      const result = runPublicTests({ problem: data, language, code });
      setPhase(null);
      setStatus("idle");
      append(runEntries(result));
      return;
    }

    setPhase("Starting process…");
    await wait(320);
    if (token.current !== runId) return;
    const active = createInteractiveSession({ problem: data, language, code });
    session.current = active;
    const step = active.start();
    if (step.state === "waiting") {
      setPhase(null);
      setStatus("waiting");
      setTyped("");
    } else {
      finishSession(step.events);
    }
  }

  function recordSubmission(result) {
    const submittedAt = Date.now();
    const entries = submitEntries(result).map((entry) => ({ ...entry, id: nextEntryId() }));
    const submission = {
      id: nextEntryId(), at: submittedAt, language,
      verdict: result.verdict, passed: result.passed, total: result.total,
    };
    const awarded = pointsAt(data, submittedAt);
    const accepted = result.verdict === "accepted";
    onCaseChange((old) => {
      const alreadySolved = old.status === "solved";
      const frozenEarned = old.earnedPoints
        ?? (old.acceptedAt != null ? pointsAt(data, old.acceptedAt) : null);
      return {
        judgment: result,
        entries: [...(old.entries ?? []), ...entries].slice(-400),
        status: alreadySolved ? "solved" : accepted ? "solved" : "attempted",
        earnedPoints: alreadySolved ? frozenEarned : accepted ? awarded : null,
        acceptedAt: alreadySolved ? (old.acceptedAt ?? null) : accepted ? submittedAt : null,
        submissions: [...(old.submissions ?? []), submission].slice(-50),
      };
    });
  }

  async function submit() {
    if (busy) return;
    const code = draft.code;
    const submitId = ++token.current;
    setView("judgment");
    reveal();
    append([{ kind: "command", text: `submit ${solutionCommand(language)} --case ${data.number}` }]);
    setPhase("Compiling and evaluating tests…");
    await wait(650);
    if (token.current !== submitId) return;
    const result = submitSolution({ problem: data, language, code });
    recordSubmission(result);
    setPhase(null);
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
      <CodeEditor {...{ language, draft, views, fontSize }} onEdit={edit} />
      <footer className="arena-actions">
        <span className="ae-sync" data-modified={draft.unsaved} role="status">
          {draft.unsaved ? "Local save failed" : "Saved"}
        </span>
        <button type="button" className={running ? "ae-stop" : undefined}
          disabled={phase !== null} onClick={running ? stop : run}>
          {running ? <Square /> : <Play />}{running ? "Stop" : "Run"}
        </button>
        <button type="button" disabled={busy} onClick={submit}>
          <Send />Submit
        </button>
      </footer>
    </section>
  );

  return (
    <EditorWorkspace layout={layout} change={change} editor={editor}
      file={<ProblemFile data={data} caseState={caseState} now={now}
        onCollapse={() => change({ fileClosed: true })} />}
      results={<ResultsPanel view={view} onView={setView} mode={mode} onMode={setMode}
        entries={entries} phase={phase} status={status} typed={typed} onTyped={setTyped}
        onLine={sendLine} judgment={judgment}
        onClear={() => onCaseChange({ entries: [] })}
        onCollapse={() => change({ consoleClosed: true })} />} />
  );
}

export default function ArenaEditor() {
  const workspace = useWorkspaceLayout();
  const [fontSize, setFontSize] = useState(14);
  const [states, setStates] = useState(() => loadChallengeStates(challenges));
  const [selectedId, setSelectedId] = useState(() =>
    (challenges.find((item) => isChallengeUnlocked(item)) ?? challenges[0]).id);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const triggerRef = useRef(null);

  useEffect(() => {
    saveChallengeStates(states);
  }, [states]);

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
    setStates((previous) => {
      const old = previous[caseId] ?? createChallengeState();
      const next = typeof patch === "function" ? patch(old) : patch;
      return { ...previous, [caseId]: { ...old, ...next } };
    });
  }, []);

  const unlocked = challenges.filter((item) => isChallengeUnlocked(item, now));
  const selected = challenges.find((item) => item.id === selectedId) ?? unlocked[0] ?? challenges[0];
  const currentIndex = unlocked.findIndex((item) => item.id === selected.id);
  const previous = currentIndex > 0 ? unlocked[currentIndex - 1] : null;
  const next = currentIndex >= 0 && currentIndex < unlocked.length - 1 ? unlocked[currentIndex + 1] : null;
  const selectedState = states[selected.id] ?? createChallengeState();
  const solved = selectedState.status === "solved";
  const currentValue = rewardAt(selected, now).points;
  const displayPoints = solved ? earnedPointsAt(selected, selectedState, now) : currentValue;
  const problem = { ...selected, points: displayPoints, earnedPoints: solved ? displayPoints : null };
  const competitionTimer = formatClock(competitionRemainingMs(competition, now));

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
    <main className="arena ae">
      <header className="arena-bar flex items-center justify-between">
        <div className="flex items-center ae-bar-left">
          <img src={logo} alt="C-ODE" />
          <div className="ae-case-anchor">
            <button ref={triggerRef} type="button" className="ae-case-trigger" aria-haspopup="dialog"
              aria-expanded={directoryOpen} aria-controls="case-directory" title="Open Case Directory"
              onClick={() => setDirectoryOpen((value) => !value)}>
              <span>Case {problem.number}</span><ChevronDown aria-hidden="true" />
            </button>
            <CaseDirectory open={directoryOpen} onClose={closeDirectory} triggerRef={triggerRef}
              waves={waves} states={states} selectedId={problem.id} onSelect={selectChallenge} now={now} />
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
        <span className="arena-time flex items-center gap-2"><Clock3 />{competitionTimer}</span>
        <span className="flex items-center gap-2"><Gem />{problem.points} PTS</span>
      </header>
      <SolutionWorkspace key={problem.id} data={problem} caseState={selectedState}
        onCaseChange={(patch) => updateCase(problem.id, patch)} fontSize={fontSize}
        setFontSize={setFontSize} workspace={workspace} now={now} />
    </main>
  );
}
