export const CEREMONY_STEPS = ['opening', 'third', 'second', 'champion', 'podium', 'closing'];

export function moveCeremony(index, key, ready, repeat = false) {
  if (!ready || repeat || !['ArrowLeft', 'ArrowRight'].includes(key)) return index;
  return Math.max(0, Math.min(CEREMONY_STEPS.length - 1, index + (key === 'ArrowRight' ? 1 : -1)));
}
