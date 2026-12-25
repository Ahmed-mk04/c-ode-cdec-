import { useEffect, useRef, useState } from "react";
import {
  Circle, CircleCheck, Clock3, FolderOpen, LockKeyhole, TriangleAlert, X,
} from "lucide-react";
import { challengeStatus } from "./previewData";
import { earnedPointsAt, formatClock, pointsAt } from "./scoring";
import { wording } from "../../live/mode.js";

const statusLabels = {
  unsolved: "Unsolved",
  attempted: "Attempted",
  solved: "Solved",
  locked: "Locked",
};

const statusIcons = {
  unsolved: Circle,
  attempted: TriangleAlert,
  solved: CircleCheck,
  locked: LockKeyhole,
};

function CaseCard({ challenge, state, status, now, current, onSelect, onEdit }) {
  const Icon = statusIcons[status];
  const currentValue = pointsAt(challenge, now);
  const earned = status === "solved" ? earnedPointsAt(challenge, state, now) : null;
  const pointsText = status === "locked"
    ? "Locked"
    : status === "solved" ? `Earned ${earned}` : `${currentValue} PTS`;
  const valueLabel = status === "locked"
    ? "locked"
    : status === "solved" ? `earned ${earned} points` : `${currentValue} points`;
  const card = (
    <button
      type="button"
      className="ae-dir-card"
      data-status={status}
      data-current={current ? "true" : undefined}
      aria-current={current ? "true" : undefined}
      aria-label={`Case ${challenge.number}: ${challenge.title}, ${challenge.difficulty}, ${statusLabels[status].toLowerCase()}, ${valueLabel}`}
      title={`Case ${challenge.number} · ${challenge.title}${status === "locked" ? " · Locked" : ""}`}
      disabled={status === "locked" && !onEdit}
      onClick={() => onEdit ? onEdit(challenge.id) : onSelect(challenge)}
    >
      <span className="ae-dir-card-case">Case</span>
      <span className="ae-dir-card-status"><Icon aria-hidden="true" /></span>
      <span className="ae-dir-card-num">{challenge.number}</span>
      <span className="ae-dir-card-level" data-difficulty={challenge.difficulty}>{challenge.difficulty}</span>
      <span className="ae-dir-card-points">{pointsText}</span>
    </button>
  );
  return onEdit ? <div className="ae-admin-card">{card}<button type="button" className="ae-admin-action" onClick={() => onEdit(challenge.id)} aria-label={`Edit ${challenge.title}`}>Edit · {challenge.title}</button></div> : card;
}

