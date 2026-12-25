import { useState } from 'react';
import { Modal } from '../admin/AdminUI';
import { mockRulesStore } from './mockRulesStore';
import '../admin/Admin.css';
import '../admin/rules/rulesManagement.css';
import { wording } from '../../live/mode.js';

export default function RulesEditor({ section, content, onClose }) {
  const [value, setValue] = useState(content);
  const [error, setError] = useState('');
  return <Modal title={`Edit ${section.title}`} onClose={onClose}>
    <form onSubmit={async (event) => {
      event.preventDefault();
      try { await mockRulesStore.saveDraft(section.id, value); onClose(); }
      catch (cause) { setError(wording('Unable to save the local draft. Check browser storage and try again.', cause.message)); }
    }}>
      <div className="adm-modal__body rm-edit">
        <label htmlFor="rm-content">RULE CONTENT <small>One regulation per line</small></label>
        <textarea id="rm-content" value={value} onChange={(event) => setValue(event.target.value)} rows={8} />
        <p>Saving updates the draft only. Publish changes to update the participant view.</p>
        {error && <p className="rm-error" role="alert">{error}</p>}
      </div>
      <footer><button type="button" className="adm-button" onClick={onClose}>Cancel</button><button type="submit" className="adm-button adm-button--primary">Save Changes</button></footer>
    </form>
  </Modal>;
}
