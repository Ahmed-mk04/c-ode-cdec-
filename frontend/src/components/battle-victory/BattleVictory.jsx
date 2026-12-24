import { useEffect, useRef, useState } from 'react';
import { Fingerprint, LockKeyhole, UserRound, Volume2, VolumeX } from 'lucide-react';
import { Barcode, BloodSplash, FingerprintGlyph } from '../battle-intro/BattleIntroGraphics';
import CinematicEffects from '../cinematic/CinematicEffects';
import '../battle-intro/BattleIntro.css';
import './BattleVictory.css';

function Dossier({ team, score, matchId, round }) {
  const name = String(team?.name || 'UNKNOWN').toUpperCase();
  const id = team?.id || 'UNKNOWN';
  const members = Array.isArray(team?.members) ? team.members : [];
  return (
    <div className="bv-card bi-dossier__inner">
      <div className="bi-dossier__paper" />
      <div className="bi-dossier__grid" />
      <header className="bi-dossier__head">
        <div className="bi-dossier__brand">
          <div className="bi-dossier__crest">
            {team?.logo ? <img className="bi-dossier__logo" src={team.logo} alt="" /> :
              <span className="bi-dossier__crestfallback">{name.slice(0, 2)}</span>}
          </div>
          <div className="bi-dossier__brandtext">
            <span className="bi-dossier__kicker">SUBJECT FILE // {id}</span>
            <h2 className="bi-dossier__name">{name}</h2>
          </div>
        </div>
        <div className="bi-dossier__fileno"><span>FINAL SCORE</span><strong>{score ?? '—'}</strong></div>
      </header>
      <div className="bi-dossier__rule"><span>C-ODE // CENTRAL BUREAU // CLASSIFIED</span><i /></div>
      <div className="bi-dossier__body">
        <div className="bi-dossier__fields">
          <div className="bi-dossier__field"><span>TEAM ID</span><b>{id}</b></div>
          <div className="bi-dossier__field"><span>MATCH ID</span><b>{matchId}</b></div>
          <div className="bi-dossier__field"><span>ROUND</span><b>{round}</b></div>
        </div>
        <section className="bi-dossier__members">
          <span className="bi-dossier__label"><UserRound size={11} /> PERSONS OF INTEREST</span>
          <ul className="bi-dossier__memberlist">
            {members.map((member, index) => (
              <li className="bi-dossier__member" key={`${typeof member === 'string' ? member : member.name}-${index}`}>
                <span className="bi-dossier__memberno">{String(index + 1).padStart(2, '0')}</span>
                <span className="bi-dossier__membertext"><b>{typeof member === 'string' ? member : member.name}</b><small>IDENTITY VERIFIED</small></span>
              </li>
            ))}
          </ul>
        </section>
        <div className="bi-dossier__bio">
          <div className="bi-dossier__fp"><FingerprintGlyph className="bi-dossier__fpglyph" /></div>
          <div className="bi-dossier__biometa"><span className="bi-dossier__label"><Fingerprint size={11} /> BIOMETRIC SCAN</span><b>IDENTITY VERIFIED</b><small>FINGERPRINT // RIDGE ANALYSIS</small></div>
        </div>
      </div>
      <footer className="bi-dossier__foot">
        <div className="bi-dossier__labels"><span className="bi-dossier__label"><LockKeyhole size={10} /> EVIDENCE SEALED</span><small>CHAIN OF CUSTODY // SEALED</small></div>
        <div className="bi-dossier__barcode"><Barcode value={`${id}-${matchId}`} className="bi-dossier__bars" /><span>{id} · {matchId}</span></div>
      </footer>
      <div className="bi-dossier__stamp"><span>CLASSIFIED</span><small>LEVEL 04 // EYES ONLY</small></div>
      <BloodSplash variant="stain-a" className="bi-dossier__stain" />
    </div>
  );
}

let victoryContext;

export function unlockVictoryAudio() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  try {
    if (!victoryContext || victoryContext.state === 'closed') victoryContext = new AudioContext();
    if (victoryContext.state === 'suspended') victoryContext.resume().catch(() => {});
  } catch { /* Sound is optional. */ }
}

