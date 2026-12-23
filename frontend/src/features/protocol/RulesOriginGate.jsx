import { useEffect, useState } from 'react';
import { rulesOriginDecision } from './rulesOrigin';

export default function RulesOriginGate({ children }) {
  const [decision] = useState(() => {
    try { return rulesOriginDecision(window.location, import.meta.env.DEV, window.localStorage); }
    catch { return { redirect: null, warning: import.meta.env.DEV && window.location.hostname === '127.0.0.1' }; }
  });
  useEffect(() => {
    if (decision.redirect) window.location.replace(decision.redirect);
  }, [decision]);
  if (decision.redirect) return null;
  return <>
    {decision.warning && <div role="alert" style={{ position: 'fixed', zIndex: 500, top: 0, left: 0, right: 0, padding: '10px 16px', color: '#fff', background: '#783f19', textAlign: 'center', font: '12px Inter, sans-serif' }}>
      This browser has Rules data on 127.0.0.1, separate from localhost. To share published changes, open both ADMIN and TEAM on the same host and port. Existing data has not been moved.
    </div>}
    {children}
  </>;
}
