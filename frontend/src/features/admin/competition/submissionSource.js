// Lightweight read-only syntax tokenizer for simulated submission source.
// Rendering happens in React, so source text is always escaped as text nodes.
const KEYWORDS = {
  python: new Set('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case'.split(' ')),
  c: new Set('auto break case const continue default do else enum extern for goto if inline register restrict return sizeof static struct switch typedef union volatile while'.split(' ')),
  cpp: new Set('alignas alignof and auto bool break case catch class const constexpr const_cast continue decltype default delete do dynamic_cast else enum explicit export extern false for friend goto if inline mutable namespace new noexcept nullptr operator private protected public register reinterpret_cast return sizeof static static_assert static_cast struct switch template this throw true try typedef typeid typename union using virtual volatile while'.split(' ')),
  java: new Set('abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while'.split(' ')),
  javascript: new Set('async await break case catch class const continue debugger default delete do else export extends false finally for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while with yield'.split(' ')),
};
const TYPES = new Set('bool boolean byte char double float int integer long number short string str void wchar_t size_t'.split(' '));
const LANGUAGES = {
  python: 'python', c: 'c', cpp: 'cpp', 'c++': 'cpp', java: 'java',
  javascript: 'javascript', js: 'javascript', typescript: 'javascript',
};

export const sourceLanguage = (language) => LANGUAGES[String(language ?? '').toLowerCase()] ?? null;

const STRINGS = '("""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'|"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'|`(?:\\\\.|[^`\\\\])*`)';
const pythonPattern = new RegExp(`(\\s+)|${STRINGS}|(#[^\\n]*)|(\\b\\d+(?:\\.\\d+)?\\b)|([A-Za-z_$][\\w$]*)|([^\\sA-Za-z0-9_$]+)`, 'g');
const otherPattern = new RegExp(`(\\s+)|${STRINGS}|(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/|#[^\\n]*)|(\\b\\d+(?:\\.\\d+)?\\b)|([A-Za-z_$][\\w$]*)|([^\\sA-Za-z0-9_$]+)`, 'g');

export function tokenizeSource(code, language) {
  const text = String(code ?? '');
  const lang = sourceLanguage(language);
  const keywords = KEYWORDS[lang] ?? new Set();
  const pattern = lang === 'python' ? pythonPattern : otherPattern;
  pattern.lastIndex = 0;
  const tokens = [];
  const push = (kind, value) => { if (value) tokens.push({ kind, text: value }); };
  let lastIndex = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > lastIndex) push('plain', text.slice(lastIndex, match.index));
    const [value, whitespace, string, comment, number, identifier, punctuation] = match;
    if (whitespace) {
      push('plain', value);
    } else if (string) {
      push('string', value);
    } else if (comment) {
      if (lang === 'python' || comment.startsWith('//') || comment.startsWith('/*')) push('comment', value);
      else push('preprocessor', value);
    } else if (number) {
      push('number', value);
    } else if (identifier) {
      if (keywords.has(identifier)) push('keyword', value);
      else if (TYPES.has(identifier)) push('type', value);
      else push('identifier', value);
    } else if (punctuation) {
      push('operator', value);
    } else {
      push('plain', value);
    }
    lastIndex = match.index + value.length;
  }
  if (lastIndex < text.length) push('plain', text.slice(lastIndex));
  return tokens;
}
