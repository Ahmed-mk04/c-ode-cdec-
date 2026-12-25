// Names only, never values: these messages are shown to whoever installs the site.
const RULES = {
  DATABASE_URL: (value) => /^postgres(ql)?:\/\//.test(value) || "must be the PostgreSQL address given by Supabase",
  ADMIN_PASSWORD: (value) => value.length >= 12 || "must have at least 12 characters",
  PROJECTOR_PASSWORD: (value) => value.length >= 12 || "must have at least 12 characters",
  JUDGE_TOKEN: (value) => value.length >= 24 || "must have at least 24 characters",
};

export function loadLiveConfig(env = process.env) {
  const problems = Object.entries(RULES).flatMap(([name, check]) => {
    const value = env[name]?.trim();
    if (!value) return [`${name} is missing`];
    const result = check(value);
    return result === true ? [] : [`${name} ${result}`];
  });
  const adminLogin = env.ADMIN_LOGIN?.trim() || "admin";
  const projectorLogin = env.PROJECTOR_LOGIN?.trim() || "projector";
  if (adminLogin.toLowerCase() === projectorLogin.toLowerCase()) problems.push("ADMIN_LOGIN and PROJECTOR_LOGIN must be different");
  return {
    problems,
    databaseUrl: env.DATABASE_URL?.trim(),
    databaseCa: env.DATABASE_CA?.replaceAll("\\n", "\n").trim() || undefined,
    judgeToken: env.JUDGE_TOKEN?.trim(),
    accounts: [
      { role: "ADMIN", login: adminLogin, password: env.ADMIN_PASSWORD?.trim() },
      { role: "PROJECTOR", login: projectorLogin, password: env.PROJECTOR_PASSWORD?.trim() },
    ],
  };
}
