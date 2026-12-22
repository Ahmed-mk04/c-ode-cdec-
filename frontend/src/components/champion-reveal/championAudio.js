const base = '/audio/championship';
export const CHAMPION_AUDIO_ASSETS = {
  announcer: {
    intro: `${base}/announcer/ceremony-intro.mp3`,
    third: `${base}/announcer/third-place.mp3`,
    thirdCelebration: `${base}/announcer/third-celebration.mp3`,
    second: `${base}/announcer/second-place.mp3`,
    secondCelebration: `${base}/announcer/second-celebration.mp3`,
    championIntro: `${base}/announcer/champion-build-up.mp3`,
    champion: `${base}/announcer/champion-announcement.mp3`,
    championImpact: `${base}/announcer/champion-impact.mp3`,
    championCelebration: `${base}/announcer/champion-celebration.mp3`,
  },
  music: {
    third: `${base}/music/bronze.mp3`,
    second: `${base}/music/silver.mp3`,
    champion: `${base}/music/champion.mp3`,
  },
  // Optional; no external impact recordings were supplied.
  effects: { verdict: null, heartbeat: null, riser: null, bronzeImpact: null, silverImpact: null, championBoom: null, championThud: null, championCrash: null },
};

export const DEFAULT_VOLUMES = { master: .8, music: .65, announcer: 1, effects: .8 };
export const DEFAULT_CHANNELS = { announcer: true, music: true, effects: true, masterMute: false };
export const DEFAULT_MUSIC_CONFIG = {
  third: { startOffset: 0, climax: null, fadeIn: 1, fadeOut: 1.5, announcementVolume: .18, celebrationVolume: 1, loop: true },
  second: { startOffset: 0, climax: null, fadeIn: 1, fadeOut: 1.5, announcementVolume: .18, celebrationVolume: 1, loop: true },
  champion: { startOffset: 0, climax: 9.6, fadeIn: 1, fadeOut: 1.5, announcementVolume: .18, celebrationVolume: 1, loop: true },
};

