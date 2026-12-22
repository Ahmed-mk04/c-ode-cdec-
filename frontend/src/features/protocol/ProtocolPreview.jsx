import { useState } from 'react';
import ProtocolPage from './ProtocolPage';
import { previewDocument } from './mockRulesData';
import './ProtocolPreview.css';

const PREVIEWS = {
  published: previewDocument,
  partial: {
    ...previewDocument,
    sections: previewDocument.sections.map((section) => section.id === 'fair'
      ? { ...section, status: 'draft' }
      : section.id === 'team'
        ? { ...section, regulations: [...section.regulations, { id: 'draft-test', status: 'draft', text: 'DRAFT CONTENT MUST NOT APPEAR' }] }
        : section),
  },
  draft: { ...previewDocument, status: 'draft' },
};

export default function ProtocolPreview() {
  const [status, setStatus] = useState('published');
  return <>
    <ProtocolPage document={PREVIEWS[status]} preview />
    <label className="pr-preview">PUBLICATION PREVIEW
      <select aria-label="Publication preview state" value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="published">Published snapshot</option>
        <option value="partial">Partial publication</option>
        <option value="draft">Draft document</option>
      </select>
    </label>
  </>;
}
