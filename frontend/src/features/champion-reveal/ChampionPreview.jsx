import { useCallback, useEffect, useRef, useState } from 'react';
import ChampionReveal from '../../components/champion-reveal/ChampionReveal';
import { CHAMPION_AUDIO_ASSETS, DEFAULT_CHANNELS, DEFAULT_MUSIC_CONFIG, DEFAULT_VOLUMES } from '../../components/champion-reveal/championAudio';
import '../battle-intro/BattleIntroPreview.css';
import './ChampionPreview.css';

const first = { name: 'Cipher Works', logo: '/images/phase-leader/cipher-works.svg', members: ['Maya Chen', 'Arjun Patel'], score: 2900 };
const second = { name: 'Shadow', logo: '/images/battle-intro/shadow-crest.svg', members: ['Agent 01', 'Agent 02'], score: 2450 };
const third = { name: 'Phantom', logo: '/images/battle-intro/phantom-crest.svg', members: ['Agent 03', 'Agent 04'], score: 2100 };
const stages = [
  ['opening', 'Start ceremony'],
  ['third', 'Reveal third'],
  ['second', 'Reveal second'],
  ['champion', 'Reveal champion'],
  ['podium', 'Show podium'],
  ['closing', 'Close ceremony'],
];
const preferenceKey = 'code-champion-audio-v1';

function readPreferences() {
  try {
    const data = JSON.parse(localStorage.getItem(preferenceKey) || '{}');
    const volumes = Object.fromEntries(Object.entries(DEFAULT_VOLUMES).map(([key, fallback]) => {
      const value = Number(data.volumes?.[key]);
      return [key, Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback];
    }));
    const channels = Object.fromEntries(Object.entries(DEFAULT_CHANNELS).map(([key, fallback]) => [key, typeof data.channels?.[key] === 'boolean' ? data.channels[key] : fallback]));
    const config = Object.fromEntries(Object.entries(DEFAULT_MUSIC_CONFIG).map(([key, fallback]) => {
      const saved = data.config?.[key];
      const offset = Number(saved?.startOffset);
      const climax = saved?.climax == null ? null : Number(saved.climax);
      return [key, { ...fallback, startOffset: Number.isFinite(offset) && offset >= 0 ? offset : 0, climax: Number.isFinite(climax) && climax >= 0 ? climax : null }];
    }));
    // Refresh old saved champion cues once so the new track's default alignment applies.
    if (data.cueRevision !== 2) config.champion = { ...config.champion, startOffset: DEFAULT_MUSIC_CONFIG.champion.startOffset, climax: DEFAULT_MUSIC_CONFIG.champion.climax };
    return { volumes, channels, config, cueRevision: 2 };
  } catch { return { volumes: DEFAULT_VOLUMES, channels: DEFAULT_CHANNELS, config: DEFAULT_MUSIC_CONFIG, cueRevision: 2 }; }
}

