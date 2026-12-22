import { useEffect, useLayoutEffect, useRef } from "react";
import {
  ChevronDown, CircleCheck, CircleX, Eraser, Gavel, LoaderCircle,
  LockKeyhole, Terminal, TriangleAlert,
} from "lucide-react";
import { PanelButton } from "./EditorWorkspace";
import { verdictLabels } from "./simulation";

function Verdict({ verdict, compact = false }) {
  const Icon = verdict === "accepted" ? CircleCheck : TriangleAlert;
  return (
    <div className={`ae-verdict${compact ? " ae-verdict-compact" : ""}`} role="status" data-verdict={verdict}>
      <Icon aria-hidden="true" />{verdictLabels[verdict]}
    </div>
  );
}

function TestResult({ test }) {
  return (
    <div className="ae-test" data-status={test.passed ? "pass" : "fail"}>
      <div className="ae-test-head">
        {test.passed ? <CircleCheck aria-hidden="true" /> : <CircleX aria-hidden="true" />}
        <span>{test.name}</span>
        {test.hidden && <LockKeyhole aria-label="Hidden test data withheld" />}
        <small>{test.passed ? "Passed" : "Failed"}</small>
      </div>
      {test.input !== undefined && (
        <div className="ae-test-io"><span>input</span><pre>{test.input || "(empty)"}</pre></div>
      )}
      {test.output !== undefined && (
        <div className="ae-test-io"><span>output</span><pre>{test.output || "(empty)"}</pre></div>
      )}
      {!test.passed && test.expected !== undefined && (
        <div className="ae-test-io"><span>expected</span><pre>{test.expected || "(empty)"}</pre></div>
      )}
    </div>
  );
}

function LogEntry({ entry }) {
  switch (entry.kind) {
    case "command":
      return <div className="ae-line ae-line-cmd"><span aria-hidden="true">$</span>{entry.text}</div>;
    case "stdin":
      return <div className="ae-line ae-line-stdin">{entry.text || "\u00a0"}</div>;
    case "stdout":
      return <pre className="ae-line ae-line-out">{entry.text}</pre>;
    case "stderr":
      return <pre className="ae-line ae-line-err">{entry.text}</pre>;
    case "note":
      return <div className="ae-line ae-line-note">{entry.text}</div>;
    case "test":
      return <TestResult test={entry} />;
    case "verdict":
      return <Verdict verdict={entry.verdict} compact />;
    default:
      return null;
  }
}

function Judgment({ judgment }) {
  if (!judgment) {
    return <p className="ae-empty">Submit the solution to receive an official verdict.</p>;
  }
  return <>
    <Verdict verdict={judgment.verdict} />
    <div className="ae-metrics">
      <span>Simulated evaluation</span>
      <span>{judgment.passed} / {judgment.total} tests passed</span>
      <span>{judgment.duration.toFixed(2)} s</span>
      <span>{judgment.memory} MB</span>
    </div>
    {judgment.stderr && <pre className="ae-line ae-line-err">{judgment.stderr}</pre>}
    <ul className="ae-test-summary">
      {[...judgment.publicTests, ...judgment.hiddenTests].map((test) => (
        <li key={test.name} data-status={test.passed ? "pass" : "fail"}>
          {test.passed ? <CircleCheck aria-hidden="true" /> : <CircleX aria-hidden="true" />}
          <span>{test.name}</span>
          {test.hidden && <LockKeyhole aria-label="Hidden test data withheld" />}
          <small>{test.passed ? "Passed" : "Failed"}</small>
        </li>
      ))}
    </ul>
  </>;
}

const stateLabels = { running: "Running", waiting: "Waiting for input" };

export function ResultsPanel({
  view, onView, mode, onMode, entries, phase, status, typed, onTyped,
  onLine, judgment, onClear, onCollapse,
}) {
  const viewport = useRef(null);
  const input = useRef(null);
  const waiting = status === "waiting";

  useLayoutEffect(() => {
    const panel = viewport.current;
    if (panel) panel.scrollTop = panel.scrollHeight;
  }, [entries, phase, status, typed]);

  useEffect(() => {
    if (view === "terminal" && waiting) input.current?.focus();
  }, [view, waiting]);

  function submitLine(event) {
    event.preventDefault();
    onLine(typed);
  }

  return (
    <section className="arena-pane ae-results">
      <header className="ae-results-bar">
        <div className="ae-views" role="group" aria-label="Result view">
          <button type="button" aria-pressed={view === "terminal"} aria-label="Terminal"
            title="Terminal" onClick={() => onView("terminal")}>
            <Terminal /><span>Terminal</span>
          </button>
          <button type="button" aria-pressed={view === "judgment"} aria-label="Judgment"
            title="Official judgment" onClick={() => onView("judgment")}>
            <Gavel /><span>Judgment</span>
            {judgment && <span className="ae-verdict-dot" data-verdict={judgment.verdict} />}
          </button>
        </div>
        <span className="ae-sim" title="Frontend simulation · no code is executed">Simulated</span>
        {view === "terminal" && status !== "idle" && (
          <span className="ae-run-state" data-state={status} role="status">{stateLabels[status]}</span>
        )}
        {view === "terminal" && <>
          <div className="ae-modes" role="group" aria-label="Run mode">
            <button type="button" aria-pressed={mode === "stdin"} disabled={status !== "idle"}
              title="Run with interactive terminal input" onClick={() => onMode("stdin")}>stdin</button>
            <button type="button" aria-pressed={mode === "public"} disabled={status !== "idle"}
              title="Run the public test cases" onClick={() => onMode("public")}>public</button>
          </div>
          <PanelButton icon={Eraser} label="Clear terminal" disabled={status !== "idle"} onClick={onClear} />
        </>}
        <PanelButton icon={ChevronDown} label="Collapse Results" onClick={onCollapse} />
      </header>
      {view === "terminal" ? (
        <div className="ae-terminal">
          <div ref={viewport} className="ae-term-out" tabIndex={0}
            onClick={() => { if (waiting) input.current?.focus(); }}>
            <div role="log" aria-live="polite" aria-label="Terminal output">
              {entries.length === 0 && !phase && status === "idle" && (
                <p className="ae-term-hint">Simulated terminal. Run the solution to start a session.</p>
              )}
              {entries.map((entry) => <LogEntry key={entry.id} entry={entry} />)}
              {phase && <div className="ae-term-phase"><LoaderCircle aria-hidden="true" />{phase}</div>}
            </div>
            {waiting && (
              <form className="ae-term-input" onSubmit={submitLine}>
                <span className="ae-term-typed">{typed}</span>
                <span className="ae-term-cursor" aria-hidden="true" />
                <input ref={input} className="ae-term-ghost" value={typed}
                  aria-label="Terminal input" autoComplete="off" autoCapitalize="off"
                  autoCorrect="off" spellCheck={false}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                      event.preventDefault();
                      onLine(typed);
                    }
                  }}
                  onChange={(event) => onTyped(event.target.value)} />
              </form>
            )}
          </div>
        </div>
      ) : (
        <div className="ae-judgment" role="region" aria-label="Official judgment">
          <Judgment judgment={judgment} />
        </div>
      )}
    </section>
  );
}
