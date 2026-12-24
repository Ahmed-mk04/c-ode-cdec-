import { generateStarter } from '../admin/challenges/languages.js';
import { TOURNAMENT_STAGES } from '../admin/tournament/tournamentSchedule.js';
import { teamMatchContext, teamMatchWindow } from '../admin/tournament/teamMatchContext.js';
import { resolveWave } from '../admin/challenges/waveAssignment.js';
import { suddenDeathContext, suddenDeathOpen } from '../admin/tournament/suddenDeath.js';

const lockedUntil = Number.MAX_SAFE_INTEGER;
const template = (challenge, language) => {
  let generated;
  try { generated = generateStarter(challenge.function, language); }
  catch { generated = language === 'python' ? 'def solve():\n    pass' : 'int solve(void) {\n}'; }
  const generatedLines = generated.split('\n');
  const declaration = generatedLines.find((line) => line.includes('('));
  const override = challenge.templates?.[language]?.replace(/\r\n/g, '\n').split('\n');
  const name = challenge.function?.name;
  if (override && name && !override.includes(declaration)) {
    const index = override.findIndex((line) => {
      const head = line.split('(')[0].trim();
      return head.endsWith(` ${name}`) && (language === 'python' ? head.startsWith('def ') : /^\w/.test(line));
    });
    const delimiter = language === 'python' ? ':' : '{';
    const candidate = override[index];
    const closing = candidate?.indexOf(')') ?? -1;
    const end = closing >= 0 ? candidate.indexOf(delimiter, closing) : -1;
    if (end >= 0) {
      const remainder = candidate.slice(end + 1).trim();
      override.splice(index, 1, declaration, ...(remainder ? [`    ${remainder}`] : []));
    }
  }
  const lines = override?.includes(declaration) ? override : generatedLines;
  const end = lines.indexOf(declaration) + 1;
  return { signature: lines.slice(0, end).join('\n'), declaration, body: lines.slice(end).join('\n'), footer: '', helper: '' };
};
const displayCase = (challenge, number, unlockAt) => ({
  id: challenge.id, number: String(number).padStart(2, '0'),
  title: challenge.title || challenge.id, difficulty: challenge.difficulty || 'Medium',
  statement: challenge.statement || '', constraints: challenge.constraints ? [challenge.constraints] : [],
  examples: (challenge.examples || []).map(({ input, output, explanation }) => ({ input, output, explanation })),
  publicTests: (challenge.publicTests || []).filter((test) => Array.isArray(test?.args)).map(({ args, expected }) => ({
    input: JSON.stringify(args), output: JSON.stringify(expected),
    arguments: args.map((value, position) => ({
      name: challenge.function?.parameters?.[position]?.name ?? `Argument ${position + 1}`,
      value: JSON.stringify(value),
    })),
  })),
  starterCode: Object.fromEntries(['python', 'c', 'cpp'].map((language) => [language, template(challenge, language)])),
  initialPoints: challenge.scoring?.initialPoints ?? 0, minimumPoints: challenge.scoring?.minimumPoints ?? 0,
  decayAmount: challenge.scoring?.decayAmount ?? 0, decayIntervalSeconds: challenge.scoring?.decayInterval ?? 1,
  phase: ['knockout', 'sudden-death'].includes(challenge.phase) ? challenge.phase : 'phase-one',
  firstAcceptedAt: null, unlockAt,
});

