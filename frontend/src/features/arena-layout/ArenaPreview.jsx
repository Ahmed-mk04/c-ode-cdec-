import { useState } from "react";
import {
  Braces, ChevronDown, Clock3, CodeXml, FileText, FolderOpen, Gem,
  ListChecks, LockKeyhole, Play, ScanLine, Send, Terminal,
} from "lucide-react";
import logo from "../../assets/logos/c-ode-full-logo.svg";
import { cn } from "../../lib/utils";
import ArenaWorkspace from "./ArenaWorkspace";
import { previewCase } from "./previewData";
import "./arena.css";

function Toolbar({ data }) {
  return (
    <header className="arena-bar flex items-center justify-between">
      <div className="flex items-center"><img src={logo} alt="C-ODE" />Case {data.number}</div>
      <span className="arena-time flex items-center gap-2" aria-label={`Timer preview ${data.time}`}>
        <Clock3 />{data.time}
      </span>
      <span className="flex items-center gap-2"><Gem />{data.points} PTS</span>
    </header>
  );
}

function CaseFile({ data }) {
  return (
    <article className="arena-pane">
      <header><FolderOpen />Case File</header>
      <div className="arena-scroll arena-file" tabIndex={0} aria-label="Case file contents">
        <div className="arena-image">
          <img src={data.image} alt="Investigation scene placeholder" />
          <span className="flex items-center gap-2"><ScanLine />Case {data.number}</span>
          <h1>{data.title}</h1>
        </div>
        <h2><FileText />Problem Statement</h2>
        {data.statement.map((text) => <p key={text}>{text}</p>)}
        <h2><Braces />Examples</h2>
        {data.examples.map(({ input, output }, index) => (
          <section className="arena-example" key={input} aria-label={`Example ${index + 1}`}>
            <div>Input<pre>{input}</pre></div>
            <div>Output<pre>{output}</pre></div>
          </section>
        ))}
        <h2><ListChecks />Constraints</h2>
        <ul>{data.constraints.map((text) => <li key={text}>{text}</li>)}</ul>
      </div>
    </article>
  );
}

function Editor({ data }) {
  return (
    <section className="arena-pane">
      <header>
        <CodeXml />Solution Editor
        <button className="arena-language" disabled aria-label={`Language: ${data.language}`}>
          {data.language}<ChevronDown />
        </button>
      </header>
      <div className="arena-scroll arena-code" tabIndex={0} aria-label="Read-only editor preview">
        {data.code.map((line, i) => (
          <div key={i}><span aria-hidden="true">{i + 1}</span>
            <code className={cn(line.trim().startsWith("#") && "arena-comment")}>{line}</code>
          </div>
        ))}
      </div>
      <footer className="arena-status flex items-center gap-2"><LockKeyhole />Read-only preview</footer>
    </section>
  );
}

function Tests({ examples }) {
  const [results, setResults] = useState(false);
  const [selected, setSelected] = useState(0);
  return (
    <section className="arena-pane">
      <header className="arena-tabs">
        <button aria-pressed={!results} onClick={() => setResults(false)}><Terminal />Test Cases</button>
        <button aria-pressed={results} onClick={() => setResults(true)}><ListChecks />Results</button>
      </header>
      <div className="arena-scroll arena-tests" tabIndex={0} aria-label="Test preview">
        {results ? <p>No results yet. Test execution is disabled in this preview.</p> : <>
          <div className="flex gap-2">
            {examples.map(({ input }, i) => (
              <button key={input} aria-pressed={selected === i} onClick={() => setSelected(i)}>
                Case {i + 1}
              </button>
            ))}
          </div>
          <div className="arena-example">
            <div>Input<pre>{examples[selected].input}</pre></div>
            <div>Expected output<pre>{examples[selected].output}</pre></div>
          </div>
        </>}
      </div>
      <footer className="arena-actions flex justify-end gap-2">
        <button disabled><Play />Run Tests</button>
        <button disabled><Send />Submit</button>
      </footer>
    </section>
  );
}

export default function ArenaPreview() {
  return (
    <main className="arena">
      <Toolbar data={previewCase} />
      <ArenaWorkspace
        file={<CaseFile data={previewCase} />}
        editor={<Editor data={previewCase} />}
        tests={<Tests examples={previewCase.examples} />}
      />
    </main>
  );
}