export default function CaseDirectory({
  open, onClose, triggerRef, waves, states, selectedId, onSelect, now, admin, standalone = false,
}) {
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const [rendered, setRendered] = useState(standalone || open);
  const [closing, setClosing] = useState(false);
  const [phase, setPhase] = useState('phase-one');
  const [selectedGroups, setSelectedGroups] = useState({});
  const inPhase = (wave, name) => name === 'sudden-death' ? wave.id === 'sudden-death'
    : wave.id !== 'sudden-death' && (name === 'phase-one'
      ? !wave.id.startsWith('stage-') && wave.id !== 'unassigned-stage'
      : wave.id.startsWith('stage-') || wave.id === 'unassigned-stage');
  const phaseWaves = waves.filter((wave) => inPhase(wave, phase));
  const phaseCount = phaseWaves.reduce((sum, wave) => sum + wave.cases.length, 0);
  const countPhase = (name) => waves.filter((wave) => inPhase(wave, name))
    .reduce((sum, wave) => sum + wave.cases.length, 0);
  const selectedGroup = phaseWaves.find((wave) => wave.id === selectedGroups[phase]) || phaseWaves[0];

  useEffect(() => {
    let timeout;
    if (standalone || open) {
      setRendered(true);
      setClosing(false);
    } else if (rendered) {
      setClosing(true);
      timeout = setTimeout(() => {
        setRendered(false);
        setClosing(false);
      }, 150);
    }
    return () => clearTimeout(timeout);
  }, [open, rendered, standalone]);

  useEffect(() => {
    if (!open || standalone) return undefined;
    const onPointerDown = (event) => {
      if (panelRef.current?.contains(event.target)) return;
      if (triggerRef.current?.contains(event.target)) return;
      onClose("outside");
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose("escape");
      }
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, triggerRef, standalone]);

  useEffect(() => {
    if (open && rendered) closeRef.current?.focus({ preventScroll: true });
  }, [open, rendered]);

  if (!rendered) return null;

  const totalCases = waves.reduce((sum, wave) => sum + wave.cases.length, 0);
  const unlockedCases = waves.filter((wave) => now >= wave.unlockAt).flatMap((wave) => wave.cases);
  const solvedCases = unlockedCases.filter((challenge) => states[challenge.id]?.status === "solved").length;
  const progress = unlockedCases.length ? Math.round((solvedCases / unlockedCases.length) * 100) : 0;
  const nextWave = waves
    .filter((wave) => wave.unlockAt > now && !wave.manual)
    .sort((a, b) => a.unlockAt - b.unlockAt)[0] ?? null;

  return (
    <div
      id="case-directory"
      ref={panelRef}
      className={`ae-directory${standalone ? " ae-directory--standalone" : ""}${closing ? " is-closing" : ""}`}
      role={standalone ? "region" : "dialog"}
      aria-modal={standalone ? undefined : "false"}
      aria-label="Case Directory"
      aria-hidden={!open || undefined}
      inert={!open}
    >
      <header className="ae-dir-head">
        <div className="ae-dir-title"><FolderOpen aria-hidden="true" /><h2>Case Directory</h2></div>
        {!standalone && <button ref={closeRef} type="button" className="ae-dir-close" aria-label="Close Case Directory"
          title="Close" onClick={() => onClose("close")}><X aria-hidden="true" /></button>}
      </header>
      {admin && <div className="ae-admin-toolbar"><button type="button" onClick={() => admin.onNew(phase, selectedGroup?.id)}>New Challenge</button><button type="button" onClick={admin.onImport}>Import JSON</button>{admin.draftCount > 0 && <button type="button" onClick={admin.onPublishImportedBatch}>Publish Imported Batch ({admin.draftCount})</button>}{admin.onRebuildTestRegistry && <button type="button" onClick={admin.onRebuildTestRegistry}>Rebuild 90 Test Challenges</button>}{phase === 'phase-one' && <button type="button" onClick={admin.onNewWave}>New Wave</button>}</div>}
      {admin && <nav className="ae-phase-tabs" aria-label="Competition phases">
        <button type="button" aria-pressed={phase === 'phase-one'} onClick={() => setPhase('phase-one')}>Phase One — Global Ranking <small>{countPhase('phase-one')} challenges</small></button>
        <button type="button" aria-pressed={phase === 'knockout'} onClick={() => setPhase('knockout')}>Phase Two — Knockout Tournament <small>{countPhase('knockout')} challenges</small></button>
        <button type="button" aria-pressed={phase === 'sudden-death'} onClick={() => setPhase('sudden-death')}>Sudden Death <small>{countPhase('sudden-death')} challenges</small></button>
      </nav>}
      {admin && <nav className="ae-phase-tabs ae-group-tabs" aria-label={phase === 'phase-one' ? 'Waves' : 'Tournament stages'}>
        {phaseWaves.map((wave) => <button key={wave.id} type="button" aria-pressed={selectedGroup?.id === wave.id}
          onClick={() => setSelectedGroups((current) => ({ ...current, [phase]: wave.id }))}>
          {wave.label} <small>{wave.cases.length} challenges</small>
        </button>)}
      </nav>}

      <div className="ae-dir-overview">
        <div className="ae-dir-stats">
            <div className="ae-dir-stat"><span>Total cases</span><b>{admin ? phaseCount : totalCases}</b></div>
          <div className="ae-dir-stat"><span>Unlocked</span><b>{unlockedCases.length}</b></div>
          {!standalone && <div className="ae-dir-stat"><span>Solved</span><b>{solvedCases}</b></div>}
        </div>
        {!standalone && <div className="ae-dir-progress" role="progressbar" aria-label="Solved cases out of unlocked cases"
          aria-valuemin={0} aria-valuemax={Math.max(1, unlockedCases.length)} aria-valuenow={solvedCases}
          aria-valuetext={`${solvedCases} of ${unlockedCases.length} unlocked cases solved`}>
          <span style={{ width: `${progress}%` }} />
        </div>}
      </div>

      <div className="ae-dir-body">
        {(admin ? phaseWaves.filter((wave) => wave.id === selectedGroup?.id) : waves).map((wave) => {
          const waveUnlocked = now >= wave.unlockAt;
          return (
            <section key={wave.id} className="ae-dir-wave" data-locked={!waveUnlocked}
              aria-label={`${wave.label} ${waveUnlocked ? "unlocked" : "classified"}`}>
              <header className="ae-dir-wave-head">
                {waveUnlocked ? <FolderOpen aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}
                <span>{admin || waveUnlocked ? wave.label : "Classified"}</span>
                <small>{waveUnlocked ? `${wave.label} · ${wave.cases.length} cases open` : `${wave.label} · ${wave.cases.length} cases locked`}</small>
                {admin && wave.editable && <><button type="button" className="ae-admin-action" onClick={() => admin.onEditWave(wave.id)}>Edit Wave</button>{!waveUnlocked && <button type="button" className="ae-admin-action" disabled={!wave.canUnlock} title={wave.canUnlock ? undefined : "Waves can only unlock during Phase One."} onClick={() => admin.onUnlockWave(wave.id)}>Unlock Wave</button>}</>}
              </header>
              <div className="ae-dir-grid">
                {wave.cases.map((challenge) => {
                  const state = states[challenge.id];
                  const status = challengeStatus(challenge, state, now);
                  return (
                    <CaseCard key={challenge.id} challenge={challenge} state={state} status={status}
                      now={now} current={challenge.id === selectedId} onSelect={onSelect} onEdit={admin?.onEdit} />
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {(!admin || phase === 'phase-one') && <footer className="ae-dir-foot">
        <div className="ae-dir-next">
          <div className="ae-dir-next-title">
            <Clock3 aria-hidden="true" /><span>Next wave</span>
            {nextWave && <em>{nextWave.label}</em>}
          </div>
            {nextWave ? (
            <>
              <div className="ae-dir-next-count" aria-label="Time until next wave unlocks">
                {formatClock(nextWave.unlockAt - now)}
              </div>
              <div className="ae-dir-next-meta">
                <b>{nextWave.cases.length}</b><span>challenges scheduled</span>
              </div>
            </>
            ) : waves.length === 0 ? (
            <div className="ae-dir-next-meta"><span>No waves yet</span></div>
            ) : waves.some((wave) => wave.manual && wave.unlockAt > now) ? (
              <div className="ae-dir-next-meta ae-dir-next-all"><span>{wording("Awaiting mock administrator unlock", "Awaiting administrator unlock")}</span></div>
            ) : (
            <div className="ae-dir-next-meta ae-dir-next-all"><span>All waves unlocked</span></div>
          )}
        </div>
      </footer>}
    </div>
  );
}
