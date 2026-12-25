import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { competitionAdapter, teamsAdapter } from '../admin/sharedMock';
import { createParticipantMusicController, effectiveParticipantMusicMute, readParticipantMusicPreferences, writeParticipantMusicPreferences } from './participantMusic.js';
import { LIVE } from '../../live/mode.js';

export default function ParticipantMusic({ teamId, loggedIn = true, cinematicPaused = false }) {
  const controller = useRef(null);
  const teamIdRef = useRef(teamId);
  const policyLoaded = useRef(null);
  teamIdRef.current = teamId;
  const [preferences, setPreferences] = useState(readParticipantMusicPreferences);
  const [policy, setPolicy] = useState(() => ({
    globalMuted: Boolean(competitionAdapter.snapshot().participantMusicMuted),
    teamMuted: teamsAdapter.list().find((team) => team.id === teamId)?.musicMuted ?? false,
  }));
  const [unlocked, setUnlocked] = useState(false);
  const unlockAudio = useRef(null);
  const userMuted = useRef(preferences.muted);
  userMuted.current = preferences.muted;
  const teamLoggedIn = Boolean(loggedIn && teamId);

  useEffect(() => {
    const audio = new Audio('/audio/conan-theme.mp3');
    const instance = createParticipantMusicController(audio);
    controller.current = instance;
    const refresh = () => {
      const current = competitionAdapter.snapshot();
      const activeTeamId = teamIdRef.current;
      setPolicy({
        globalMuted: Boolean(current.participantMusicMuted),
        teamMuted: teamsAdapter.list().find((team) => team.id === activeTeamId)?.musicMuted ?? false,
      });
    };
    const unsubscribers = [competitionAdapter.subscribe(refresh), teamsAdapter.subscribe(refresh)];
    // Every computer plays the same moment of the track, from the server clock.
    if (LIVE) audio.addEventListener('play', () => {
      const align = () => {
        const target = (Date.now() / 1000) % audio.duration;
        const gap = Math.abs(audio.currentTime - target);
        if (Number.isFinite(target) && Math.min(gap, audio.duration - gap) > 0.6) audio.currentTime = target;
      };
      if (audio.readyState) align(); else audio.addEventListener('loadedmetadata', align, { once: true });
    });
    const unlock = () => instance.unlock().then((ok) => {
      setUnlocked(instance.audio.paused ? false : ok);
      return ok;
    });
    unlockAudio.current = unlock;
    const onPointer = () => { unlock().then(() => window.removeEventListener('pointerdown', onPointer, true)); };
    const onKey = () => { unlock().then(() => window.removeEventListener('keydown', onKey, true)); };
    window.addEventListener('pointerdown', onPointer, { capture: true });
    window.addEventListener('keydown', onKey, { capture: true });
    const onLogout = () => instance.stop();
    window.addEventListener('code-team-logout', onLogout);
    refresh();
    return () => {
      window.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('code-team-logout', onLogout);
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      instance.stop();
      controller.current = null;
      unlockAudio.current = null;
    };
  }, []);

  useEffect(() => {
    const current = competitionAdapter.snapshot();
    if (policyLoaded.current !== teamId) {
      policyLoaded.current = teamId;
      setPolicy({
        globalMuted: Boolean(current.participantMusicMuted),
        teamMuted: teamsAdapter.list().find((team) => team.id === teamId)?.musicMuted ?? false,
      });
    }
  }, [teamId]);
  useEffect(() => {
    const onCinematicAudio = (event) => {
      setPolicy((current) => {
        const cinematicPaused = Boolean(event.detail?.active);
        controller.current?.setMuted(userMuted.current || current.globalMuted || current.teamMuted || cinematicPaused);
        return { ...current, cinematicPaused };
      });
      if (!event.detail?.active && !userMuted.current) unlockAudio.current?.();
    };
    window.addEventListener('code-team-cinematic-audio', onCinematicAudio);
    return () => window.removeEventListener('code-team-cinematic-audio', onCinematicAudio);
  }, []);
  useEffect(() => {
    controller.current?.setVolume(preferences.volume);
    controller.current?.setMuted(effectiveParticipantMusicMute({
      participantMuted: preferences.muted,
      globalMuted: policy.globalMuted,
      teamMuted: policy.teamMuted,
      cinematicPaused: cinematicPaused || policy.cinematicPaused,
    }));
    if (!controller.current?.audio.paused) setUnlocked(true);
    else if (controller.current?.permitted) setUnlocked(false);
  }, [loggedIn, teamId, preferences, policy, cinematicPaused]);
  const cinematicAudioActive = cinematicPaused || policy.cinematicPaused;
  const forcedMuted = !teamLoggedIn || policy.globalMuted || policy.teamMuted || cinematicAudioActive;
  useEffect(() => { controller.current?.setVolume(preferences.volume); writeParticipantMusicPreferences(preferences); }, [preferences]);

  if (!teamLoggedIn) return null;
  return <div className="participant-music" aria-label="Background music controls">
    <button type="button" aria-label={preferences.muted ? 'Unmute participant music' : 'Mute participant music'}
      aria-pressed={preferences.muted} disabled={forcedMuted && !preferences.muted}
      title={policy.globalMuted ? 'Music muted by administrator' : policy.teamMuted ? 'Music muted for this team' : cinematicAudioActive ? 'Paused during cinematic' : 'Participant music'}
      onClick={() => {
        const nextMuted = !preferences.muted;
        setPreferences((current) => ({ ...current, muted: nextMuted }));
        if (!nextMuted && !forcedMuted) unlockAudio.current?.();
      }}>
      {preferences.muted || forcedMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
    </button>
    <input aria-label="Participant music volume" type="range" min="0" max="1" step="0.05"
      value={preferences.volume} onChange={(event) => setPreferences((current) => ({ ...current, volume: Number(event.target.value) }))} />
    <span className="participant-music-status" aria-live="polite">{unlocked ? 'Music' : 'Enable music'}</span>
  </div>;
}
