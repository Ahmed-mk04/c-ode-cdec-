import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Fingerprint,
  LockKeyhole,
  ScanLine,
  Siren,
  TriangleAlert,
  UserRound,
  Volume2,
  VolumeX,
} from 'lucide-react';
import codeLogo from '../../assets/logos/c-ode-full-logo.svg';
import { Barcode, BloodSplash, FingerprintGlyph, SlashMark } from './BattleIntroGraphics';
import { createBattleIntroAudio, unlockBattleIntroAudio } from './battleIntroAudio';
import CinematicEffects from '../cinematic/CinematicEffects';
import './BattleIntro.css';
import './BattleIntroFight.css';

/**
 * C-ODE cinematic pre-match confrontation intro.
 *
 * Timeline (fractions of `duration`, default 10s):
 *   0.00-0.10  Phase 01  Match detection / battle protocol boot
 *   0.10-0.20  Phase 02  Team A dossier enters from the left, scan + stamp
 *   0.20-0.30  Phase 03  Team B dossier enters from the right, scan + stamp
 *   0.30-0.40  Phase 04  Dossiers settle, VS impact, slash, blood, shake
 *   0.40-0.60  Phase 05  Standby for deployment + match / round
 *   0.60-0.90  Phase 06  Countdown 3 - 2 - 1 (heartbeat, glitch)
 *   0.90-1.00  Phase 07  Investigation begins + slash / controlled blackout
 *
 * All visuals are presentation-only; team data is injected through props.
 * CSS animations use the same duration as the JS master clock so the phases
 * stay aligned. `onComplete` fires exactly once after the final blackout.
 * Sound is optional, synthesized (no assets), and stays silent whenever the
 * browser blocks audio autoplay.
 */

const PHASE_ORDER = ['detect', 'subjectA', 'subjectB', 'confront', 'standby', 'countdown', 'start'];
const PHASE_LABELS = {
  detect: 'Match detected. Initializing battle protocol.',
  subjectA: 'First dossier identified.',
  subjectB: 'Second dossier identified.',
  confront: 'Confrontation.',
  standby: 'Stand by for deployment.',
  countdown: 'Countdown.',
  start: 'Investigation begins.',
};

function formatMatchId(matchId) {
  const raw = String(matchId ?? '').trim();
  if (!raw) return '00';
  return /^\d+$/.test(raw) ? raw.padStart(2, '0') : raw.toUpperCase();
}

function normalizeMembers(members) {
  if (!Array.isArray(members)) return [];
  return members
    .map((member, index) => {
      const safe = typeof member === 'string' ? { name: member } : member || {};
      const name = String(safe.name || safe.handle || '').trim();
      if (!name) return null;
      return {
        name,
        role: String(safe.role || safe.clearance || `SUBJECT ${String(index + 1).padStart(2, '0')}`).toUpperCase(),
      };
    })
    .filter(Boolean)
    .slice(0, 4);
}

function normalizeTeam(team, side, matchLabel) {
  const safe = team && typeof team === 'object' ? team : {};
  const letter = side === 'a' ? 'A' : 'B';
  const name = String(safe.name || safe.teamName || 'UNKNOWN').trim().toUpperCase();
  const members = normalizeMembers(safe.members);
  return {
    name,
    id: String(safe.id || safe.identifier || `SUBJ-${letter}`).trim().toUpperCase(),
    logo: typeof safe.logo === 'string' && safe.logo.trim() ? safe.logo.trim() : null,
    members: members.length ? members : [{ name: 'NO PERSONNEL ON FILE', role: `SUBJECT ${letter}` }],
    evidence: String(safe.evidence || safe.evidenceCode || `EV-${letter}${matchLabel}`).toUpperCase(),
    fileNo: String(safe.fileNo || `${matchLabel}-${letter}`).toUpperCase(),
    biometric: String(safe.biometric || 'MATCH 99.7%').toUpperCase(),
  };
}