function playVictoryAudio(duration, direction) {
  const silent = { setMuted() {}, dispose() {} };
  if (typeof window === 'undefined') return silent;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return silent;
  let ctx;
  try {
    if (!victoryContext || victoryContext.state === 'closed') victoryContext = new AudioContext();
    ctx = victoryContext;
  } catch { return silent; }
  const master = ctx.createGain();
  master.gain.value = 0.38;
  master.connect(ctx.destination);
  const nodes = [];
  const createdAt = performance.now();
  let disposed = false;
  let scheduled = false;
  const total = duration / 1000;
  const startSources = () => {
    if (disposed || scheduled || ctx.state !== 'running' || performance.now() - createdAt > 400) return;
    scheduled = true;
    const start = ctx.currentTime + 0.02;
    const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.7), ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
    const punch = (at, strength, frequency = 100) => {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const time = start + total * at;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, time);
    oscillator.frequency.exponentialRampToValueAtTime(32, time + .24);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(strength, time + .008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + .3);
    oscillator.connect(gain).connect(master);
    oscillator.start(time);
    oscillator.stop(time + .32);
    nodes.push(oscillator);
    };
    const rip = (at, strength, index) => {
      const when = start + total * at;
      const source = ctx.createBufferSource();
      source.buffer = noise;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2100 + index * 350, when);
      filter.frequency.exponentialRampToValueAtTime(640, when + .2);
      filter.Q.value = .65;
      const envelope = ctx.createGain();
      envelope.gain.setValueAtTime(.0001, when);
      // Irregular micro-bursts form a coarse rip, not a single synthetic beep.
      [0, .025, .061, .104, .155].forEach((offset, i) => {
        envelope.gain.linearRampToValueAtTime(strength * [1, .45, .72, .32, .18][i], when + offset + .004);
        envelope.gain.linearRampToValueAtTime(.0001, when + offset + .019);
      });
      let tail = envelope;
      if (ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner();
        pan.pan.value = direction === 'b' ? .55 : -.55;
        pan.pan.linearRampToValueAtTime(direction === 'b' ? -.55 : .55, when + .18);
        envelope.connect(pan);
        tail = pan;
      }
      source.connect(filter).connect(envelope);
      tail.connect(master);
      source.start(when);
      source.stop(when + .22);
      nodes.push(source);
      punch(at, strength * .85, index === 2 ? 145 : 115);
    };
    rip(.31, .30, 0);
    rip(.34, .32, 1);
    rip(.37, .44, 2);
    punch(.245, .16, 82);
    punch(.46, .36, 100);
    punch(.62, .32, 110);
    punch(.69, .28, 125);
  };
  startSources();
  if (ctx.state === 'suspended') ctx.resume().then(startSources).catch(() => {});
  return {
    setMuted(value) { master.gain.setTargetAtTime(value ? 0 : 0.38, ctx.currentTime, 0.025); },
    dispose() {
      if (disposed) return;
      disposed = true;
      nodes.forEach((node) => { try { node.stop(); } catch { /* already stopped */ } });
      master.disconnect();
    },
  };
}

