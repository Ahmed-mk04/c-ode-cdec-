import {
  Braces, CircleCheck, FileText, Fingerprint, FolderOpen, Gem, ListChecks,
  LockKeyhole, PanelLeftClose, ScanLine, ShieldCheck, Timer, TrendingDown,
} from "lucide-react";
import { PanelButton } from "./EditorWorkspace";
import { earnedPointsAt, formatClock, rewardAt } from "./scoring";
import { wording } from "../../live/mode.js";

function Samples({ title, items }) {
  const visible = items?.filter(({ input, output, explanation }) => input || output || explanation);
  if (!visible?.length) return null;
  return <>
    <h2><Braces />{title}</h2>
    {visible.map(({ input, output, explanation }, i) => (
      <section key={i} aria-label={`${title} ${i + 1}`}>
        {(input || output) && <div className="arena-example">
          {input && <div>Input<pre>{input}</pre></div>}
          {output && <div>Output<pre>{output}</pre></div>}
        </div>}
        {explanation && <p><b>Explanation:</b> {explanation}</p>}
      </section>
    ))}
  </>
}

function RewardSummary({ data, caseState, now }) {
  const reward = rewardAt(data, now);
  const solved = caseState.status === "solved";

  if (solved) {
    const earned = earnedPointsAt(data, caseState, now);
    return (
      <div className="ae-reward" data-state="solved" role="group"
        aria-label={`Earned points: ${earned}. Reward locked.`}>
        <div className="ae-reward-top">
          <div className="ae-reward-current">
            <span className="ae-reward-label"><CircleCheck aria-hidden="true" />Earned points</span>
            <b className="ae-reward-value">{earned} PTS</b>
          </div>
          <span className="ae-reward-badge is-solved"><LockKeyhole aria-hidden="true" />Reward locked</span>
        </div>
        <div className="ae-reward-meta">
          <span>Initial <b>{data.initialPoints}</b></span>
          <span>Minimum <b>{data.minimumPoints}</b></span>
        </div>
      </div>
    );
  }

  if (reward.minimumReached) {
    return (
      <div className="ae-reward" data-state="minimum" role="group"
        aria-label={`Current reward: ${reward.points} points. Minimum reward reached.`}>
        <div className="ae-reward-top">
          <div className="ae-reward-current">
            <span className="ae-reward-label"><Gem aria-hidden="true" />Current reward</span>
            <b className="ae-reward-value">{reward.points} PTS</b>
          </div>
          <span className="ae-reward-badge is-minimum"><ShieldCheck aria-hidden="true" />Minimum reward reached</span>
        </div>
        <div className="ae-reward-meta">
          <span>Initial <b>{data.initialPoints}</b></span>
          <span>Minimum <b>{data.minimumPoints}</b></span>
        </div>
      </div>
    );
  }

  if (!reward.started) {
    return <div className="ae-reward" data-state="waiting">
      <div className="ae-reward-top"><div className="ae-reward-current">
        <span className="ae-reward-label"><Gem aria-hidden="true" />Current reward</span>
        <b className="ae-reward-value">{reward.points} PTS</b>
      </div></div>
      <div className="ae-reward-meta"><span>Full points until the first accepted submission{wording(" · simulated", "")}</span></div>
    </div>;
  }

  return (
    <div className="ae-reward" data-state="decaying" role="group"
      aria-label={`Current reward: ${reward.points} points. Next deduction in ${formatClock(reward.msUntilNextDeduction)}.`}>
      <div className="ae-reward-top">
        <div className="ae-reward-current">
          <span className="ae-reward-label"><Gem aria-hidden="true" />Current reward</span>
          <b className="ae-reward-value">{reward.points} PTS</b>
        </div>
        <div className="ae-reward-next">
          <span className="ae-reward-drop">
            <TrendingDown aria-hidden="true" />Next deduction <b>−{reward.nextDeduction} PTS</b>
          </span>
          <span className="ae-reward-timer">
            <Timer aria-hidden="true" />
            <span role="timer" aria-label="Time until next deduction">{formatClock(reward.msUntilNextDeduction)}</span>
          </span>
        </div>
      </div>
      <div className="ae-reward-progress" role="progressbar" aria-label="Time until next point deduction"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(reward.remainingFraction * 100)}>
        <span style={{ width: `${reward.remainingFraction * 100}%` }} />
      </div>
      <div className="ae-reward-meta">
        <span>Initial <b>{data.initialPoints}</b></span>
        <span>Minimum <b>{data.minimumPoints}</b></span>
      </div>
    </div>
  );
}

export default function ProblemFile({ data, caseState, now, onCollapse }) {
  return (
    <article className="arena-pane">
      <header><FolderOpen />Case File
        <PanelButton icon={PanelLeftClose} label="Collapse Case File" onClick={onCollapse} />
      </header>
      <div className="arena-scroll arena-file" tabIndex={0} aria-label="Problem details">
        <div className="ae-case">
          <div className="ae-case-meta">
            <Fingerprint aria-hidden="true" /><span className="ae-case-number">Case {data.number}</span>
            <span className="ae-case-level" data-difficulty={data.difficulty}>{data.difficulty}</span>
          </div>
          <h1>{data.title}</h1>
          <RewardSummary data={data} caseState={caseState} now={now} />
        </div>
        {data.story && <p className="ae-story">{data.story}</p>}
        <h2><FileText />Problem Statement</h2>
        <p className="ae-problem-text">{data.statement}</p>
        {(data.evidence?.length > 0 || data.images?.length > 0) && <>
          <h2><ScanLine />Evidence</h2>
          {data.evidence?.map((text) => <p key={text}>{text}</p>)}
          {data.images?.map(({ src, alt }) => <img key={src} src={src} alt={alt} loading="lazy" />)}
        </>}
        {data.inputSpec && <><h2>Input</h2><p>{data.inputSpec}</p></>}
        {data.outputSpec && <><h2>Output</h2><p>{data.outputSpec}</p></>}
        <Samples title="Examples" items={data.examples} />
        {data.constraints?.length > 0 && <>
          <h2><ListChecks />Constraints</h2>
          <ul>{data.constraints.map((text) => <li className="ae-problem-text" key={text}>{text}</li>)}</ul>
        </>}
      </div>
    </article>
  );
}
