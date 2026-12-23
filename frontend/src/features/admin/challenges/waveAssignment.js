const normalized = (value) => value.trim().toLowerCase().replace(/\s+/g, ' ');
const waveNumber = (value) => /^(?:wave )?0*(\d+)$/.exec(value)?.[1];

export function resolveWave(challenge, waves) {
  const { waveId, wave } = challenge;
  if (waveId != null && waveId !== '') {
    const match = waves.find(({ id }) => id === waveId);
    return match ? { wave: match } : { error: `Wave assignment: unknown Wave ID "${waveId}". Select an existing Wave.` };
  }
  if (wave == null || (typeof wave === 'string' && !wave.trim())) return {};
  if (typeof wave !== 'string' && !(Number.isSafeInteger(wave) && wave >= 0)) {
    return { error: 'Wave assignment: use a Wave name, number, or explicit waveId.' };
  }
  const name = normalized(String(wave));
  const number = waveNumber(name);
  const exact = waves.filter((item) => normalized(item.name) === name);
  if (exact.length === 1 && !/^\d+$/.test(name)) return { wave: exact[0] };
  // A number names a wave such as "Wave 1"; it never means its position in the list.
  const matches = waves.filter((item) => {
    const candidate = normalized(item.name);
    return candidate === name || (number !== undefined && waveNumber(candidate) === number);
  });
  if (matches.length === 1) return { wave: matches[0] };
  return { error: matches.length
    ? `Wave assignment: "${wave}" matches multiple Waves. Select a Wave or provide its waveId.`
    : `Wave assignment: "${wave}" does not match an existing Wave. Select a Wave or provide its waveId.` };
}
