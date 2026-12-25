import { useEffect, useMemo, useState } from 'react';
import { tokenizeSource } from './submissionSource.js';
import { submissionSource } from '../../../live/client.js';

// Static highlighting keeps the submission drawer read-only and avoids
// creating an editable editor instance for archived source.
// The server keeps sources apart and sends one only when it is opened.
export default function SubmissionSource({ id, code, language }) {
  const stored = String(code ?? '').startsWith('ref:');
  const [loaded, setLoaded] = useState(null);
  useEffect(() => {
    if (!stored) return undefined;
    let open = true;
    submissionSource(id).then((text) => { if (open) setLoaded({ text }); })
      .catch((error) => { if (open) setLoaded({ error: error.message }); });
    return () => { open = false; };
  }, [id, stored]);
  const source = stored ? loaded?.text ?? '' : String(code ?? '');
  const tokens = useMemo(() => tokenizeSource(source, language), [source, language]);
  if (stored && !loaded?.text) return <p className="sm-source-empty">{loaded?.error ?? 'Loading the submitted source…'}</p>;
  if (!source.trim()) return <p className="sm-source-empty">No submitted source was recorded for this submission.</p>;
  return <pre className="sm-source" tabIndex={0} aria-label="Submitted source code, read-only"><code>{tokens.map((token, index) => token.kind === 'plain'
    ? token.text
    : <span className={`sm-tok sm-tok--${token.kind}`} key={index}>{token.text}</span>)}</code></pre>;
}
