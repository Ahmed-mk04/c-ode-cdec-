let context;

export function unlockPhaseLeaderAudio() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  try {
    if (!context || context.state === 'closed') context = new AudioContext();
    if (context.state === 'suspended') context.resume().catch(() => {});
  } catch { /* Audio is optional. */ }
}

export function createPhaseLeaderAudio(duration, initiallyMuted = false) {
  const silent = { setMuted() {}, dispose() {} };
  if (typeof window === 'undefined') return silent;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return silent;
  try {
    if (!context || context.state === 'closed') context = new AudioContext();
  } catch { return silent; }
  const ctx = context;
  const bus = ctx.createGain();
  bus.gain.value = initiallyMuted ? 0 : .16;
  bus.connect(ctx.destination);
  const sources = [];
  let disposed = false;
  let scheduled = false;
  const created = performance.now();
  const schedule = () => {
    if (disposed || scheduled || ctx.state !== 'running' || performance.now() - created > 400) return;
    scheduled = true;
    const base = ctx.currentTime + .03;
    const total = duration / 1000;
    const tone = (at, frequency, end, length, level, type = 'sine') => {
      const t = base + total * at;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, t);
      osc.frequency.exponentialRampToValueAtTime(end, t + length);
      gain.gain.setValueAtTime(.0001, t);
      gain.gain.exponentialRampToValueAtTime(level, t + .02);
      gain.gain.exponentialRampToValueAtTime(.0001, t + length);
      osc.connect(gain).connect(bus);
      osc.start(t);
      osc.stop(t + length + .02);
      sources.push(osc);
    };
    tone(0, 650, 900, .4, .22, 'triangle');
    tone(.025, 90, 35, .55, .6);
    tone(.15, 52, 67, 1, .28, 'triangle');
    tone(.3, 115, 35, .5, .65);
    tone(.4, 125, 31, .85, .85);
    tone(.4, 210, 80, .45, .33, 'triangle');
    tone(.405, 330, 270, .9, .12, 'triangle');
    tone(.405, 495, 400, .8, .07, 'triangle');
    tone(.75, 74, 34, .55, .45);
  };
  schedule();
  if (ctx.state === 'suspended') ctx.resume().then(schedule).catch(() => {});
  return {
    setMuted(value) { if (!disposed) bus.gain.setTargetAtTime(value ? 0 : .16, ctx.currentTime, .025); },
    dispose() {
      if (disposed) return;
      disposed = true;
      sources.forEach((source) => { try { source.stop(); } catch { /* already ended */ } });
      bus.disconnect();
    },
  };
}
