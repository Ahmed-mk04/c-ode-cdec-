// Function-body drafts have their own version. Old full-program drafts are
// never overwritten or deleted and remain available for copying.
export function hasProtectedDeclaration(code, signature, declaration) {
  return declaration ? code.split("\n").includes(declaration) : code.startsWith(`${signature}\n`);
}

export function loadDraft(problem, language, fallback, teamKey = null) {
  const key = teamKey
    ? `code-arena:mock-team:${teamKey}:function:v3:${problem}:${language}`
    : `code-arena:function:v3:${problem}:${language}`;
  const bodyKey = `code-arena:function:v2:${problem}:${language}`;
  const legacyKey = `code-arena:v1:${problem}:${language}`;
  let legacyCode = null;
  try {
    const raw = teamKey ? null : localStorage.getItem(legacyKey);
    if (raw !== null) {
      try {
        const old = JSON.parse(raw);
        legacyCode = typeof old?.code === "string" ? old.code : typeof old?.solution === "string" ? old.solution : typeof old === "string" ? old : raw;
      } catch {
        legacyCode = raw;
      }
    }
  } catch {
    // Legacy storage may be unavailable independently of the active draft.
  }
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (typeof saved?.code === "string" && hasProtectedDeclaration(saved.code, fallback.signature, fallback.declaration)) return { key, code: saved.code, legacyCode };
    if (teamKey && typeof saved?.code === "string") legacyCode = saved.code;
  } catch {
    // Storage can be unavailable in private browsing.
  }
  let body = fallback.body;
  let helper = fallback.helper;
  try {
    const previous = teamKey ? null : JSON.parse(localStorage.getItem(bodyKey));
    if (typeof previous?.code === "string") body = previous.code;
    if (typeof previous?.helper === "string") helper = previous.helper;
  } catch {
    // The earlier body draft remains untouched.
  }
  const parts = [fallback.signature, body, fallback.footer, helper].filter(Boolean);
  return { key, code: parts.join("\n"), legacyCode };
}

export function saveDraft({ key, code }) {
  try {
    localStorage.setItem(key, JSON.stringify({ code }));
    return true;
  } catch {
    return false;
  }
}
