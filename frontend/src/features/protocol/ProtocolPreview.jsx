import { useEffect, useState } from 'react';
import ProtocolPage from './ProtocolPage';
import { mockRulesStore } from './mockRulesStore';
import './ProtocolPreview.css';

export default function ProtocolPreview() {
  const [status, setStatus] = useState('published');
  const [, refresh] = useState(0);
  useEffect(() => mockRulesStore.subscribe(() => refresh((value) => value + 1)), []);
  const published = mockRulesStore.snapshot().published;
  const previews = {
    published,
    partial: { ...published, sections: published.sections.map((section) => section.id === 'fair'
      ? { ...section, status: 'draft' }
      : section.id === 'team'
        ? { ...section, regulations: [...section.regulations, { id: 'draft-test', status: 'draft', text: 'DRAFT CONTENT MUST NOT APPEAR' }] }
        : section) },
    draft: { ...published, status: 'draft' },
  };
  return <>
    <ProtocolPage document={previews[status]} preview />
    <label className="pr-preview">PUBLICATION PREVIEW
      <select aria-label="Publication preview state" value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="published">Published snapshot</option>
        <option value="partial">Partial publication</option>
        <option value="draft">Draft document</option>
      </select>
    </label>
  </>;
}