/** Controller owns every element and source; stage changes never advance visuals. */
export function createChampionAudio(assets = CHAMPION_AUDIO_ASSETS, initialVolumes = DEFAULT_VOLUMES, notify = () => {}) {
  let context = null;
  let limiter, master, voiceBus, musicBus, effectBus;
  let volumes = { ...DEFAULT_VOLUMES, ...initialVolumes };
  let channels = { ...DEFAULT_CHANNELS };
  let musicConfig = DEFAULT_MUSIC_CONFIG;
  let stage = 'standby';
  let music = null;
  let musicKey = null;
  let musicMode = 'announcement';
  const pausedPositions = {};
  let voice = null;
  let finishVoice = null;
  let token = 0;
  let ownership = 0;
  let unlocked = false;
  let disposed = false;
  const active = new Set();
  const timers = new Set();
  const metadata = {};
  const preloaders = [];
  const clamp = (n) => Math.max(0, Math.min(1, Number(n) || 0));
  const later = (fn, ms) => { const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  const ramp = (node, value, seconds = .18) => {
    if (!node || !context) return;
    const p = node.gain;
    p.cancelScheduledValues(context.currentTime);
    p.setValueAtTime(p.value, context.currentTime);
    p.linearRampToValueAtTime(Math.max(0, value), context.currentTime + seconds);
  };
  const musicLevel = () => {
    if (!channels.music) return 0;
    const config = musicConfig[musicKey] || { celebrationVolume: 1, announcementVolume: .18 };
    const scale = voice && channels.announcer ? .12 : musicMode === 'celebration' ? config.celebrationVolume : config.announcementVolume;
    return clamp(volumes.music) * clamp(scale);
  };
  const refresh = (seconds = .25) => {
    ramp(master, channels.masterMute ? 0 : clamp(volumes.master), seconds);
    ramp(voiceBus, channels.announcer ? clamp(volumes.announcer) : 0, seconds);
    ramp(effectBus, channels.effects ? clamp(volumes.effects) : 0, seconds);
    ramp(musicBus, musicLevel(), seconds);
  };
  const stopClip = (item) => {
    if (!item || item.stopped) return;
    item.stopped = true;
    item.element.onended = null;
    item.element.onerror = null;
    item.element.pause();
    try { item.source?.disconnect(); item.gain?.disconnect(); } catch { /* already disconnected */ }
    item.element.removeAttribute('src');
    item.element.load();
    active.delete(item);
  };
  const createClip = (url, bus, loop = false) => {
    if (!url || !context || !bus) return null;
    const element = new Audio(url);
    element.preload = 'auto';
    element.loop = loop;
    const source = context.createMediaElementSource(element);
    const gain = context.createGain();
    source.connect(gain).connect(bus);
    const item = { element, source, gain, stopped: false };
    active.add(item);
    return item;
  };
  const play = (item, fail) => {
    if (!item) { fail?.(); return; }
    try {
      const pending = item.element.play();
      if (pending?.catch) pending.catch((error) => {
        if (item.stopped || disposed) return;
        notify(`Audio could not play: ${error.name || 'playback error'}. Use Enable Audio and check the asset.`);
        fail?.();
      });
    } catch { notify('Audio playback failed.'); fail?.(); }
  };
  const stopVoice = (complete = true) => {
    const done = finishVoice;
    finishVoice = null;
    token += 1;
    stopClip(voice); voice = null;
    refresh(.35);
    if (complete) done?.();
  };
  const fadeMusicOut = (remember = false) => {
    if (!music) return;
    const old = music;
    if (remember && musicKey) pausedPositions[musicKey] = old.element.currentTime || 0;
    const fade = musicConfig[musicKey]?.fadeOut ?? 1.5;
    music = null;
    ramp(old.gain, 0, fade);
    later(() => stopClip(old), fade * 1000 + 40);
  };
  const startMusic = (key, restart = false, resume = false) => {
    if (!key || !channels.music || !unlocked || !context) return;
    if (music && musicKey === key && !restart) return;
    fadeMusicOut();
    musicKey = key;
    const config = musicConfig[key] || DEFAULT_MUSIC_CONFIG[key];
    const item = createClip(assets.music?.[key], musicBus, config.loop);
    if (!item) { notify(`Music asset unavailable: ${key}.`); return; }
    music = item;
    let offset = resume && Number.isFinite(pausedPositions[key]) ? pausedPositions[key] : Math.max(0, Number(config.startOffset) || 0);
    // User-provided cue only: account for known narration durations and the
    // 2.5s entrance to impact. Never seek a track that is already audible.
    if (!resume && Number.isFinite(config.climax) && config.climax > 0) {
      const fallback = key === 'champion' ? 1.5 : .7;
      const known = key === 'champion' ? Number.isFinite(metadata.championIntro) && Number.isFinite(metadata.champion) : Number.isFinite(metadata[key]);
      if (channels.announcer && !known) {
        notify(`Announcer duration is not available; ${key} uses its selected start offset.`);
      } else {
        const narration = channels.announcer ? key === 'champion' ? metadata.championIntro + metadata.champion : metadata[key] : fallback;
        const calculated = config.climax - narration - (key === 'champion' ? 2.5 : .35);
        // A cue within a quarter second of the lead time still hits at impact when playback clamps to 0.
        if (calculated < -.25) notify(`${key} climax cue is too early to align; starting at zero.`);
        offset = Math.max(0, calculated);
      }
    }
    item.element.onerror = () => { if (music === item) { notify(`Music failed to load: ${key}.`); music = null; } stopClip(item); };
    item.gain.gain.value = 0;
    refresh(.1);
    const start = () => {
      if (item.stopped || disposed || music !== item) return;
      if (Number.isFinite(config.climax) && config.climax > item.element.duration) notify(`${key} climax cue is beyond the track duration.`);
      if (offset >= item.element.duration) { notify(`${key} start offset is beyond the track duration; starting at zero.`); offset = 0; }
      if (offset > 0) item.element.currentTime = offset;
      ramp(item.gain, 1, config.fadeIn ?? 1);
      play(item, () => { if (music === item) music = null; stopClip(item); });
    };
    if (item.element.readyState >= 1) start();
    else item.element.addEventListener('loadedmetadata', start, { once: true });
  };
  const stageMusic = (value) => value === 'third' ? 'third' : value === 'second' ? 'second' : value === 'champion' || value === 'podium' ? 'champion' : null;
  // Local audio ownership only: never transmits stages or synchronizes displays.
  const ownershipChannel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('code-championship-audio-owner');
  if (ownershipChannel) ownershipChannel.onmessage = (event) => {
    if (event.data !== 'claim' || disposed) return;
    ownership += 1;
    unlocked = false;
    stopVoice(true);
    active.forEach(stopClip);
    music = null;
    context?.suspend().catch(() => {});
    notify('Audio released to another local tab. Select Enable Audio here to take ownership.');
  };
  return {
    preload() {
      Object.entries(assets.announcer || {}).forEach(([key, url]) => {
        if (!url) return;
        const el = new Audio();
        el.preload = 'metadata';
        el.onloadedmetadata = () => { metadata[key] = el.duration; };
        el.onerror = () => notify(`Could not load announcer asset: ${key}.`);
        el.src = url;
        preloaders.push(el);
      });
      Object.entries(assets.music || {}).forEach(([key, url]) => {
        if (!url) return;
        const el = new Audio();
        el.preload = 'metadata';
        el.onerror = () => notify(`Could not load music asset: ${key}.`);
        el.src = url;
        preloaders.push(el);
      });
    },
    unlock() {
      if (disposed) return Promise.resolve(false);
      try {
        const claim = ++ownership;
        ownershipChannel?.postMessage('claim');
        if (!context) {
          const Ctor = window.AudioContext || window.webkitAudioContext;
          if (!Ctor) { notify('Web Audio is unavailable in this browser.'); return Promise.resolve(false); }
          context = new Ctor();
          master = context.createGain(); voiceBus = context.createGain(); musicBus = context.createGain(); effectBus = context.createGain();
          limiter = context.createDynamicsCompressor();
          limiter.threshold.value = -8; limiter.knee.value = 3; limiter.ratio.value = 20; limiter.attack.value = .003; limiter.release.value = .15;
          voiceBus.connect(master); musicBus.connect(master); effectBus.connect(master); master.connect(limiter).connect(context.destination);
          refresh(.01);
        }
        let active = true;
        let timer;
        const deadline = new Promise((resolve) => {
          timer = window.setTimeout(() => { active = false; notify('Audio unlock timed out; visuals will continue.'); resolve(false); }, 2500);
        });
        const resume = context.resume().then(() => {
          if (!active || disposed || claim !== ownership) return false;
          unlocked = context.state === 'running';
          notify(unlocked ? ownershipChannel ? 'Audio enabled in this browser.' : 'Audio enabled, but local tab exclusivity is unsupported.' : 'Audio is suspended; select Enable Audio again.');
          if (unlocked) startMusic(stageMusic(stage));
          return unlocked;
        }).catch(() => { notify('Audio unlock blocked. Select Enable Audio in this presentation browser.'); return false; });
        return Promise.race([resume, deadline]).finally(() => window.clearTimeout(timer));
      } catch { notify('Unable to initialize audio.'); return Promise.resolve(false); }
    },
    setSettings(nextVolumes, nextChannels) {
      const wasAnnouncer = channels.announcer;
      const wasMusic = channels.music;
      const wasEffects = channels.effects;
      volumes = { ...volumes, ...nextVolumes };
      channels = { ...channels, ...nextChannels };
      if (wasAnnouncer && !channels.announcer) stopVoice(true);
      if (wasMusic && !channels.music) fadeMusicOut(true);
      if (!wasMusic && channels.music) startMusic(stageMusic(stage), false, true);
      if (wasEffects && !channels.effects) [...active].filter((item) => item.kind === 'effect').forEach(stopClip);
      refresh(wasMusic && !channels.music ? 1.5 : .35);
    },
    setMusicConfig(next) { musicConfig = next; },
    setStage(next, replay = false) {
      if (disposed) return;
      stopVoice(false);
      [...active].filter((item) => item.kind === 'effect').forEach(stopClip);
      if (replay || next === 'standby') {
        [...active].filter((item) => item !== voice && item.kind !== 'effect').forEach(stopClip);
        music = null;
        Object.keys(pausedPositions).forEach((key) => { delete pausedPositions[key]; });
      }
      const previous = stage;
      stage = next;
      const key = stageMusic(next);
      if (next !== 'podium' || previous !== 'champion') musicMode = next === 'podium' ? 'celebration' : 'announcement';
      if (!key) { fadeMusicOut(); musicKey = null; }
      else if (key !== musicKey || replay) { fadeMusicOut(); musicKey = key; startMusic(key, replay); }
      refresh(.4);
    },
    celebrate() { musicMode = 'celebration'; refresh(.8); },
    effect(name) {
      if (!channels.effects || !unlocked || !assets.effects?.[name]) return;
      const item = createClip(assets.effects[name], effectBus);
      if (!item) return;
      item.kind = 'effect';
      item.element.onended = () => stopClip(item);
      item.element.onerror = () => { notify(`Effect failed to load: ${name}.`); stopClip(item); };
      play(item, () => stopClip(item));
    },
    announce(names, done) {
      stopVoice(false);
      if (!channels.announcer || !unlocked || !context) { done?.('skipped'); return; }
      const urls = names.map((name) => assets.announcer?.[name]).filter(Boolean);
      const id = ++token;
      let index = 0;
      let completed = false;
      const finish = () => {
        if (completed) return;
        completed = true;
        finishVoice = null;
        stopClip(voice); voice = null;
        refresh(.45);
        done?.();
      };
      finishVoice = finish;
      const next = () => {
        if (disposed || id !== token || completed) return;
        stopClip(voice); voice = null;
        if (!channels.announcer || index >= urls.length) { finish(); return; }
        const item = createClip(urls[index++], voiceBus);
        if (!item) { finish(); return; }
        voice = item;
        refresh(.2);
        let advanced = false;
        const advance = () => { if (!advanced) { advanced = true; next(); } };
        item.element.onended = advance;
        item.element.onerror = () => { notify('An announcer recording could not be loaded; continuing visually.'); advance(); };
        play(item, advance);
        later(() => {
          if (voice === item && !item.stopped && (item.element.paused || item.element.currentTime < .05)) {
            notify('Announcer playback did not start; continuing visually.');
            advance();
          }
        }, 8000);
        // A stalled file cannot lock live controls forever.
        item.element.onstalled = () => later(() => { if (voice === item && item.element.readyState < 3) { notify('Announcer playback stalled; continuing visually.'); advance(); } }, 8000);
      };
      if (!urls.length) finish(); else next();
    },
    dispose() {
      disposed = true; stopVoice(false);
      timers.forEach(window.clearTimeout); timers.clear();
      active.forEach(stopClip); active.clear();
      preloaders.forEach((el) => { el.onloadedmetadata = null; el.onerror = null; el.removeAttribute('src'); el.load(); });
      ownershipChannel?.close();
      try { limiter?.disconnect(); context?.close().catch(() => {}); } catch { /* already closed */ }
    },
  };
}
