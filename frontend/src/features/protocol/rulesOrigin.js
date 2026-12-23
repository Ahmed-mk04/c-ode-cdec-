// The mock rules store is origin-scoped. Never redirect away from existing data.
export function rulesOriginDecision(location, development, storage) {
  if (!development || location.hostname !== '127.0.0.1') return { redirect: null, warning: false };
  try {
    if (storage.getItem('code-rules-preview-v1') !== null) return { redirect: null, warning: true };
  } catch {
    return { redirect: null, warning: true };
  }
  const target = new URL(location.href);
  target.hostname = 'localhost';
  return { redirect: target.href, warning: false };
}
