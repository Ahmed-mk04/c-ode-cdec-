export const PARTICIPANT_MUSIC_SRC = '/audio/conan-theme.mp3';
export const PARTICIPANT_MUSIC_PREF_KEY = 'code-participant-music-preferences-v1';

export function readParticipantMusicPreferences(storage = globalThis.localStorage) {
  try {
    const data = JSON.parse(storage?.getItem(PARTICIPANT_MUSIC_PREF_KEY) || '{}');
    return {
      muted: Boolean(data.muted),
      volume: Number.isFinite(data.volume) ? Math.max(0, Math.min(1, data.volume)) : 0.5,
    };
  } catch {
    return { muted: false, volume: 0.5 };
  }
}

export function writeParticipantMusicPreferences(preferences, storage = globalThis.localStorage) {
  try { storage?.setItem(PARTICIPANT_MUSIC_PREF_KEY, JSON.stringify(preferences)); } catch { /* optional preview storage */ }
}

export function effectiveParticipantMusicMute({ participantMuted, globalMuted, teamMuted, cinematicPaused }) {
  return Boolean(participantMuted || globalMuted || teamMuted || cinematicPaused);
}

export function createParticipantMusicController(audio = new Audio(PARTICIPANT_MUSIC_SRC)) {
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = 0.5;
  let permitted = false;
  let policyMuted = false;

  return {
    audio,
    unlock() {
      permitted = true;
      if (!policyMuted) return audio.play().then(() => true).catch(() => {
        permitted = false;
        return false;
      });
      return Promise.resolve(false);
    },
    setMuted(muted) {
      const next = Boolean(muted);
      if (policyMuted === next && audio.muted === next) return;
      policyMuted = next;
      audio.muted = policyMuted;
      if (!permitted) return;
      if (policyMuted) audio.pause();
      else audio.play().catch(() => {});
    },
    setVolume(volume) { audio.volume = Math.max(0, Math.min(1, Number(volume) || 0)); },
    stop() { permitted = false; audio.pause(); audio.currentTime = 0; },
    get permitted() { return permitted; },
  };
}
