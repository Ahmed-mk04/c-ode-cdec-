import { matchPresentation } from './sharedWaitingData.js';

export function teamVSIntro({ competition, tournament, team, now, storage, activeKey }) {
  const presentation = matchPresentation({ competition, tournament, team, now });
  if (presentation?.type !== 'intro') return null;
  const { match, start } = presentation;
  const key = `code-vs-seen:${team.id}:${match.id}:${start}`;
  try {
    if (key !== activeKey && storage?.getItem(key)) return null;
  } catch { /* A missing browser store does not block the live intro. */ }
  return { ...presentation, key };
}

export function markTeamVSSeen(key, storage) {
  try { storage?.setItem(key, '1'); } catch { /* session storage is optional */ }
}
