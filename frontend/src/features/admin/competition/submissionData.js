import { LANGUAGES } from '../challenges/languages.js';
import { TOURNAMENT_STAGES } from '../tournament/tournamentSchedule.js';

const languageNames = Object.fromEntries(LANGUAGES.map(({ id, label }) => [id, label]));
const stageByMatch = new Map(TOURNAMENT_STAGES.flatMap((stage, index) => stage.matches.map((id) => [id, index])));

const labelize = (value) => String(value ?? '').replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const clean = (value) => typeof value === 'string' ? value.trim() : '';
const textOr = (value, fallback) => clean(value) || fallback;

export const formatSigned = (amount) => {
  const value = Number(amount) || 0;
  return `${value > 0 ? '+' : ''}${value.toLocaleString('en-US')}`;
};

export const formatDuration = (duration) => {
  if (duration == null || duration === '') return 'Not available';
  if (typeof duration === 'number' && Number.isFinite(duration)) return `${duration.toFixed(2)} s`;
  return String(duration);
};

export const formatMemory = (memory) => {
  if (memory == null || memory === '') return 'Not available';
  if (typeof memory === 'number' && Number.isFinite(memory)) return `${memory} MB`;
  return String(memory);
};

export function phaseLabel(phase) {
  if (phase === 'phase-one') return 'Phase One';
  if (phase === 'knockout') return 'Knockout';
  return phase ? labelize(phase) : '—';
}

export function submissionLanguageLabel(language) {
  const id = String(language ?? '').toLowerCase();
  if (!id) return '—';
  return languageNames[id] ?? labelize(id);
}

export function submissionStats(submissions) {
  return {
    total: submissions.length,
    accepted: submissions.filter((row) => row.verdict === 'accepted').length,
    pending: submissions.filter((row) => row.verdict === 'pending').length,
    unsuccessful: submissions.filter((row) => !['accepted', 'pending'].includes(row.verdict)).length,
  };
}

function findMatch(tournament, submission, challenge, teamId) {
  const bracket = tournament?.bracket;
  const matches = bracket ? [...bracket.upper, ...bracket.lower].flatMap((round) => round.matches ?? []) : [];
  if (submission.matchId) {
    const stored = matches.find((match) => match.id === submission.matchId);
    if (stored) return stored;
  }
  if (submission.phase !== 'knockout' || !teamId) return null;
  const declaredStage = Number.isInteger(challenge?.tournamentStage) ? challenge.tournamentStage : null;
  const ids = declaredStage != null ? TOURNAMENT_STAGES[declaredStage]?.matches : null;
  return matches.find((match) => (!ids || ids.includes(match.id)) &&
    [match.home?.team?.id, match.away?.team?.id].includes(teamId)) ?? null;
}

function matchLabel(match, submission, phase) {
  if (match) {
    const home = match.home?.team?.name;
    const away = match.away?.team?.name;
    return home && away ? `${match.id} · ${home} vs ${away}` : match.id;
  }
  if (submission.matchId) return String(submission.matchId);
  return phase === 'knockout' ? 'Not recorded' : 'Not applicable';
}

export function enrichSubmission(submission, { teams = [], challenges = [], tournament = null, transactions = [], waves = [] } = {}) {
  const team = teams.find((item) => item.id === submission.teamId);
  const challenge = challenges.find((item) => item.id === submission.challengeId);
  const match = findMatch(tournament, submission, challenge, submission.teamId);
  const teamName = textOr(team?.name, textOr(submission.teamName, submission.teamId || '—'));
  const challengeTitle = textOr(challenge?.title, textOr(submission.challengeTitle, submission.challengeId || '—'));
  const language = String(submission.language ?? '');
  const languageLabel = submissionLanguageLabel(language);
  const phase = submission.phase || null;
  let stageLabel = clean(submission.stage);
  if (!stageLabel) {
    if (phase === 'knockout') {
      const stageIndex = Number.isInteger(challenge?.tournamentStage) ? challenge.tournamentStage : stageByMatch.get(match?.id) ?? stageByMatch.get(submission.matchId);
      stageLabel = Number.isInteger(stageIndex) && TOURNAMENT_STAGES[stageIndex]
        ? `Stage ${stageIndex + 1} · ${TOURNAMENT_STAGES[stageIndex].name}`
        : 'Knockout';
    } else if (phase === 'phase-one') {
      const wave = waves.find((item) => item.id === challenge?.waveId)?.name ?? (clean(challenge?.wave) || null);
      stageLabel = wave || 'Phase One';
    } else {
      stageLabel = 'Not recorded';
    }
  }
  const transaction = submission.id ? transactions.find((entry) => entry.id === submission.id) ?? null : null;
  let transactionLabel = 'No scoring transaction recorded · zero score impact.';
  let transactionDetail = '';
  if (transaction) {
    const type = { award: 'Award', penalty: 'Penalty', adjustment: 'Adjustment' }[transaction.type] ?? labelize(transaction.type);
    transactionLabel = `${type} · ${formatSigned(transaction.amount)} pts`;
    transactionDetail = `${formatSigned(transaction.before)} → ${formatSigned(transaction.after)} pts · ${transaction.actor || 'System'} · ${transaction.time}`;
  } else if (Number(submission.amount)) {
    transactionLabel = 'Scoring transaction unavailable for this record.';
  }
  const publicTests = Array.isArray(submission.publicTests)
    ? submission.publicTests.map((test) => ({ name: String(test?.name ?? 'Public test'), passed: Boolean(test?.passed) }))
    : null;
  const hiddenTests = submission.hiddenTests && Number.isSafeInteger(submission.hiddenTests.total) && Number.isSafeInteger(submission.hiddenTests.passed)
    ? { passed: Math.max(0, Math.min(submission.hiddenTests.total, submission.hiddenTests.passed)), total: Math.max(0, submission.hiddenTests.total) }
    : null;
  return {
    ...submission,
    teamName, challengeTitle, languageLabel, phase, phaseLabel: phaseLabel(phase), stageLabel,
    matchLabel: matchLabel(match, submission, phase),
    durationLabel: formatDuration(submission.duration), memoryLabel: formatMemory(submission.memory),
    scoreLabel: formatSigned(submission.amount), transaction, transactionLabel, transactionDetail,
    publicTests, hiddenTests,
  };
}
