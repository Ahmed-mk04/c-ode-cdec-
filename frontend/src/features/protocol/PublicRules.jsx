import { useCallback, useEffect, useState } from 'react';
import ProtocolPage from './ProtocolPage';
import { mockRulesStore } from './mockRulesStore';
import RulesEditor from './RulesEditor';
import { isMockRulesAdmin } from './rulesRole';

export default function PublicRules() {
  const [, refresh] = useState(0);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(() => window.location.search);
  const close = useCallback(() => setEditing(null), []);
  useEffect(() => mockRulesStore.subscribe(() => refresh((value) => value + 1)), []);
  useEffect(() => {
    const sync = () => setSearch(window.location.search);
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  // Production must fail closed until an authorized backend supplies a document.
  const admin = isMockRulesAdmin(search, import.meta.env.DEV);
  const snapshot = import.meta.env.DEV ? mockRulesStore.snapshot() : null;
  return <>
    <ProtocolPage document={snapshot?.published ?? null} preview={import.meta.env.DEV}
      onEdit={admin ? setEditing : undefined}
      hasChanges={admin && mockRulesStore.hasChanges()}
      onPublish={admin ? () => { try { mockRulesStore.publish(); setError(''); } catch { setError('Unable to publish the local mock. Check browser storage and try again.'); } } : undefined}
      publishError={admin ? error : ''} />
    {admin && editing && <RulesEditor key={editing.id} section={editing} content={snapshot.drafts[editing.id]} onClose={close} />}
  </>;
}