/** Winner is selected explicitly by "a", "b", or a matching team id. */
export default function BattleVictory({ teamA, teamB, winner, scoreA, scoreB, matchId = '04', round = 'QUARTER FINAL', duration = 10000, sharedStart, eliminated = true, defeatLabel, defeatDetail, soundEnabled = true, onComplete }) {
  const ms = Math.max(4000, Number.isFinite(Number(duration)) ? Number(duration) : 9000);
  const winnerIsB = winner === 'b' || (teamB?.id != null && winner === teamB.id);
  const [muted, setMuted] = useState(false);
  const [phase, setPhase] = useState('conclusion');
  const callback = useRef(onComplete);
  const audioStop = useRef(null);
  const rootRef = useRef(null);
  useEffect(() => { callback.current = onComplete; }, [onComplete]);
  useEffect(() => {
    const start = performance.now();
    let frame;
    let previous = 'conclusion';
    const tick = (now) => {
      const p = (sharedStart == null ? now - start : Date.now() - sharedStart) / ms;
      const next = p < 1 / 9 ? 'conclusion' : p < 2 / 9 ? 'reveal' : p < 3 / 9 ? 'confirmed' : p < 4 / 9 ? 'slash' : p < 5 / 9 ? 'eliminated' : p < 8 / 9 ? 'winner' : 'transition';
      if (next !== previous) { previous = next; setPhase(next); }
      if (p >= 1) { callback.current?.(); return; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ms, sharedStart]);
  useEffect(() => {
    if (soundEnabled) audioStop.current = playVictoryAudio(ms, winnerIsB ? 'b' : 'a');
    return () => { audioStop.current?.dispose(); audioStop.current = null; };
  }, [ms, soundEnabled, winnerIsB]);
  useEffect(() => {
    const root = rootRef.current;
    const card = root?.querySelector('.bv-position--winner');
    if (!card) return undefined;
    const update = () => {
      if (card.offsetWidth && card.offsetHeight) root.style.setProperty('--bv-card-ratio', card.offsetWidth / card.offsetHeight);
    };
    update();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(card);
    return () => observer?.disconnect();
  }, [winnerIsB]);
  const toggleMute = () => {
    audioStop.current?.setMuted(!muted);
    setMuted((value) => !value);
  };
  const teams = [{ team: teamA, score: scoreA, side: 'a' }, { team: teamB, score: scoreB, side: 'b' }];
  const winningTeam = winnerIsB ? teamB : teamA;
  const winningScore = winnerIsB ? scoreB : scoreA;
  return (
    <div ref={rootRef} className={`bi-root bv-root ${winnerIsB ? 'bv-root--b' : 'bv-root--a'}`} style={{ '--bv-duration': `${ms}ms`, '--fx-duration': `${ms}ms` }} data-phase={phase} role="region" aria-label={`Match result: ${winningTeam?.name || 'winner'} wins`}>
      <div className="bv-world">
        <div className="bi-bg" aria-hidden="true">
          <div className="bi-bg__scene" /><div className="bi-bg__grid bi-bg__grid--major" />
          <div className="bi-bg__siren bi-bg__siren--red" /><div className="bi-bg__siren bi-bg__siren--blue" />
          <div className="bi-bg__smoke bi-bg__smoke--a" /><div className="bi-bg__smoke bi-bg__smoke--b" />
          <div className="bi-bg__particles">{Array.from({ length: 18 }, (_, index) => <i key={index} className={`bi-bg__particle bi-bg__particle--${index + 1}`} />)}</div>
          <BloodSplash variant="edge" className="bi-bg__blood bi-bg__blood--tl" />
          <div className="bi-tape bi-tape--top"><div className="bi-tape__track"><span className="bi-tape__label">C-ODE // CRIME SCENE // DO NOT CROSS // EVIDENCE SEALED // C-ODE // CRIME SCENE // DO NOT CROSS //</span></div></div>
          <div className="bi-bg__fog" />
        </div>
        <CinematicEffects mode="victory" direction={winnerIsB ? 'b' : 'a'} />
        <div className="bv-hud">C-ODE <span>FORENSIC DIVISION // MATCH {matchId}{' // '}{round}</span></div>
        <div className="bv-concluded"><span>CASE INTAKE // FINAL TRANSMISSION</span><h1>MATCH CONCLUDED</h1><p>SECURING FINAL EVIDENCE</p></div>
        <div className="bv-confirmed">RESULT CONFIRMED</div>
        {teams.map(({ team, score, side }) => {
          const wins = (side === 'b') === winnerIsB;
          const card = <Dossier team={team} score={score} matchId={matchId} round={round} />;
          return (
            <div key={side} className={`bv-position bv-position--${side} ${wins ? 'bv-position--winner' : 'bv-position--loser'}`}>
              <div className="bv-whole">{card}</div>
              {!wins && <>
                {['top', 'right', 'bottom', 'left'].map((piece) => (
                  <div key={piece} className={`bv-fragment bv-fragment--${piece}`} aria-hidden="true">{card}</div>
                ))}
                <div className="bv-impact" aria-hidden="true">
                  <svg className="bv-cut" viewBox="0 0 1000 1000" preserveAspectRatio="none">
                    {[winnerIsB ? 'M1000 280 L850 320 L720 390 L580 430 L500 500 L390 440 L280 420 L160 330 L0 280' : 'M0 280 L160 330 L280 420 L390 440 L500 500 L580 430 L720 390 L850 320 L1000 280', winnerIsB ? 'M1000 720 L860 660 L720 610 L590 550 L500 500 L400 555 L280 590 L150 670 L0 720' : 'M0 720 L150 670 L280 590 L400 555 L500 500 L590 550 L720 610 L860 660 L1000 720', winnerIsB ? 'M1000 280 L850 320 L720 390 L580 430 L500 500 L590 550 L720 610 L860 660 L1000 720' : 'M0 280 L160 330 L280 420 L390 440 L500 500 L400 555 L280 590 L150 670 L0 720'].map((path, index) => (
                      <g key={index} className={`bv-strike bv-strike--${index + 1}`}>
                        <path className="bv-cut__fiber" d={path} pathLength="1" />
                      </g>
                    ))}
                  </svg>
                  <div className="bv-splatter bv-splatter--one" />
                  <div className="bv-splatter bv-splatter--two" />
                  {Array.from({ length: 18 }, (_, i) => (
                    <i key={i} className={`bv-debris bv-debris--burst-${i % 3} ${i % 3 === 0 ? 'bv-debris--paper' : 'bv-debris--ink'}`} style={{ '--i': i, '--x': `${(i * 37) % 95}%`, '--dx': `${(winnerIsB ? -1 : 1) * (35 + (i * 29) % 150)}px`, '--dy': `${-100 + (i * 53) % 230}px`, '--r': `${i * 67}deg` }} />
                  ))}
                </div>
                <div className="bv-eliminated"><small>OFFICIAL VERDICT // CASE {matchId}</small><strong>{defeatLabel ?? (eliminated ? 'ELIMINATED' : 'MATCH LOST')}</strong><small>{defeatDetail ?? (eliminated ? 'SUBJECT REMOVED FROM INVESTIGATION' : 'MATCH RESULT CONFIRMED')}</small></div>
              </>}
            </div>
          );
        })}
        <div className="bv-final" aria-hidden={phase !== 'winner' && phase !== 'transition'}>
          <div className="bv-final__light" aria-hidden="true" />
          <div className="bv-final__rays" aria-hidden="true" />
          <div className="bv-final__heading"><span>C-ODE // INVESTIGATION COMPLETE</span><strong>WINNER</strong><small>FINAL VERDICT · MATCH {matchId} · {round}</small></div>
          <div className="bv-final__card">
            <Dossier team={winningTeam} score={winningScore} matchId={matchId} round={round} />
            <div className="bv-final__stamp">CASE CLOSED<small>VERIFIED // CENTRAL BUREAU</small></div>
          </div>
          <div className="bv-final__caption"><span>CASE FILE // {matchId}</span><b>VICTORY CONFIRMED</b><span>{round}</span></div>
        </div>
        <div className="bv-flash" aria-hidden="true" />
      </div>
      <div className="bi-scanlines" aria-hidden="true" /><div className="bi-grain" aria-hidden="true" /><div className="bi-vignette" aria-hidden="true" />
      <div className="bv-blackout" aria-hidden="true" />
      {soundEnabled && <button type="button" className="bi-mute" onClick={toggleMute} aria-label={muted ? 'Unmute sound' : 'Mute sound'} aria-pressed={muted}>{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}</button>}
      <span className="bi-sr" role="status">{phase === 'winner' ? `${winningTeam?.name} wins.` : phase.replaceAll('-', ' ')}</span>
    </div>
  );
}