// This is a development-only projection; it is not access control or judging.
export function buildSharedArenaWaves({ records, competition, tournament, teamId, teamEnabled, admin }) {
  const safeRecords = Array.isArray(records) ? records : [];
  const safeCompetition = competition || { waves: [], phase: 'preparation', firstAccepted: {} };
  const safeWaves = Array.isArray(safeCompetition.waves) ? safeCompetition.waves : [];
  const visible = admin ? safeRecords : safeRecords.filter((item) => item.status === 'published');
  const waves = safeWaves.map((wave) => {
    const open = wave.unlocked && (admin || (safeCompetition.phase === 'phase-one' && teamEnabled));
    return { id: wave.id, label: wave.name, unlockAt: open ? 0 : lockedUntil, manual: true, editable: true, canUnlock: !wave.unlocked && safeCompetition.phase === 'phase-one', cases: [] };
  });
  const unassignedWave = { id: 'unassigned-wave', label: 'Phase One · Unassigned', unlockAt: lockedUntil, manual: true, editable: false, cases: [] };
  const position = teamMatchContext(tournament, teamId);
  const { session } = position;
  const stageOpen = teamMatchWindow(position, safeCompetition.phase, teamEnabled, Date.now()) === 'running';
  const stageWaves = TOURNAMENT_STAGES.map((stage, index) => ({ id: `stage-${index}`, label: `Stage ${index + 1} · ${stage.name}`, unlockAt: stageOpen && session?.index === index ? 0 : lockedUntil, manual: true, editable: false, cases: [] }));
  const unassignedStage = { id: 'unassigned-stage', label: 'Knockout · Unassigned', unlockAt: lockedUntil, manual: true, editable: false, cases: [] };
  const death = suddenDeathContext(tournament, teamId);
  const deathOpen = teamEnabled && suddenDeathOpen(death, Date.now()) && safeCompetition.phase === 'knockout';
  const deathWave = { id: 'sudden-death', label: 'Sudden Death', unlockAt: deathOpen ? 0 : lockedUntil, manual: true, editable: false, cases: [] };
  const canonicalNumbers = new Map();
  let phaseOneNumber = 0;
  let knockoutNumber = 0;
  const orderedRecords = safeRecords.filter((item) => item.status === 'published').sort((a, b) => {
    const groupIndex = (item) => item.phase === 'knockout'
      ? 1000 + (item.tournamentStage ?? 999)
      : safeWaves.findIndex((wave) => wave.id === resolveWave(item, safeWaves).wave?.id);
    return groupIndex(a) - groupIndex(b);
  });
  orderedRecords.forEach((item) => {
    if (item.phase === 'sudden-death') return;
    if (item.phase === 'knockout') canonicalNumbers.set(item.id, ++knockoutNumber);
    else canonicalNumbers.set(item.id, ++phaseOneNumber);
  });
  (Array.isArray(visible) ? visible : []).forEach((item) => {
    if (item.phase === 'sudden-death') {
      if (!admin && (!death || item.id !== death.attempt.challengeId)) return;
      const entry = displayCase(item, deathWave.cases.length + 1, admin ? lockedUntil : deathWave.unlockAt);
      Object.assign(entry, { initialPoints: 0, minimumPoints: 0, decayAmount: 0,
        matchId: death?.matchId ?? null, attemptId: death?.attempt.id ?? null });
      if (!admin && deathOpen) entry.availableUntil = death.attempt.endsAt;
      deathWave.cases.push(entry);
      return;
    }
    if (!admin && item.phase === 'knockout' && (safeCompetition.phase !== 'knockout' ||
      position.eliminated || position.placement || position.next?.stage !== item.tournamentStage)) return;
    const group = item.phase === 'knockout'
      ? stageWaves[item.tournamentStage] ?? (admin ? unassignedStage : null)
      : waves.find((wave) => wave.id === resolveWave(item, safeWaves).wave?.id) ?? (admin ? unassignedWave : null);
    if (!group) return;
    const assigned = item.phase !== 'knockout' || session?.challengeIds?.includes(item.id);
    const entry = displayCase(item, canonicalNumbers.get(item.id) ?? 0, item.status === 'published' && assigned ? group.unlockAt : lockedUntil);
    if (entry.phase === 'knockout') entry.matchId = position.next?.id ?? null;
    const matchId = entry.phase === 'knockout' ? position.next?.id ?? null : null;
    entry.matchId = matchId;
    const decayKey = entry.phase === 'knockout'
      ? JSON.stringify(['knockout', safeCompetition.competitionId ?? 'competition', matchId, entry.id])
      : JSON.stringify(['phase-one', safeCompetition.competitionId ?? 'competition', entry.id]);
    entry.firstAcceptedAt = safeCompetition.firstAccepted?.[decayKey] ??
      safeCompetition.firstAccepted?.[JSON.stringify([entry.phase, entry.id])] ?? null;
    const stageSession = safeCompetition.tournament?.sessions?.at(-1);
    entry.pausedDurationMs = entry.phase === 'knockout'
      ? (stageSession?.pausedDurationMs ?? 0) + (stageSession?.status === 'paused' ? Math.max(0, Date.now() - (stageSession.pausedAt ?? Date.now())) : 0)
      : (safeCompetition.phaseOneClock?.pausedDurationMs ?? 0) +
        (safeCompetition.phase === 'phase-one-paused' ? Math.max(0, Date.now() - (safeCompetition.phaseOneClock?.pausedAt ?? Date.now())) : 0);
    if (entry.phase === 'knockout' && stageOpen && entry.unlockAt === 0) entry.availableUntil = session.endsAt;
    group.cases.push(entry);
  });
  return admin
    ? [...waves, ...(unassignedWave.cases.length ? [unassignedWave] : []), ...stageWaves, ...(unassignedStage.cases.length ? [unassignedStage] : []), deathWave]
    : [...waves, ...[unassignedWave, ...stageWaves, unassignedStage, deathWave].filter((wave) => wave.cases.length && safeCompetition.phase === 'knockout')];
}
