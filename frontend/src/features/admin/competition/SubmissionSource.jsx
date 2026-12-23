import { useMemo } from 'react';
import { tokenizeSource } from './submissionSource.js';

// Static highlighting keeps the submission drawer read-only and avoids
// creating an editable editor instance for archived source.
export default function SubmissionSource({ code, language }) {
  const source = String(code ?? '');
  const tokens = useMemo(() => tokenizeSource(source, language), [source, language]);
  if (!source.trim()) return <p className="sm-source-empty">No submitted source was recorded for this submission.</p>;
  return <pre className="sm-source" tabIndex={0} aria-label="Submitted source code, read-only"><code>{tokens.map((token, index) => token.kind === 'plain'
    ? token.text
    : <span className={`sm-tok sm-tok--${token.kind}`} key={index}>{token.text}</span>)}</code></pre>;
}
