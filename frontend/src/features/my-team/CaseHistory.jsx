import { useState } from 'react';
import { Check, Circle, FileText, FolderLock, Lock, Minus } from 'lucide-react';
import DossierPanel from './DossierPanel';
import StatusPill from './StatusPill';

const PAGE_SIZE = 6;
const STATUS = {
  solved: { label: 'Solved', tone: 'success', icon: Check },
  attempted: { label: 'Attempted', tone: 'warning', icon: Minus },
  unopened: { label: 'Unopened', tone: 'neutral', icon: Circle },
  locked: { label: 'Locked', tone: 'neutral', icon: Lock },
};

function CaseRow({ item }) {
  const locked = !Object.hasOwn(STATUS, item.status) || item.status === 'locked';
  const status = locked ? STATUS.locked : STATUS[item.status];
  // Defense in depth for the presentation layer: never render locked details,
  // even if a future adapter accidentally passes a title or statistics.
  const title = locked ? 'Classified file' : (item.title || 'Untitled case');
  return (
    <li className={`mt-case mt-case--${item.status}`} data-case-status={item.status}>
      <div className="mt-case__file">
        <span className="mt-case__file-icon" aria-hidden="true">{locked ? <Lock size={15} /> : <FileText size={15} />}</span>
        <span><small>{item.caseNumber}</small><strong>{title}</strong></span>
      </div>
      <StatusPill tone={status.tone} icon={status.icon}>{status.label}</StatusPill>
      <span className="mt-case__points"><small>POINTS</small>{locked || item.points == null ? '—' : item.points.toLocaleString('en-US')}</span>
      <span className="mt-case__attempts"><small>ATTEMPTS</small>{locked || item.attempts == null ? '—' : item.attempts}</span>
    </li>
  );
}

export default function CaseHistory({ cases, progress, sharedMock = false }) {
  const [page, setPage] = useState(0);
  const officialCases = cases.filter((item) => item.mode !== 'practice');
  const pageCount = Math.max(1, Math.ceil(officialCases.length / PAGE_SIZE));
  const activePage = Math.min(page, pageCount - 1);
  const shown = officialCases.slice(activePage * PAGE_SIZE, (activePage + 1) * PAGE_SIZE);

  return (
    <DossierPanel icon={FolderLock} kicker={sharedMock ? 'PHASE ONE // MOCK CASEWORK' : 'PHASE ONE // OFFICIAL CASEWORK'} title="Case history" className="mt-history" aside={<span className="mt-section-tag">{progress.unlocked} UNLOCKED <b>/</b> {progress.locked} LOCKED</span>}>
      {officialCases.length ? (
        <>
          <div className="mt-case-head" aria-hidden="true"><span>CASE FILE</span><span>STATUS</span><span>POINTS</span><span>ATTEMPTS</span></div>
          <ul className="mt-cases">{shown.map((item) => <CaseRow key={item.id} item={item} />)}</ul>
          <footer className="mt-history__foot">
            <span>SHOWING {activePage * PAGE_SIZE + 1}–{Math.min((activePage + 1) * PAGE_SIZE, officialCases.length)} OF {officialCases.length} FILES</span>
            {pageCount > 1 && <div className="mt-pagination" aria-label="Case history pages">
              <button type="button" disabled={activePage === 0} onClick={() => setPage(activePage - 1)}>Previous</button>
              <span>PAGE {activePage + 1} / {pageCount}</span>
              <button type="button" disabled={activePage === pageCount - 1} onClick={() => setPage(activePage + 1)}>Next</button>
            </div>}
          </footer>
        </>
      ) : (
        <div className="mt-empty">
          <FolderLock size={22} aria-hidden="true" />
          <strong>{sharedMock ? 'No published Phase One cases' : 'Case files remain sealed'}</strong>
          <p>{sharedMock ? 'Case records will appear when challenges are published.' : 'Official case history will appear when Phase One begins.'}</p>
        </div>
      )}
    </DossierPanel>
  );
}
