import { previewDocument } from './mockRulesData.js';
import { LIVE } from '../../live/mode.js';
import { liveStorage, onLiveChange, remote } from '../../live/client.js';

const STORAGE_KEY = 'code-rules-preview-v1';
const copy = (value) => structuredClone(value);
const contentOf = (section) => (section.regulations || []).filter((rule) => rule.status === 'published' && !rule.sourceKey).map((rule) => rule.text).join('\n');

// Local preview only: a future backend must enforce publication and permissions.
export function createMockRulesStore({ storage = null, initialDocument = previewDocument, requirePersistence = false } = {}) {
  const defaults = () => ({ published: copy(initialDocument), drafts: Object.fromEntries(initialDocument.sections.map((section) => [section.id, contentOf(section)])) });
  let state = defaults();
  const listeners = new Set();
  const read = () => {
    if (!storage) return;
    try {
      const saved = JSON.parse(storage.getItem(STORAGE_KEY));
      if (saved?.published?.status === 'published' && Array.isArray(saved.published.sections) && saved.drafts && initialDocument.sections.every((section) => typeof saved.drafts[section.id] === 'string' && saved.published.sections.some((item) => item.id === section.id))) {
        state = saved;
        const tie = saved.published.sections.find((section) => section.id === 'tie');
        const updated = initialDocument.sections.find((section) => section.id === 'tie');
        // Offer the approved text as a draft only when the previous section
        // was untouched. Never overwrite custom text or auto-publish rules.
        if (tie && updated && !contentOf(tie) && !saved.drafts.tie.trim()) {
          state = { ...saved, drafts: { ...saved.drafts, tie: contentOf(updated) } };
        }
      }
    } catch { /* Unavailable or invalid storage falls back to the in-memory preview. */ }
  };
  const write = (next) => {
    if (requirePersistence && !storage) throw new Error('Browser storage is unavailable.');
    if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(next));
    state = next;
    listeners.forEach((listener) => listener());
  };
  read();
  return {
    snapshot: () => copy(state),
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    refresh() { read(); listeners.forEach((listener) => listener()); },
    saveDraft(id, content) {
      read();
      if (!Object.hasOwn(state.drafts, id) || typeof content !== 'string') throw new Error('Invalid rule section.');
      write({ ...state, drafts: { ...state.drafts, [id]: content.trim() } });
    },
    publish() {
      read();
      const sections = state.published.sections.map((section) => {
        const content = state.drafts[section.id];
        if (content === contentOf(section)) return section;
        const regulations = content.split('\n').map((line) => line.trim()).filter(Boolean).map((text, index) => ({ id: `${section.id}-written-${index + 1}`, status: 'published', text }));
        return { ...section, regulations, critical: null, description: regulations[0]?.text || 'No written regulations have been published for this section.' };
      });
      write({ ...state, published: { ...state.published, sections } });
    },
    hasChanges: () => state.published.sections.some((section) => state.drafts[section.id] !== contentOf(section)),
  };
}

let storage = null;
try { storage = LIVE ? liveStorage : globalThis.localStorage || null; } catch { /* The preview remains in memory. */ }
const localRules = createMockRulesStore({ storage, requirePersistence: typeof window !== 'undefined' });
export const mockRulesStore = LIVE ? remote(localRules, 'rules') : localRules;
if (LIVE) onLiveChange((keys) => { if (keys.includes(STORAGE_KEY)) localRules.refresh(); });
else if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => { if (event.key === STORAGE_KEY) mockRulesStore.refresh(); });
}