function phaseForRatio(ratio) {
  if (ratio >= 0.9) return 'start';
  if (ratio >= 0.6) return 'countdown';
  if (ratio >= 0.4) return 'standby';
  if (ratio >= 0.3) return 'confront';
  if (ratio >= 0.2) return 'subjectB';
  if (ratio >= 0.1) return 'subjectA';
  return 'detect';
}

function countdownForRatio(ratio) {
  if (ratio >= 0.6 && ratio < 0.7) return 3;
  if (ratio >= 0.7 && ratio < 0.8) return 2;
  if (ratio >= 0.8 && ratio < 0.9) return 1;
  return null;
}

function getInitials(name) {
  const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

const TAPE_LABELS = [
  'C-ODE // CRIME SCENE // DO NOT CROSS // ',
  'EVIDENCE SEALED // AUTHORIZED ACCESS ONLY // ',
  'C-ODE // CRIME SCENE // DO NOT CROSS // ',
  'FORENSIC DIVISION // KEEP CLEAR // ',
  'C-ODE // CRIME SCENE // DO NOT CROSS // ',
  'EVIDENCE SEALED // AUTHORIZED ACCESS ONLY // ',
];

const VS_SPARKS = [
  { angle: -170, dist: 30, size: 3, delay: 0.02, dur: 0.5 },
  { angle: -150, dist: 36, size: 2, delay: 0.06, dur: 0.44 },
  { angle: -132, dist: 27, size: 4, delay: 0.0, dur: 0.55 },
  { angle: -114, dist: 34, size: 2, delay: 0.08, dur: 0.42 },
  { angle: -96, dist: 24, size: 3, delay: 0.03, dur: 0.5 },
  { angle: -78, dist: 32, size: 2, delay: 0.1, dur: 0.46 },
  { angle: -58, dist: 29, size: 4, delay: 0.04, dur: 0.52 },
  { angle: -36, dist: 36, size: 2, delay: 0.0, dur: 0.48 },
  { angle: -18, dist: 26, size: 3, delay: 0.09, dur: 0.42 },
  { angle: 0, dist: 33, size: 2, delay: 0.05, dur: 0.5 },
  { angle: 16, dist: 25, size: 3, delay: 0.1, dur: 0.45 },
  { angle: 34, dist: 31, size: 2, delay: 0.02, dur: 0.54 },
  { angle: 52, dist: 28, size: 4, delay: 0.07, dur: 0.46 },
  { angle: 72, dist: 35, size: 2, delay: 0.03, dur: 0.5 },
  { angle: 92, dist: 24, size: 3, delay: 0.11, dur: 0.42 },
  { angle: 110, dist: 30, size: 2, delay: 0.05, dur: 0.48 },
  { angle: 130, dist: 27, size: 3, delay: 0.0, dur: 0.53 },
  { angle: 152, dist: 33, size: 2, delay: 0.08, dur: 0.44 },
  { angle: 170, dist: 25, size: 3, delay: 0.04, dur: 0.5 },
];

function TapeRow() {
  const labels = TAPE_LABELS.map((label, index) => (
    <span key={index} className="bi-tape__label">
      {label}
    </span>
  ));
  return (
    <div className="bi-tape__track" aria-hidden="true">
      <div className="bi-tape__group">{labels}</div>
      <div className="bi-tape__group">{labels}</div>
    </div>
  );
}

function MatchDetect({ matchLabel, round, competition }) {
  return (
    <section className="bi-detect" aria-label="Match detection">
      <div className="bi-detect__frame">
        <div className="bi-detect__top">
          <span className="bi-detect__signal">
            <i className="bi-detect__dot" />
            INCOMING TRANSMISSION // ENCRYPTED
          </span>
          <span className="bi-detect__topmeta">
            {competition}{' // INTAKE '}{matchLabel}
          </span>
        </div>

        <p className="bi-detect__eyebrow">
          <Siren size={15} strokeWidth={2} aria-hidden="true" />
          PRIORITY CHANNEL // CASE INTAKE
        </p>
        <h1 className="bi-detect__title" data-text="MATCH DETECTED">
          MATCH DETECTED
        </h1>
        <div className="bi-detect__rule" aria-hidden="true">
          <span />
        </div>
        <p className="bi-detect__protocol">INITIALIZING BATTLE PROTOCOL</p>

        <div className="bi-detect__progress" aria-hidden="true">
          <span className="bi-detect__progressfill" />
        </div>
        <div className="bi-detect__meta">
          <span>DECRYPTING DOSSIERS</span>
          <span>2 SUBJECTS FLAGGED</span>
          <span>{round}</span>
        </div>
      </div>
      <i className="bi-detect__corner bi-detect__corner--tl" aria-hidden="true" />
      <i className="bi-detect__corner bi-detect__corner--tr" aria-hidden="true" />
      <i className="bi-detect__corner bi-detect__corner--bl" aria-hidden="true" />
      <i className="bi-detect__corner bi-detect__corner--br" aria-hidden="true" />
    </section>
  );
}

function Dossier({ side, team, matchLabel, round, competition }) {
  return (
    <article
      className={`bi-dossier bi-dossier--${side}`}
      aria-label={`${team.name} dossier`}
    >
      <div className="bi-dossier__inner">
        <div className="bi-dossier__paper" aria-hidden="true" />
        <div className="bi-dossier__grid" aria-hidden="true" />

        <header className="bi-dossier__head">
          <div className="bi-dossier__brand">
            <div className="bi-dossier__crest">
              {team.logo ? (
                <img
                  className="bi-dossier__logo"
                  src={team.logo}
                  alt={`${team.name} emblem`}
                  draggable="false"
                />
              ) : (
                <span className="bi-dossier__crestfallback" aria-hidden="true">
                  {getInitials(team.name)}
                </span>
              )}
            </div>
            <div className="bi-dossier__brandtext">
              <span className="bi-dossier__kicker">
                SUBJECT FILE // {team.id}
              </span>
              <h2 className="bi-dossier__name" data-text={team.name}>
                {team.name}
              </h2>
            </div>
          </div>
          <div className="bi-dossier__fileno">
            <span>FILE NO.</span>
            <strong>{team.fileNo}</strong>
          </div>
        </header>

        <div className="bi-dossier__rule" aria-hidden="true">
          <span>{competition}{' // CENTRAL BUREAU // CLASSIFIED'}</span>
          <i />
        </div>

        <div className="bi-dossier__body">
          <div className="bi-dossier__fields">
            <div className="bi-dossier__field">
              <span>TEAM ID</span>
              <b>{team.id}</b>
            </div>
            <div className="bi-dossier__field">
              <span>MATCH ID</span>
              <b>{matchLabel}</b>
            </div>
            <div className="bi-dossier__field">
              <span>ROUND</span>
              <b>{round}</b>
            </div>
          </div>

          <section className="bi-dossier__members" aria-label="Team members">
            <span className="bi-dossier__label">
              <UserRound size={11} strokeWidth={2.2} aria-hidden="true" />
              PERSONS OF INTEREST
            </span>
            <ul className="bi-dossier__memberlist">
              {team.members.map((member, index) => (
                <li className="bi-dossier__member" key={`${member.name}-${index}`}>
                  <span className="bi-dossier__memberno">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="bi-dossier__membertext">
                    <b>{member.name}</b>
                    <small>{member.role}</small>
                  </span>
                  <span className="bi-dossier__memberstatus">ID CONFIRMED</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="bi-dossier__bio">
            <div className="bi-dossier__fp">
              <FingerprintGlyph className="bi-dossier__fpglyph" />
              <span className="bi-dossier__fpscan" aria-hidden="true" />
              <i className="bi-dossier__fpcorners" aria-hidden="true" />
            </div>
            <div className="bi-dossier__biometa">
              <span className="bi-dossier__label">
                <Fingerprint size={11} strokeWidth={2.2} aria-hidden="true" />
                BIOMETRIC SCAN
              </span>
              <b>{team.biometric}</b>
              <small>FINGERPRINT // RIDGE ANALYSIS</small>
              <span className="bi-dossier__biochip">
                <ScanLine size={11} strokeWidth={2.2} aria-hidden="true" />
                VERIFIED
              </span>
            </div>
          </div>
        </div>

        <footer className="bi-dossier__foot">
          <div className="bi-dossier__labels">
            <span className="bi-dossier__label">
              <LockKeyhole size={10} strokeWidth={2.2} aria-hidden="true" />
              EVIDENCE {team.evidence}
            </span>
            <small>CHAIN OF CUSTODY // SEALED</small>
          </div>
          <div className="bi-dossier__barcode">
            <Barcode value={`${team.id}-${matchLabel}-${team.name}`} className="bi-dossier__bars" />
            <span>{team.id}·{matchLabel}·{team.evidence}</span>
          </div>
        </footer>

        <div className="bi-dossier__stamp" aria-hidden="true">
          <span>CLASSIFIED</span>
          <small>LEVEL 04 // EYES ONLY</small>
        </div>
        <BloodSplash
          variant={side === 'a' ? 'stain-a' : 'stain-b'}
          className="bi-dossier__stain"
        />
        <span className="bi-dossier__notch" aria-hidden="true" />
        <i className="bi-dossier__scanflash" aria-hidden="true" />
      </div>
    </article>
  );
}

function VsStage() {
  return (
    <div className="bi-vs">
      <BloodSplash variant="vs" className="bi-vs__splash" />
      <div className="bi-vs__slash bi-vs__slash--main" aria-hidden="true" />
      <div className="bi-vs__slash bi-vs__slash--ghost" aria-hidden="true" />
      <div className="bi-vs__streak" aria-hidden="true" />
      <div className="bi-vs__hex" aria-hidden="true" />
      <div className="bi-vs__wrap" aria-hidden="true">
        <span className="bi-vs__letter bi-vs__letter--v" data-text="V">
          V
        </span>
        <span className="bi-vs__letter bi-vs__letter--s" data-text="S">
          S
        </span>
      </div>
      <div className="bi-vs__sparks" aria-hidden="true">
        {VS_SPARKS.map((spark, index) => (
          <i
            key={index}
            style={{
              '--bi-angle': `${spark.angle}deg`,
              '--bi-dist': `${spark.dist}cqw`,
              '--bi-size': `${spark.size}px`,
              '--bi-delay': `${spark.delay}s`,
              '--bi-sparkdur': `${spark.dur}s`,
            }}
          />
        ))}
      </div>
      <span className="bi-sr">Versus</span>
    </div>
  );
}

function Standby({ matchLabel, round }) {
  return (
    <div className="bi-standby" aria-label="Stand by for deployment">
      <div className="bi-standby__eyebrow">
        <i className="bi-standby__pulse" aria-hidden="true" />
        SYSTEM HOLD // MATCH {matchLabel}
      </div>
      <div className="bi-standby__title">STAND BY FOR DEPLOYMENT</div>
      <div className="bi-standby__meta">
        <span>{round}</span>
        <i aria-hidden="true" />
        <span>MATCH {matchLabel}</span>
      </div>
    </div>
  );
}

function Countdown() {
  return (
    <div className="bi-countdown" aria-hidden="true">
      <div className="bi-countdown__aura" />
      {[3, 2, 1].map((value) => (
        <div
          key={value}
          className={`bi-countdown__beat bi-countdown__beat--${value}`}
        >
          <span className="bi-countdown__ghost bi-countdown__ghost--a" data-text={value}>
            {value}
          </span>
          <span className="bi-countdown__ghost bi-countdown__ghost--b" data-text={value}>
            {value}
          </span>
          <span className="bi-countdown__num" data-text={value}>
            {value}
          </span>
          <SlashMark className="bi-countdown__slash" />
          <span className="bi-countdown__caption">
            FINAL BREATH // DEPLOYMENT {value}
          </span>
        </div>
      ))}
    </div>
  );
}

function InvestigationBegins({ matchLabel, round, teamA, teamB }) {
  return (
    <div className="bi-begins" aria-hidden="true">
      <div className="bi-begins__slash" />
      <div className="bi-begins__inner">
        <span className="bi-begins__kicker">
          <TriangleAlert size={13} strokeWidth={2.4} aria-hidden="true" />
          DEPLOYMENT AUTHORIZED // {matchLabel}
        </span>
        <h3 className="bi-begins__title" data-text="INVESTIGATION BEGINS">
          INVESTIGATION BEGINS
        </h3>
        <span className="bi-begins__sub">
          {teamA.name}{' VS '}{teamB.name}{' // '}{round}
        </span>
      </div>
    </div>
  );
}

export default function BattleIntro({
  teamA,
  teamB,
  matchId = '04',
  round = 'QUARTER FINAL',
  competition = 'C-ODE',
  duration = 10000,
  sharedStart,
  soundEnabled = true,
  defaultMuted = false,
  onComplete,
  className = '',
  style,
}) {
  const durationMs = Math.max(4000, Number.isFinite(Number(duration)) ? Number(duration) : 10000);
  const matchLabel = formatMatchId(matchId);
  const roundLabel = String(round || 'QUARTER FINAL').trim().toUpperCase();
  const competitionLabel = String(competition || 'C-ODE').trim().toUpperCase();

  const a = useMemo(() => normalizeTeam(teamA, 'a', matchLabel), [teamA, matchLabel]);
  const b = useMemo(() => normalizeTeam(teamB, 'b', matchLabel), [teamB, matchLabel]);

  const [phase, setPhase] = useState('detect');
  const [countdown, setCountdown] = useState(null);
  const [completed, setCompleted] = useState(false);
  const [muted, setMuted] = useState(Boolean(defaultMuted));

  const onCompleteRef = useRef(onComplete);
  const mutedRef = useRef(muted);
  const soundRef = useRef(null);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Master clock: drives phase data attributes + countdown state + completion.
  useEffect(() => {
    const startedAt = performance.now();
    let raf = 0;
    let finished = false;
    let currentPhase = 'detect';
    let currentCountdown = null;

    const tick = () => {
      const elapsed = sharedStart == null ? performance.now() - startedAt : Date.now() - sharedStart;
      const ratio = Math.max(0, Math.min(1, elapsed / durationMs));
      const nextPhase = phaseForRatio(ratio);
      const nextCountdown = countdownForRatio(ratio);

      if (nextPhase !== currentPhase) {
        currentPhase = nextPhase;
        setPhase(nextPhase);
      }
      if (nextCountdown !== currentCountdown) {
        currentCountdown = nextCountdown;
        setCountdown(nextCountdown);
      }

      if (ratio >= 1) {
        if (!finished) {
          finished = true;
          setCompleted(true);
          onCompleteRef.current?.();
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [durationMs, sharedStart]);

  // Optional procedural sound design.
  useEffect(() => {
    if (!soundEnabled) return undefined;
    const session = createBattleIntroAudio(durationMs, { muted: mutedRef.current });
    soundRef.current = session;
    return () => {
      session.dispose();
      if (soundRef.current === session) soundRef.current = null;
    };
  }, [soundEnabled, durationMs]);

  useEffect(() => {
    mutedRef.current = muted;
    soundRef.current?.setMuted(muted);
  }, [muted]);

  const toggleMute = () => {
    if (!soundEnabled) return;
    if (muted) unlockBattleIntroAudio();
    setMuted((value) => !value);
  };

  const statusText =
    phase === 'countdown' && countdown
      ? `Countdown ${countdown}.`
      : phase === 'subjectA'
        ? `${PHASE_LABELS.subjectA} ${a.name}.`
        : phase === 'subjectB'
          ? `${PHASE_LABELS.subjectB} ${b.name}.`
          : phase === 'standby'
            ? `${PHASE_LABELS.standby} Match ${matchLabel}, ${roundLabel}.`
            : phase === 'start'
              ? `${PHASE_LABELS.start} ${a.name} versus ${b.name}.`
              : PHASE_LABELS[phase];

  return (
    <div
      className={`bi-root bi-fight ${className}`.trim()}
      style={{ ...style, '--bi-dur': `${durationMs}ms`, '--fx-duration': `${durationMs}ms` }}
      data-phase={phase}
      data-phase-index={PHASE_ORDER.indexOf(phase)}
      data-countdown={countdown ?? undefined}
      data-completed={completed ? 'true' : undefined}
      role="region"
      aria-label={`${a.name} versus ${b.name}: pre-match confrontation`}
    >
      <div className="bi-shake">
        <div className="bi-bg" aria-hidden="true">
          <div className="bi-bg__scene" />
          <div className="bi-bg__grid bi-bg__grid--major" />
          <div className="bi-bg__grid bi-bg__grid--minor" />
          <div className="bi-bg__siren bi-bg__siren--red" />
          <div className="bi-bg__siren bi-bg__siren--blue" />
          <div className="bi-bg__smoke bi-bg__smoke--a" />
          <div className="bi-bg__smoke bi-bg__smoke--b" />
          <div className="bi-bg__smoke bi-bg__smoke--c" />
          <div className="bi-bg__particles">
            {Array.from({ length: 18 }, (_, index) => (
              <i key={index} className={`bi-bg__particle bi-bg__particle--${index + 1}`} />
            ))}
          </div>
          <BloodSplash variant="edge" className="bi-bg__blood bi-bg__blood--tl" />
          <BloodSplash variant="edge" className="bi-bg__blood bi-bg__blood--br" />
          <div className="bi-tape bi-tape--top">
            <TapeRow />
          </div>
          <div className="bi-tape bi-tape--bottom">
            <TapeRow />
          </div>
          <div className="bi-bg__fog" />
        </div>

        <CinematicEffects mode="intro" />
        <div className="bi-hud" aria-hidden="true">
          <div className="bi-hud__left">
            <img className="bi-hud__logo" src={codeLogo} alt="" draggable="false" />
            <span className="bi-hud__divider" />
            <span className="bi-hud__tag">FORENSIC DIVISION</span>
          </div>
          <div className="bi-hud__center">
            <span>CASE INTAKE</span>
            <i />
            <span>MATCH {matchLabel}</span>
            <i />
            <span>{roundLabel}</span>
          </div>
          <div className="bi-hud__right">
            <span className="bi-hud__rec">
              <i />
              SECURE FEED
            </span>
            <span className="bi-hud__code">C-ODE-{matchLabel}-{competitionLabel}</span>
          </div>
          <i className="bi-hud__bracket bi-hud__bracket--tl" />
          <i className="bi-hud__bracket bi-hud__bracket--tr" />
          <i className="bi-hud__bracket bi-hud__bracket--bl" />
          <i className="bi-hud__bracket bi-hud__bracket--br" />
        </div>

        <MatchDetect matchLabel={matchLabel} round={roundLabel} competition={competitionLabel} />

        <div className="bi-dossiers">
          <Dossier
            side="a"
            team={a}
            matchLabel={matchLabel}
            round={roundLabel}
            competition={competitionLabel}
          />
          <Dossier
            side="b"
            team={b}
            matchLabel={matchLabel}
            round={roundLabel}
            competition={competitionLabel}
          />
        </div>

        <VsStage />
        <Standby matchLabel={matchLabel} round={roundLabel} />
        <Countdown />
        <InvestigationBegins
          matchLabel={matchLabel}
          round={roundLabel}
          teamA={a}
          teamB={b}
        />
      </div>

      <div className="bi-scanlines" aria-hidden="true" />
      <div className="bi-grain" aria-hidden="true" />
      <div className="bi-vignette" aria-hidden="true" />
      <div className="bi-flash" aria-hidden="true" />
      <div className="bi-blackout" aria-hidden="true" />

      {soundEnabled && (
        <button
          type="button"
          className="bi-mute"
          onClick={toggleMute}
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          aria-pressed={muted}
          title={muted ? 'Unmute sound' : 'Mute sound'}
        >
          {muted ? (
            <VolumeX size={15} strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <Volume2 size={15} strokeWidth={2.2} aria-hidden="true" />
          )}
        </button>
      )}

      <span className="bi-sr" role="status" aria-live="polite">
        {statusText}
      </span>
    </div>
  );
}
