const verdicts = ['accepted', 'wrong-answer', 'compilation-error', 'runtime-error', 'time-limit-exceeded', 'memory-limit-exceeded', 'pending', 'internal-error'];
const teamNames = ['Cipher Works', 'Null Signal', 'Byte Brigade', 'Stack Trace', 'Logic Labs', 'Red Shift'];
const languages = ['Python', 'JavaScript', 'C++', 'Java'];
const code = {
  Python: 'def solve(values):\n    return sum(values)\n',
  JavaScript: 'function solve(values) {\n  return values.reduce((total, value) => total + value, 0);\n}\n',
  'C++': 'int solve(int a, int b) {\n    return a + b;\n}\n',
  Java: 'static int solve(int a, int b) {\n    return a + b;\n}\n',
};
export const demoSubmissions = Array.from({ length: 24 }, (_, index) => {
  const verdict = verdicts[index % verdicts.length];
  const language = languages[Math.floor(index / 2) % languages.length];
  const pending = verdict === 'pending';
  return {
    id: `DEMO-SUB-${String(index + 1).padStart(3, '0')}`,
    teamId: teamNames[index % teamNames.length],
    challengeId: `CASE-${String(index % 5 + 1).padStart(3, '0')}`,
    language, verdict,
    time: new Date(Date.UTC(2026, 11, 23, 14, 50 - index)).toISOString(),
    amount: verdict === 'accepted' ? 100 - (index % 3) * 10 : ['wrong-answer', 'compilation-error', 'runtime-error', 'time-limit-exceeded', 'memory-limit-exceeded'].includes(verdict) ? -10 : 0,
    duration: pending || verdict === 'compilation-error' || verdict === 'internal-error' ? null : `${25 + index * 3} ms`,
    memory: pending || verdict === 'compilation-error' || verdict === 'internal-error' ? null : `${12 + index} MB`,
    code: code[language], simulated: true,
  };
});
