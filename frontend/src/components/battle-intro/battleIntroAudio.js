/**
 * Procedural sound design for the BattleIntro cinematic.
 *
 * Everything is synthesised with the Web Audio API (oscillators, filtered
 * noise, gain envelopes) so there are no external audio assets to license or
 * download. The engine is intentionally defensive:
 *   - one AudioContext is shared across mounts,
 *   - every BattleIntro mount schedules into its own gain bus,
 *   - a blocked/suspended context simply stays silent (autoplay safe),
 *   - dispose() stops every scheduled source and disconnects the bus so
 *     React StrictMode double-mounts or replays never layer audio.
 */

let sharedContext = null;
const noiseBuffers = new WeakMap();

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedContext || sharedContext.state === 'closed') {
    try {
      sharedContext = new Ctor();
    } catch {
      sharedContext = null;
    }
  }
  return sharedContext;
}

/** Call from a user gesture (e.g. Replay click) to unlock audio playback. */
export function unlockBattleIntroAudio() {
  const ctx = getAudioContext();
  if (!ctx) return null;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function getNoiseBuffer(ctx) {
  let buffer = noiseBuffers.get(ctx);
  if (buffer) return buffer;
  const length = Math.floor(ctx.sampleRate * 2);
  buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = white * 0.65 + last * 3.2;
  }
  noiseBuffers.set(ctx, buffer);
  return buffer;
}

const noopSession = { setMuted() {}, dispose() {} };

