import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import codeLogo from '../../assets/logos/c-ode-full-logo.svg';
import { Barcode, BloodSplash, FingerprintGlyph } from '../battle-intro/BattleIntroGraphics';
import { createPhaseLeaderAudio, unlockPhaseLeaderAudio } from './phaseLeaderAudio';
import '../battle-intro/BattleIntro.css';
import './PhaseLeaderReveal.css';

/** Standalone phase milestone; no navigation or result calculation. */
export default function PhaseLeaderReveal({
  teamName = 'UNKNOWN TEAM', teamLogo, members = [], rank = 1, points = 0,
  solved = 0, totalChallenges = 0, phaseName = 'PHASE ONE',
  seed = 'HIGH SEED', soundEnabled = true, defaultMuted = false,
  duration = 10000, onComplete,
}) {
  const ms = Math.max(4000, Number.isFinite(Number(duration)) ? Number(duration) : 10000);
  const [muted, setMuted] = useState(Boolean(defaultMuted));
  const [phase, setPhase] = useState('time');
  const callback = useRef(onComplete);
  const audio = useRef(null);
  const initialMute = useRef(Boolean(defaultMuted));
  useEffect(() => { callback.current = onComplete; }, [onComplete]);
  useEffect(() => {
    let frame;
    let previous = 'time';
    const start = performance.now();
    const tick = (now) => {
      const p = (now - start) / ms;
      const next = p < .13 ? 'time' : p < .28 ? 'phase' : p < .4 ? 'dossier' : p < .75 ? 'leader' : p < .94 ? 'closing' : 'blackout';
      if (next !== previous) { previous = next; setPhase(next); }
      if (p >= 1) { callback.current?.(); return; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ms]);
  useEffect(() => {
    if (soundEnabled) audio.current = createPhaseLeaderAudio(ms, initialMute.current);
    return () => { audio.current?.dispose(); audio.current = null; };
  }, [ms, soundEnabled]);
  const toggleMute = () => {
    if (muted) unlockPhaseLeaderAudio();
    audio.current?.setMuted(!muted);
    setMuted(!muted);
  };
  const memberList = Array.isArray(members) ? members : [];
  const rankLabel = String(rank).padStart(2, '0');
  const pointLabel = typeof points === 'number' ? points.toLocaleString('en-US') : points;
  return (
    <div className="bi-root plr-root" style={{ '--plr-duration': `${ms}ms` }} data-phase={phase} role="region" aria-label={`${phaseName} ranking leader: ${teamName}`}>
      <div className="plr-world">
        <div className="bi-bg" aria-hidden="true">
          <div className="bi-bg__scene" /><div className="bi-bg__grid bi-bg__grid--major" />
          <div className="bi-bg__siren bi-bg__siren--red" /><div className="bi-bg__siren bi-bg__siren--blue" />
          <div className="bi-bg__smoke bi-bg__smoke--a" /><div className="bi-bg__smoke bi-bg__smoke--b" />
          <div className="bi-bg__particles">{Array.from({ length: 18 }, (_, i) => <i key={i} className={`bi-bg__particle bi-bg__particle--${i + 1}`} />)}</div>
          <BloodSplash variant="edge" className="bi-bg__blood bi-bg__blood--tl" />
          <div className="bi-tape bi-tape--top"><div className="bi-tape__track"><span className="bi-tape__label">C-ODE // CRIME SCENE // DO NOT CROSS // EVIDENCE SEALED // FORENSIC DIVISION // </span></div></div>
          <div className="bi-bg__fog" />
        </div>
        <div className="plr-hud"><img src={codeLogo} alt="" /><span>GLOBAL RANKING // SECURE FEED</span></div>
        <div className="plr-title plr-title--time"><span>OFFICIAL PHASE TIMER</span><strong>TIME&apos;S UP</strong><small>ALL SUBMISSIONS LOCKED</small></div>
        <div className="plr-title plr-title--complete"><span>FINAL EVIDENCE RECEIVED</span><strong>{phaseName} COMPLETE</strong><small>LEADER IDENTIFICATION IN PROGRESS</small></div>
        <div className="plr-reveal">
          <div className="plr-backlight" />
          <div className="plr-gold-burst" aria-hidden="true">
            {Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--plr-angle': `${i * 20}deg`, '--plr-distance': `${55 + (i * 29) % 130}px` }} />)}
          </div>
          <div className="plr-rank"><span>FINAL STANDINGS // {phaseName}</span><strong>RANK #{rankLabel}</strong><b>RANKING LEADER</b></div>
          <article className="plr-card" aria-label={`${teamName} leader dossier`}>
            <div className="plr-card__paper" />
            <div className="plr-card__top"><span>C-ODE // CENTRAL BUREAU</span><span>FILE #{rankLabel}{' // CLASSIFIED'}</span></div>
            <div className="plr-card__identity">
              <div className="plr-crest">{teamLogo ? <img src={teamLogo} alt="" /> : <span>{String(teamName).split(/\s+/).map((s) => s[0]).slice(0, 2).join('').toUpperCase()}</span>}</div>
              <div><span className="plr-label">PHASE LEADER // TEAM DOSSIER</span><h2>{teamName}</h2></div>
            </div>
            <div className="plr-rule"><span>PERSONS OF INTEREST</span><i /></div>
            <div className="plr-members">{memberList.slice(0, 2).map((member, i) => <div key={`${typeof member === 'string' ? member : member.name}-${i}`}><span>{String(i + 1).padStart(2, '0')}</span><b>{typeof member === 'string' ? member : member.name}</b></div>)}</div>
            <div className="plr-stats">
              <div><span>FINAL RANK</span><b>#{rankLabel}</b></div>
              <div><span>TOTAL POINTS</span><b>{pointLabel}</b></div>
              <div><span>CHALLENGES SOLVED</span><b>{solved}/{totalChallenges}</b></div>
            </div>
            <div className="plr-card__foot"><div className="plr-fingerprint"><FingerprintGlyph /><i /></div><div><span className="plr-label">BIOMETRIC VERIFICATION</span><b>IDENTITY CONFIRMED</b><small>EVIDENCE // SEALED</small></div><Barcode value={`${teamName}-${rankLabel}`} className="plr-barcode" /></div>
            <div className="plr-classified">CLASSIFIED</div>
          </article>
          <div className="plr-seed">{seed} CONFIRMED <small>ADVANCEMENT STATUS // VERIFIED</small></div>
        </div>
        <div className="plr-title plr-title--closing"><span>NEXT PHASE // AWAITS</span><strong>THE BATTLE IS<br />NOT OVER</strong><small>THE INVESTIGATION CONTINUES</small></div>
      </div>
      <div className="bi-scanlines" aria-hidden="true" /><div className="bi-grain" aria-hidden="true" /><div className="bi-vignette" aria-hidden="true" />
      <div className="plr-blackout" aria-hidden="true" />
      {soundEnabled && <button type="button" className="bi-mute" onClick={toggleMute} aria-label={muted ? 'Unmute sound' : 'Mute sound'} aria-pressed={muted}>{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}</button>}
      <span className="bi-sr" role="status">{phase === 'leader' ? `${teamName}, rank ${rankLabel}, ${pointLabel} points. ${seed} confirmed.` : phase === 'closing' ? 'The battle is not over.' : phase === 'time' ? "Time's up." : phase === 'phase' ? `${phaseName} complete.` : ''}</span>
    </div>
  );
}
