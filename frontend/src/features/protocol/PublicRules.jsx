import { useCallback, useEffect, useState } from 'react';
import ProtocolPage from './ProtocolPage';
import { mockRulesStore } from './mockRulesStore';
import RulesEditor from './RulesEditor';
import { isMockRulesAdmin } from './rulesRole';
import { AVAILABLE, SIMULATION, wording } from '../../live/mode.js';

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
  const admin = isMockRulesAdmin(search, import.meta.env.DEV);
  const snapshot = AVAILABLE ? mockRulesStore.snapshot() : null;
  return <>
    <ProtocolPage document={snapshot?.published ?? null} preview={SIMULATION}
      onEdit={admin ? setEditing : undefined}
      hasChanges={admin && mockRulesStore.hasChanges()}
      onPublish={admin ? async () => { try { await mockRulesStore.publish(); setError(''); } catch (cause) { setError(wording('Unable to publish the local mock. Check browser storage and try again.', cause.message)); } } : undefined}
      publishError={admin ? error : ''} />
    {admin && editing && <RulesEditor key={editing.id} section={editing} content={snapshot.drafts[editing.id]} onClose={close} />}
  </>;
}
