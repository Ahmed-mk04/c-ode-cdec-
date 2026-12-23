import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Eye, Pencil } from 'lucide-react';
import { mockRulesStore } from '../../protocol/mockRulesStore';
import RulesEditor from '../../protocol/RulesEditor';
import './rulesManagement.css';

export default function RulesManagement() {
  const [, refresh] = useState(0);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const close = useCallback(() => setEditing(null), []);
  useEffect(() => mockRulesStore.subscribe(() => refresh((value) => value + 1)), []);
  const { published, drafts } = mockRulesStore.snapshot();
  return <section className="rm-page">
    <header className="rm-heading">
      <div><p>ADMINISTRATION // RULEBOOK</p><h1>Rules Management</h1><span>Manage written competition rules in this local preview.</span></div>
      <div className="rm-actions">
        <a className="adm-button" href="/preview/rules" onClick={(event) => {
          if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault(); window.history.pushState(null, '', '/preview/rules'); window.dispatchEvent(new PopStateEvent('popstate'));
        }}><Eye size={15} /> Preview</a>
        <button type="button" className="adm-button adm-button--primary" disabled={!mockRulesStore.hasChanges()} onClick={() => {
          try { mockRulesStore.publish(); setError(''); }
          catch { setError('Unable to publish the local preview. Check browser storage and try again.'); }
        }}>Publish Changes</button>
      </div>
    </header>
    <p className="rm-note">LOCAL MOCK · Drafts are separate from the published participant preview. No backend or official publication is connected.</p>
    {error && <p className="rm-error" role="alert">{error}</p>}
    <div className="rm-list">{published.sections.map((section, index) => <article className="rm-card" key={section.id}>
      <span className="rm-number">{String(index + 1).padStart(2, '0')}</span>
      <span className="rm-icon"><BookOpen size={18} /></span>
      <div className="rm-copy"><h2>{section.title}</h2><p>{drafts[section.id] || 'No written rules yet.'}</p></div>
      <button className="adm-button" type="button" onClick={() => setEditing(section)}><Pencil size={14} /> Edit</button>
    </article>)}</div>
    {editing && <RulesEditor key={editing.id} section={editing} content={drafts[editing.id]} onClose={close} />}
  </section>;
}