export function createBattleIntroAudio(durationMs = 10000, { muted = false } = {}) {
  let ctx;
  try {
    ctx = getAudioContext();
  } catch {
    return noopSession;
  }
  if (!ctx) return noopSession;

  const createdAt = performance.now();
  const total = Math.max(1, Number(durationMs) || 10000) / 1000;
  const timeScale = total / 10;
  const masterLevel = 0.62;

  const master = ctx.createGain();
  master.gain.value = muted ? 0 : masterLevel;
  master.connect(ctx.destination);

  const noiseBuf = getNoiseBuffer(ctx);
  const sources = new Set();
  let scheduled = false;
  let disposed = false;

  const track = (source, when, stopAt) => {
    sources.add(source);
    source.onended = () => sources.delete(source);
    source.start(when);
    if (Number.isFinite(stopAt)) {
      try {
        source.stop(Math.max(stopAt, when + 0.01));
      } catch {
        /* ignore invalid stop time on exotic engines */
      }
    }
    return source;
  };

  const osc = (type, frequency, when, stopAt) => {
    const node = ctx.createOscillator();
    node.type = type;
    node.frequency.setValueAtTime(frequency, when);
    return track(node, when, stopAt);
  };

  const gainNode = (value = 0) => {
    const node = ctx.createGain();
    node.gain.value = value;
    return node;
  };

  const thump = (dest, when, { freq = 110, endFreq = 42, dur = 0.28, peak = 0.14 } = {}) => {
    const node = osc('sine', freq, when, when + dur + 0.04);
    node.frequency.exponentialRampToValueAtTime(Math.max(12, endFreq), when + dur);
    const g = gainNode(0.0001);
    g.gain.exponentialRampToValueAtTime(peak, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    node.connect(g).connect(dest);
  };

  const blip = (dest, when, { freq = 880, dur = 0.07, peak = 0.025, type = 'sine' } = {}) => {
    const node = osc(type, freq, when, when + dur + 0.02);
    const g = gainNode(0.0001);
    g.gain.exponentialRampToValueAtTime(peak, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    node.connect(g).connect(dest);
  };

  const noiseHit = (
    dest,
    when,
    { filterType = 'highpass', freq = 1500, q = 0.8, dur = 0.08, peak = 0.04 } = {}
  ) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = false;
    track(src, when, when + dur + 0.03);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, when);
    filter.Q.value = q;
    const g = gainNode(0.0001);
    g.gain.exponentialRampToValueAtTime(peak, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(filter).connect(g).connect(dest);
  };

  const whoosh = (
    dest,
    when,
    { dur = 0.35, from = 320, to = 2400, peak = 0.05, q = 0.9, type = 'bandpass' } = {}
  ) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = false;
    track(src, when, when + dur + 0.04);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, when);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), when + dur * 0.62);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, from * 0.72), when + dur);
    const g = gainNode(0.0001);
    g.gain.exponentialRampToValueAtTime(peak, when + dur * 0.32);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(filter).connect(g).connect(dest);
  };

  const siren = (dest, when, { dur = 1.15, pan = 0, peak = 0.03 } = {}) => {
    const node = ctx.createOscillator();
    node.type = 'triangle';
    const curve = new Float32Array([540, 700, 840, 720, 590, 650]);
    node.frequency.setValueCurveAtTime(curve, when, dur);
    track(node, when, when + dur + 0.08);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 880;
    filter.Q.value = 0.6;

    const g = gainNode(0.0001);
    g.gain.exponentialRampToValueAtTime(peak, when + Math.min(0.35, dur * 0.3));
    g.gain.setValueAtTime(peak, when + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    let tail = g;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      g.connect(panner);
      tail = panner;
    }
    tail.connect(dest);
    node.connect(filter).connect(g);
  };

  const interference = (dest, when, dur = 0.16, peak = 0.035) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = false;
    track(src, when, when + dur + 0.03);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2200;
    filter.Q.value = 2.2;
    const g = gainNode(0);
    const steps = 8;
    for (let i = 0; i < steps; i += 1) {
      const t = when + (dur * i) / steps;
      g.gain.setValueAtTime(i % 2 === 0 ? peak : peak * 0.15, t);
    }
    g.gain.setValueAtTime(0, when + dur);
    src.connect(filter).connect(g).connect(dest);
  };

  const ambient = (dest, when) => {
    const end = when + total;

    // Sub drone bed.
    const droneGain = gainNode(0);
    droneGain.gain.setValueAtTime(0, when);
    droneGain.gain.linearRampToValueAtTime(0.05, when + 0.9);
    droneGain.gain.setValueAtTime(0.05, Math.max(when + 0.91, end - 0.8));
    droneGain.gain.linearRampToValueAtTime(0, end + 0.25);
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 170;
    droneGain.connect(droneFilter).connect(dest);

    [
      ['sine', 41.2, 1],
      ['triangle', 61.7, 0.42],
      ['sine', 82.4, 0.2],
    ].forEach(([type, freq, mix]) => {
      const node = ctx.createOscillator();
      node.type = type;
      node.frequency.value = freq;
      track(node, when, end + 0.35);
      const mixGain = gainNode(mix);
      node.connect(mixGain).connect(droneGain);
    });

    // Crackling room air.
    const air = ctx.createBufferSource();
    air.buffer = noiseBuf;
    air.loop = true;
    track(air, when, end + 0.35);
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.value = 380;
    airFilter.Q.value = 0.55;
    const airGain = gainNode(0);
    airGain.gain.setValueAtTime(0, when);
    airGain.gain.linearRampToValueAtTime(0.03, when + 1.25);
    airGain.gain.setValueAtTime(0.03, Math.max(when + 1.26, end - 1.1));
    airGain.gain.linearRampToValueAtTime(0, end + 0.2);
    air.connect(airFilter).connect(airGain).connect(dest);

    // Very slow low-frequency swell for tension.
    const swell = ctx.createOscillator();
    swell.type = 'sine';
    swell.frequency.value = 0.07;
    track(swell, when, end + 0.15);
    const swellGain = gainNode(0.018);
    swell.connect(swellGain).connect(droneGain.gain);
  };

  const events = [];
  const at = (seconds, build) => events.push({ at: seconds * timeScale, build });

  at(0, (dest, when) => ambient(dest, when));
  at(0.04, (dest, when) => whoosh(dest, when, { dur: 0.55, from: 180, to: 900, peak: 0.045, q: 0.7 }));
  at(0.06, (dest, when) => interference(dest, when, 0.16, 0.036));
  at(0.16, (dest, when) => siren(dest, when, { dur: 1.2, pan: -0.55, peak: 0.028 }));
  at(0.88, (dest, when) => interference(dest, when, 0.1, 0.03));
  at(0.92, (dest, when) => blip(dest, when, { freq: 660, dur: 0.08, peak: 0.022, type: 'triangle' }));

  // Phase 02 - first dossier.
  at(0.96, (dest, when) => whoosh(dest, when, { dur: 0.42, from: 260, to: 2200, peak: 0.05, q: 0.8 }));
  at(1.14, (dest, when) => blip(dest, when, { freq: 1320, dur: 0.06, peak: 0.02 }));
  at(1.25, (dest, when) => blip(dest, when, { freq: 1580, dur: 0.06, peak: 0.02 }));
  at(1.36, (dest, when) => blip(dest, when, { freq: 1860, dur: 0.06, peak: 0.02 }));
  at(1.48, (dest, when) => blip(dest, when, { freq: 2240, dur: 0.09, peak: 0.024 }));
  at(1.66, (dest, when) => {
    thump(dest, when, { freq: 132, endFreq: 46, dur: 0.24, peak: 0.15 });
    noiseHit(dest, when, { filterType: 'highpass', freq: 700, dur: 0.05, peak: 0.045 });
  });
  at(1.85, (dest, when) => thump(dest, when, { freq: 88, endFreq: 40, dur: 0.3, peak: 0.075 }));

  // Phase 03 - second dossier (mirrored, equal weight).
  at(1.96, (dest, when) => whoosh(dest, when, { dur: 0.42, from: 260, to: 2200, peak: 0.05, q: 0.8 }));
  at(2.14, (dest, when) => blip(dest, when, { freq: 1320, dur: 0.06, peak: 0.02 }));
  at(2.25, (dest, when) => blip(dest, when, { freq: 1580, dur: 0.06, peak: 0.02 }));
  at(2.36, (dest, when) => blip(dest, when, { freq: 1860, dur: 0.06, peak: 0.02 }));
  at(2.48, (dest, when) => blip(dest, when, { freq: 2240, dur: 0.09, peak: 0.024 }));
  at(2.66, (dest, when) => {
    thump(dest, when, { freq: 132, endFreq: 46, dur: 0.24, peak: 0.15 });
    noiseHit(dest, when, { filterType: 'highpass', freq: 700, dur: 0.05, peak: 0.045 });
  });
  at(2.85, (dest, when) => thump(dest, when, { freq: 88, endFreq: 40, dur: 0.3, peak: 0.075 }));

  // Phase 04 - VS confrontation impact.
  at(2.7, (dest, when) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(220, when);
    filter.frequency.exponentialRampToValueAtTime(2600, when + 0.32 * timeScale);
    const g = gainNode(0.0001);
    g.gain.exponentialRampToValueAtTime(0.05, when + 0.28 * timeScale);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.34 * timeScale);
    track(src, when, when + 0.36 * timeScale);
    src.connect(filter).connect(g).connect(dest);
  });
  at(3.0, (dest, when) => {
    thump(dest, when, { freq: 86, endFreq: 27, dur: 0.95, peak: 0.24 });
    noiseHit(dest, when, { filterType: 'lowpass', freq: 720, q: 0.7, dur: 0.32, peak: 0.11 });
    whoosh(dest, when, { dur: 0.28, from: 520, to: 4600, peak: 0.065, type: 'highpass', q: 0.6 });
    // Metallic ring-off.
    [196, 293.66, 392.4].forEach((freq, index) => {
      const node = osc('sawtooth', freq, when, when + 0.85);
      const g = gainNode(0.0001);
      g.gain.exponentialRampToValueAtTime(0.022 / (index + 1), when + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.8);
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 880 + index * 320;
      band.Q.value = 1.4;
      node.connect(band).connect(g).connect(dest);
    });
  });
  at(3.18, (dest, when) => thump(dest, when, { freq: 68, endFreq: 34, dur: 0.4, peak: 0.07 }));
  at(3.45, (dest, when) => noiseHit(dest, when, { filterType: 'bandpass', freq: 1400, q: 1.2, dur: 0.14, peak: 0.025 }));

  // Phase 05 - standby.
  at(4.15, (dest, when) => {
    blip(dest, when, { freq: 660, dur: 0.08, peak: 0.02, type: 'triangle' });
    blip(dest, when + 0.11 * timeScale, { freq: 880, dur: 0.1, peak: 0.02, type: 'triangle' });
  });
  at(4.7, (dest, when) => siren(dest, when, { dur: 1.15, pan: 0.55, peak: 0.024 }));
  at(5.55, (dest, when) => interference(dest, when, 0.09, 0.026));

  // Phase 06 - countdown heartbeat + ticks.
  [6, 7, 8].forEach((second, index) => {
    at(second, (dest, when) => {
      // lub-dub heartbeat
      thump(dest, when, { freq: 64, endFreq: 44, dur: 0.17, peak: 0.16 });
      thump(dest, when + 0.17 * timeScale, { freq: 54, endFreq: 36, dur: 0.2, peak: 0.1 });
      blip(dest, when, {
        freq: [880, 740, 620][index],
        dur: 0.09,
        peak: 0.03,
        type: 'triangle',
      });
      noiseHit(dest, when, { filterType: 'bandpass', freq: 2400, q: 1.8, dur: 0.06, peak: 0.02 });
    });
  });

  // Phase 07 - investigation begins.
  at(9.0, (dest, when) => {
    whoosh(dest, when, { dur: 0.36, from: 540, to: 5200, peak: 0.075, type: 'highpass', q: 0.7 });
    thump(dest, when, { freq: 92, endFreq: 34, dur: 0.5, peak: 0.16 });
    noiseHit(dest, when, { filterType: 'lowpass', freq: 900, q: 0.6, dur: 0.24, peak: 0.075 });
    interference(dest, when, 0.12, 0.03);
  });
  at(9.56, (dest, when) => {
    whoosh(dest, when, { dur: 0.42, from: 1600, to: 140, peak: 0.05, q: 0.7 });
    thump(dest, when, { freq: 58, endFreq: 28, dur: 0.42, peak: 0.11 });
  });

  const schedule = () => {
    if (disposed || scheduled || ctx.state !== 'running') return;
    // If the browser only unlocked audio late in the sequence, stay silent
    // instead of playing an out-of-sync burst.
    if (performance.now() - createdAt > 400) return;
    scheduled = true;
    const base = ctx.currentTime + 0.03;
    events.forEach((event) => {
      if (event.at > total) return;
      try {
        event.build(master, base + event.at);
      } catch {
        /* never let a failed voice break the cinematic */
      }
    });
  };

  schedule();
  if (!scheduled && ctx.state === 'suspended') {
    ctx
      .resume()
      .then(schedule)
      .catch(() => {});
  }

  return {
    setMuted(nextMuted) {
      if (disposed) return;
      const now = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(now);
        master.gain.setTargetAtTime(nextMuted ? 0 : masterLevel, now, 0.025);
      } catch {
        /* ignore */
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      sources.forEach((source) => {
        try {
          source.stop();
        } catch {
          /* already stopped */
        }
      });
      sources.clear();
      try {
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(0, now);
        master.disconnect();
      } catch {
        /* already disconnected */
      }
    },
  };
}
