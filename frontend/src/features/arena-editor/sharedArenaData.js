import { generateStarter } from '../admin/challenges/languages.js';
import { TOURNAMENT_STAGES } from '../admin/tournament/tournamentSchedule.js';
import { teamMatchContext, teamMatchWindow } from '../admin/tournament/teamMatchContext.js';
import { resolveWave } from '../admin/challenges/waveAssignment.js';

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
const displayCase = (challenge, index, unlockAt) => ({
  id: challenge.id, number: String(index + 1).padStart(2, '0'),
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
  phase: challenge.phase === 'knockout' ? 'knockout' : 'phase-one',
  firstAcceptedAt: null, unlockAt,
});

// This is a development-only projection; it is not access control or judging.
export function buildSharedArenaWaves({ records, competition, tournament, teamId, teamEnabled, admin }) {
  const visible = admin ? records : records.filter((item) => item.status === 'published');
  const waves = competition.waves.map((wave) => {
    const open = wave.unlocked && (admin || (competition.phase === 'phase-one' && teamEnabled));
    return { id: wave.id, label: wave.name, unlockAt: open ? 0 : lockedUntil, manual: true, editable: true, canUnlock: !wave.unlocked && competition.phase === 'phase-one', cases: [] };
  });
  const unassignedWave = { id: 'unassigned-wave', label: 'Phase One · Unassigned', unlockAt: lockedUntil, manual: true, editable: false, cases: [] };
  const position = teamMatchContext(tournament, teamId);
  const { session } = position;
  const stageOpen = teamMatchWindow(position, competition.phase, teamEnabled, Date.now()) === 'running';
  const stageWaves = TOURNAMENT_STAGES.map((stage, index) => ({ id: `stage-${index}`, label: `Stage ${index + 1} · ${stage.name}`, unlockAt: stageOpen && session?.index === index ? 0 : lockedUntil, manual: true, editable: false, cases: [] }));
  const unassignedStage = { id: 'unassigned-stage', label: 'Knockout · Unassigned', unlockAt: lockedUntil, manual: true, editable: false, cases: [] };
  visible.forEach((item, index) => {
    if (!admin && item.phase === 'knockout' && (competition.phase !== 'knockout' ||
      position.eliminated || position.placement || position.next?.stage !== item.tournamentStage)) return;
    const group = item.phase === 'knockout'
      ? stageWaves[item.tournamentStage] ?? (admin ? unassignedStage : null)
      : waves.find((wave) => wave.id === resolveWave(item, competition.waves).wave?.id) ?? (admin ? unassignedWave : null);
    if (!group) return;
    const assigned = item.phase !== 'knockout' || session?.challengeIds?.includes(item.id);
    const entry = displayCase(item, index, item.status === 'published' && assigned ? group.unlockAt : lockedUntil);
    entry.firstAcceptedAt = competition.firstAccepted?.[JSON.stringify([entry.phase, entry.id])] ?? null;
    if (entry.phase === 'knockout' && stageOpen && entry.unlockAt === 0) entry.availableUntil = session.endsAt;
    group.cases.push(entry);
  });
  return [...waves, ...[unassignedWave, ...stageWaves, unassignedStage].filter((wave) => wave.cases.length && (admin || competition.phase === 'knockout'))];
}
