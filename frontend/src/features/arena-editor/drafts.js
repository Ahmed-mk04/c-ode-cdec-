// One persisted draft per case and language. Older Arena drafts stored a
// dual solution/lab object; migrate the official solution when encountered.
export function loadDraft(problem, language, fallback) {
  const key = `code-arena:v1:${problem}:${language}`;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    const code = typeof saved?.code === "string"
      ? saved.code
      : typeof saved?.solution === "string" ? saved.solution : null;
    if (code !== null) return { key, code };
  } catch {
    // Storage can be unavailable in private browsing.
  }
  return { key, code: fallback };
}

export function saveDraft({ key, code }) {
  try {
    localStorage.setItem(key, JSON.stringify({ code }));
    return true;
  } catch {
    return false;
  }
}
