import { useState } from "react";
import { ChevronDown, Circle, CircleCheck, CircleX, Gavel, ListChecks, LoaderCircle, TriangleAlert } from "lucide-react";
import { PanelButton } from "./EditorWorkspace";
import { verdictLabels } from "./simulation";

function Judgment({ judgment }) {
  if (!judgment) return <p className="ae-empty">Submit to see a simulated verdict.</p>;
  const Icon = judgment.verdict === "accepted" ? CircleCheck : TriangleAlert;
  return <>
    <div className="ae-verdict" role="status" data-verdict={judgment.verdict}><Icon aria-hidden="true" />{verdictLabels[judgment.verdict]}</div>
    <div className="ae-metrics"><span>Simulated evaluation — no code executed</span><span>{judgment.duration.toFixed(2)} s</span><span>{judgment.memory} MB</span></div>
    {judgment.stderr && <pre className="ae-line ae-line-err">{judgment.stderr}</pre>}
  </>;
}

export function ResultsPanel({ view, onView, publicTests, publicResults, runError, phase, status, judgment, onCollapse }) {
  const [selected, setSelected] = useState(0);
  const index = Math.min(selected, Math.max(0, publicTests.length - 1));
  const test = publicTests[index];
  const result = publicResults?.[index];
  const running = status !== "idle";
  const resultState = (item) => running ? "running" : !item ? "untested" : item.passed ? "passed" : "failed";
  const selectedState = resultState(result);
  const inputs = test?.input === "No arguments" ? [] : String(test?.input ?? "").split(/,\s*(?=[A-Za-z_]\w*\s*=)/).map((part) => {
    const position = part.indexOf("=");
    return position < 0 ? { name: "Input", value: part } : { name: part.slice(0, position).trim(), value: part.slice(position + 1).trim() };
  });
  return <section className="arena-pane ae-results">
    <header className="ae-results-bar">
      <div className="ae-views" role="group" aria-label="Result view">
        <button type="button" aria-pressed={view === "terminal"} onClick={() => onView("terminal")}><ListChecks /><span>Test Results</span></button>
        <button type="button" aria-pressed={view === "judgment"} onClick={() => onView("judgment")}><Gavel /><span>Judgment</span></button>
      </div>
      <span className="ae-sim">Simulated · no code executed</span>
      <PanelButton icon={ChevronDown} label="Collapse Results" onClick={onCollapse} />
    </header>
    {view === "terminal" ? <div className="ae-judgment" role="region" aria-label="Public test results">
      {phase && status !== "idle" && <div role="status"><LoaderCircle aria-hidden="true" /> {phase}</div>}
      {runError && <pre className="ae-line ae-line-err" role="alert">{runError}</pre>}
      <div className="ae-test-tabs" role="tablist" aria-label="Public test cases">
        {publicTests.map((_, i) => {
          const state = resultState(publicResults?.[i]);
          const Icon = state === "passed" ? CircleCheck : state === "failed" ? CircleX : state === "running" ? LoaderCircle : Circle;
          return <button type="button" role="tab" data-state={state} aria-selected={i === index} aria-label={`Case ${i + 1}: ${state}`} key={i} onClick={() => setSelected(i)}>
            <Icon aria-hidden="true" /> Case {i + 1}
          </button>;
        })}
      </div>
      {test ? <div className="ae-result-content">
        <p className="ae-result-verdict" data-state={selectedState} role="status">{selectedState === "untested" ? "Not run" : selectedState === "running" ? "Running · simulated" : `${result.passed ? "Passed" : "Failed"} · simulated`}</p>
        <section className="ae-result-section"><h3>Input</h3>
          {inputs.length ? inputs.map((input, i) => <div className="ae-result-value" key={i}><span>{input.name}</span><pre>{input.value}</pre></div>) : <div className="ae-result-value"><pre>No arguments</pre></div>}
        </section>
        <section className="ae-result-section"><h3>Your Output</h3><div className="ae-result-value"><pre>{!running && result?.output ? result.output : "—"}</pre></div></section>
        <section className="ae-result-section"><h3>Expected Output</h3><div className="ae-result-value"><pre>{test.output || "—"}</pre></div></section>
      </div> : <p className="ae-empty">No public tests configured.</p>}
    </div> : <div className="ae-judgment" role="region" aria-label="Submission judgment"><Judgment judgment={judgment} /></div>}
  </section>;
}
