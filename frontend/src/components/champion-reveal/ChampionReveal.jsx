import { useEffect, useRef, useState } from 'react';
import codeLogo from '../../assets/logos/c-ode-full-logo.svg';
import clubLogo from '../../assets/logos/cdec-logo-white.svg.svg';
import { BloodSplash } from '../battle-intro/BattleIntroGraphics';
import { CHAMPION_AUDIO_ASSETS, DEFAULT_CHANNELS, DEFAULT_MUSIC_CONFIG, DEFAULT_VOLUMES, createChampionAudio } from './championAudio';
import ChampionshipCard from './ChampionshipCard';
import ChampionshipPodium from './ChampionshipPodium';
import '../battle-intro/BattleIntro.css';
import './ChampionReveal.css';
import './ChampionCeremony.css';

function PlacementSparks() {
  return <div className="cr-sparks" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ '--angle': `${i * 15}deg`, '--distance': `${100 + (i * 37) % 180}px` }} />)}</div>;
}

/** Controlled ceremony. The caller alone selects stages and may replay via replayToken. */
export default function ChampionReveal({
  first, second, third, stage = 'standby', replayToken = 0,
  soundEnabled = true, audioAssets = CHAMPION_AUDIO_ASSETS,
  volumes = DEFAULT_VOLUMES, channels = DEFAULT_CHANNELS, musicConfig = DEFAULT_MUSIC_CONFIG,
  onAudioController, onAudioStatus, onStageReady, onStageStart, onComplete,
}) {
  const [revealedKey, setRevealedKey] = useState('');
  const stageKey = `${stage}-${replayToken}`;
  const revealed = revealedKey === stageKey;
  const callbacks = useRef({ onStageReady, onStageStart, onComplete, onAudioController, onAudioStatus });
  const audio = useRef(null);
  const previousStage = useRef(null);
  const announcerEnabled = useRef(channels.announcer);
  const pendingAnnouncements = useRef(new Set());
  useEffect(() => { callbacks.current = { onStageReady, onStageStart, onComplete, onAudioController, onAudioStatus }; }, [onStageReady, onStageStart, onComplete, onAudioController, onAudioStatus]);
  useEffect(() => {
    if (soundEnabled) {
      audio.current = createChampionAudio(audioAssets, volumes, (message) => callbacks.current.onAudioStatus?.(message));
      audio.current.preload();
      callbacks.current.onAudioController?.(audio.current);
    }
    return () => { callbacks.current.onAudioController?.(null); audio.current?.dispose(); audio.current = null; };
  }, [soundEnabled, audioAssets]);
  useEffect(() => {
    announcerEnabled.current = channels.announcer;
    if (!channels.announcer) {
      pendingAnnouncements.current.forEach(window.clearTimeout);
      pendingAnnouncements.current.clear();
    }
    audio.current?.setSettings(volumes, channels);
  }, [volumes, channels]);
  useEffect(() => { audio.current?.setMusicConfig(musicConfig); }, [musicConfig]);
  useEffect(() => {
    let cancelled = false;
    const timers = [];
    const later = (fn, delay) => timers.push(window.setTimeout(() => { if (!cancelled) fn(); }, delay));
    const laterAnnouncement = (names, delay) => {
      if (!announcerEnabled.current) return;
      const id = window.setTimeout(() => {
        pendingAnnouncements.current.delete(id);
        if (!cancelled && announcerEnabled.current) audio.current?.announce(names, () => {});
      }, delay);
      timers.push(id);
      pendingAnnouncements.current.add(id);
    };
    callbacks.current.onStageStart?.(stage);
    const replay = previousStage.current === stage;
    previousStage.current = stage;
    audio.current?.setStage(stage, replay);
    if (stage === 'opening') audio.current?.effect('verdict');
    if (stage === 'champion') {
      audio.current?.effect('heartbeat');
      audio.current?.effect('riser');
    }
    const begin = () => {
      if (cancelled) return;
      setRevealedKey(stageKey);
      const duration = stage === 'champion' ? 3700 : stage === 'third' || stage === 'second' ? 1250 : stage === 'closing' ? 1700 : 700;
      if (stage === 'third') { later(() => { audio.current?.effect('bronzeImpact'); audio.current?.celebrate(); }, 350); laterAnnouncement(['thirdCelebration'], 800); }
      if (stage === 'second') { later(() => { audio.current?.effect('silverImpact'); audio.current?.celebrate(); }, 350); laterAnnouncement(['secondCelebration'], 800); }
      if (stage === 'champion') {
        later(() => audio.current?.effect('championBoom'), 350);
        later(() => audio.current?.effect('championThud'), 1150);
        later(() => audio.current?.effect('championCrash'), 2500);
        later(() => audio.current?.celebrate(), 2500);
        laterAnnouncement(['championImpact', 'championCelebration'], 4000);
      }
      later(() => {
        callbacks.current.onStageReady?.(stage);
        if (stage === 'closing') callbacks.current.onComplete?.();
      }, duration);
    };
    const voice = stage === 'champion' ? ['championIntro', 'champion'] : stage === 'third' || stage === 'second' ? [stage] : stage === 'opening' ? ['intro'] : [];
    const hasVoice = voice.some((name) => Boolean(audioAssets.announcer?.[name]));
    if (voice.length && audio.current && hasVoice) audio.current.announce(voice, (reason) => {
      if (reason === 'skipped') later(begin, stage === 'champion' ? 1500 : stage === 'third' || stage === 'second' ? 700 : 0);
      else begin();
    });
    else later(begin, stage === 'champion' ? 1500 : stage === 'third' || stage === 'second' ? 700 : 0);
    return () => {
      cancelled = true;
      timers.forEach((id) => { window.clearTimeout(id); pendingAnnouncements.current.delete(id); });
    };
  }, [stage, replayToken, stageKey, audioAssets, soundEnabled]);
  return (
    <div className="bi-root cr-root cr-live" data-stage={stage} data-revealed={revealed} role="region" aria-label="C-ODE championship results">
      <div className="cr-camera" key={stageKey}>
        <div className="bi-bg" aria-hidden="true">
          <div className="bi-bg__scene" /><div className="bi-bg__grid bi-bg__grid--major" />
          <div className="bi-bg__smoke bi-bg__smoke--a" /><div className="bi-bg__smoke bi-bg__smoke--b" />
          <div className="bi-bg__siren bi-bg__siren--red" /><div className="bi-bg__siren bi-bg__siren--blue" />
          <div className="bi-bg__particles">{Array.from({ length: 18 }, (_, i) => <i key={i} className={`bi-bg__particle bi-bg__particle--${i + 1}`} />)}</div>
          <BloodSplash variant="edge" className="bi-bg__blood bi-bg__blood--tl" />
          <div className="bi-tape bi-tape--top"><div className="bi-tape__track"><span className="bi-tape__label">C-ODE // CRIME SCENE // DO NOT CROSS // FINAL EVIDENCE // FORENSIC DIVISION // </span></div></div>
          <div className="bi-bg__fog" />
        </div>
        <div className="cr-header"><img src={codeLogo} alt="" /><span>FINAL CASE // OFFICIAL RESULTS</span></div>
        {stage === 'standby' && <div className="cr-live__standby"><img src={codeLogo} alt="C-ODE" /><span>CHAMPIONSHIP CEREMONY // STANDBY</span></div>}
        {stage === 'opening' && <div className="cr-verdict"><span>C-ODE // FINAL INVESTIGATION</span><strong>FINAL VERDICT</strong><small>THE EVIDENCE IS COMPLETE</small></div>}
        {(stage === 'third' || stage === 'second' || stage === 'champion') && !revealed && <div className="cr-live__anticipation"><span>FINAL PLACEMENT // AWAITING VERDICT</span><strong>{stage === 'champion' ? 'THE MOMENT AWAITS' : 'THE VERDICT AWAITS'}</strong></div>}
        {stage === 'third' && revealed && <section className="cr-solo cr-solo--bronze" aria-label="Third place">
          <div className="cr-solo__light" /><div className="cr-solo__title"><span>FINAL PLACEMENT // 03</span><strong>THIRD PLACE</strong></div>
          <div className="cr-solo__card"><ChampionshipCard team={third} placement="bronze" /></div>
          <PlacementSparks />
        </section>}
        {stage === 'second' && revealed && <section className="cr-solo cr-solo--silver" aria-label="Second place">
          <div className="cr-solo__light" /><div className="cr-solo__title"><span>FINAL PLACEMENT // 02</span><strong>SECOND PLACE</strong></div>
          <div className="cr-solo__card"><ChampionshipCard team={second} placement="silver" /></div>
          <PlacementSparks />
        </section>}
        {stage === 'champion' && revealed && <section className="cr-solo cr-solo--gold" aria-label="Champion reveal">
          <div className="cr-solo__light" /><div className="cr-solo__title"><span>FINAL PLACEMENT // 01</span><strong>C-ODE CHAMPION</strong></div>
          <div className="cr-solo__card"><ChampionshipCard team={first} placement="gold" /></div>
          <div className="cr-shockwave" />
          <div className="cr-live__ground" aria-hidden="true"><svg viewBox="0 0 1000 260" preserveAspectRatio="none"><path d="M500 25 480 80 405 108 365 150 260 175 M480 80 548 110 610 160 720 185 M548 110 570 65 650 48 M405 108 350 75 260 65 M365 150 400 210 360 245 M610 160 590 220 660 250" /></svg></div>
          <PlacementSparks />
        </section>}
        {stage === 'podium' && revealed && <ChampionshipPodium first={first} second={second} third={third} />}
        {stage === 'closing' && revealed && <div className="cr-closing"><span>C-ODE // FINAL VERDICT</span><strong>THE FINAL CASE<br />IS CLOSED</strong><div className="cr-closing__logos"><img src={codeLogo} alt="C-ODE" /><i /><img src={clubLogo} alt="CDEC" /></div></div>}
      </div>
      <div className="bi-scanlines" aria-hidden="true" /><div className="bi-grain" aria-hidden="true" /><div className="bi-vignette" aria-hidden="true" />
      <span className="bi-sr" role="status">{revealed && stage === 'third' ? `Third place: ${third?.name}.` : revealed && stage === 'second' ? `Second place: ${second?.name}.` : revealed && stage === 'champion' ? `C-ODE champion: ${first?.name}.` : revealed && stage === 'closing' ? 'The final case is closed.' : ''}</span>
    </div>
  );
}
