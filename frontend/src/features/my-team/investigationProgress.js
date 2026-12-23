// Count only unlocked competition cases in the progress denominator.
export function calculateInvestigationProgress(cases = [], totalChallenges = cases.length) {
  const officialCases = Array.isArray(cases) ? cases.filter((item) => item.mode !== 'practice') : [];
  const unlocked = officialCases.filter((item) => ['solved', 'attempted', 'unopened'].includes(item.status)).length;
  const solved = Math.min(officialCases.filter((item) => item.status === 'solved').length, unlocked);
  const total = Math.max(Number(totalChallenges) || 0, officialCases.length);
  const percent = unlocked > 0 ? Math.round((solved / unlocked) * 100) : 0;
  return { solved, unlocked, locked: Math.max(0, total - unlocked), total, percent };
}