export default function ChampionPreview() {
  const [stage, setStage] = useState('standby');
  const [run, setRun] = useState(0);
  const [busy, setBusy] = useState(true);
  const [preferences, setPreferences] = useState(readPreferences);
  const [audioStatus, setAudioStatus] = useState('Audio locked. Select Enable Audio or start a stage in this browser.');
  const [audioWarning, setAudioWarning] = useState('');
  const [enabled, setEnabled] = useState(false);
  const controller = useRef(null);
  const busyRef = useRef(true);
  const register = useCallback((value) => { controller.current = value; }, []);
  const handleAudioStatus = useCallback((message) => {
    setAudioStatus(message);
    if (/released|blocked|timed out|suspended|unavailable/i.test(message)) setEnabled(false);
    if (/fail|could not|unavailable|not available|blocked|timed out|beyond|too early|unsupported/i.test(message)) setAudioWarning(message);
  }, []);
  const ready = useCallback(() => { busyRef.current = false; setBusy(false); }, []);
  useEffect(() => {
    try { localStorage.setItem(preferenceKey, JSON.stringify(preferences)); } catch { /* Private browsing can deny storage. */ }
  }, [preferences]);
  const enableAudio = async () => {
    if (!controller.current) { setAudioStatus('Audio controller is not ready yet.'); return false; }
    const ok = await controller.current.unlock();
    setEnabled(ok);
    return ok;
  };
  const trigger = async (next) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    if (preferences.channels.announcer || preferences.channels.music || preferences.channels.effects) await enableAudio();
    setStage(next);
    setRun((value) => value + 1);
  };
  return (
    <main className="bip-shell cr-preview">
      <div className="bip-stage">
        <ChampionReveal first={first} second={second} third={third} stage={stage} replayToken={run} volumes={preferences.volumes} channels={preferences.channels} musicConfig={preferences.config} audioAssets={CHAMPION_AUDIO_ASSETS} onAudioController={register} onAudioStatus={handleAudioStatus} onStageReady={ready} />
      </div>
      <footer className="bip-dock cr-controls" aria-label="Ceremony preview controls">
        <div className="cr-controls__status" role="status">PREVIEW // {stage.toUpperCase()}{' // '}{busy ? 'ENTRANCE IN PROGRESS' : 'HOLDING — READY'}</div>
        <div className="cr-controls__buttons">
          {stages.map(([id, label]) => <button key={id} type="button" className="bip-dock__replay" disabled={busy} aria-pressed={stage === id} onClick={() => trigger(id)}>{label}</button>)}
          <button type="button" className="bip-dock__replay" disabled={busy} onClick={() => trigger(stage)}>Replay stage</button>
          <button type="button" className="bip-dock__replay" disabled={busy} onClick={() => trigger('standby')}>Reset ceremony</button>
        </div>
        <div className="cr-controls__audio"><strong>AUDIO SETTINGS</strong>
          <button type="button" className="bip-dock__replay" onClick={enableAudio}>Enable audio</button>
          {['announcer', 'music', 'effects'].map((name) => <button key={name} type="button" className="bip-dock__replay" aria-pressed={preferences.channels[name]} onClick={() => setPreferences((p) => ({ ...p, channels: { ...p.channels, [name]: !p.channels[name] } }))}>{name} {preferences.channels[name] ? 'ON' : 'OFF'}</button>)}
          <button type="button" className="bip-dock__replay" aria-pressed={preferences.channels.masterMute} onClick={() => setPreferences((p) => ({ ...p, channels: { ...p.channels, masterMute: !p.channels.masterMute } }))}>Master {preferences.channels.masterMute ? 'MUTED' : 'ON'}</button>
        </div>
        <div className="cr-controls__volumes">
          {['master', 'music', 'announcer', 'effects'].map((name) => (
            <label key={name}>{name}<input aria-label={`${name} volume`} type="range" min="0" max="1" step=".05" value={preferences.volumes[name]} onChange={(event) => setPreferences((p) => ({ ...p, volumes: { ...p.volumes, [name]: Number(event.target.value) } }))} /></label>
          ))}
        </div>
        <div className="cr-controls__cues">
          {['third', 'second', 'champion'].map((name) => <div key={name}><strong>{name}</strong>
            <label>Start (s)<input aria-label={`${name} music start offset seconds`} type="number" min="0" step=".1" value={preferences.config[name].startOffset} onChange={(event) => setPreferences((p) => ({ ...p, config: { ...p.config, [name]: { ...p.config[name], startOffset: Math.max(0, Number(event.target.value) || 0) } } }))} /></label>
            <label>Climax (s)<input aria-label={`${name} music climax seconds`} type="number" min="0" step=".1" placeholder="unset" value={preferences.config[name].climax ?? ''} onChange={(event) => { const value = event.target.value; setPreferences((p) => ({ ...p, config: { ...p.config, [name]: { ...p.config[name], climax: value === '' ? null : Math.max(0, Number(value) || 0) } } })); }} /></label>
          </div>)}
        </div>
        <p className="cr-controls__notice" role="status">{enabled ? 'Audio unlocked in this browser. ' : ''}{audioStatus} Cue edits apply next stage; an unset climax uses the selected start offset.</p>
        {audioWarning && <p className="cr-controls__notice" role="alert">Audio warning: {audioWarning}</p>}
      </footer>
    </main>
  );
}
