import { useCallback, useEffect, useState } from 'react';
import { Activity, CheckCircle2, Clock3, FileCode2 } from 'lucide-react';
import { DataTable, FilterSelect, Modal, Pagination, SearchField, StatCard } from '../AdminUI';
import { filterSubmissions } from './competitionMock';
import { demoSubmissions } from './submissionsDemo';
import { enrichSubmission, formatSigned, submissionStats } from './submissionData';
import SubmissionSource from './SubmissionSource.jsx';
import './submissionsMonitoring.css';
import { wording } from '../../../live/mode.js';

const labelize = (value) => String(value ?? '').replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const stringOptions = (values) => values.map((value) => ({ value, label: value }));

export default function SubmissionsMonitoring({ adapter, initialSource = 'demo', challengesAdapter = null }) {
  const [source, setSource] = useState(initialSource);
  const [query, setQuery] = useState('');
  const [verdict, setVerdict] = useState('all');
  const [language, setLanguage] = useState('all');
  const [phase, setPhase] = useState('all');
  const [stage, setStage] = useState('all');
  const [sort, setSort] = useState('time');
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  const [revision, setRevision] = useState(0);
  const close = useCallback(() => setDetail(null), []);
  useEffect(() => {
    const update = () => setRevision((value) => value + 1);
    const cancel = [adapter?.subscribe?.(update), challengesAdapter?.subscribe?.(update)].filter(Boolean);
    return () => cancel.forEach((unsubscribe) => unsubscribe());
  }, [adapter, challengesAdapter]);
  void revision;
  const snapshot = adapter.snapshot();
  const challenges = challengesAdapter?.list() ?? [];
  const baseRecords = source === 'demo' ? demoSubmissions : snapshot.submissions ?? [];
  const records = baseRecords.map((record) => enrichSubmission(record, {
    teams: snapshot.teams ?? [], challenges,
    tournament: snapshot.tournament ?? null, transactions: snapshot.transactions ?? [], waves: snapshot.waves ?? [],
  }));
  const filtered = filterSubmissions(records, { query, verdict, language, phase, stage, sort });
  const pageCount = Math.max(1, Math.ceil(filtered.length / 8));
  const current = Math.min(page, pageCount);
  const change = (setter) => (value) => { setter(value); setPage(1); };
  const switchSource = (next) => {
    setSource(next); setVerdict('all'); setLanguage('all'); setPhase('all'); setStage('all'); setPage(1); setDetail(null);
  };
  const stats = submissionStats(records);
  const statCards = [
    { label: 'TOTAL SUBMISSIONS', value: stats.total, detail: wording('Simulated judging records', 'Official judging records'), icon: FileCode2 },
    { label: 'ACCEPTED', value: stats.accepted, detail: wording('Accepted by mock judging', 'Accepted by the judge'), icon: CheckCircle2 },
    { label: 'UNSUCCESSFUL', value: stats.unsuccessful, detail: 'Rejected or errored verdicts', icon: Activity },
    ...(initialSource === 'demo' ? [{ label: 'PENDING', value: stats.pending, detail: 'Sample pending verdicts', icon: Clock3 }] : []),
  ];
  const verdicts = [...new Set(records.map((row) => row.verdict).filter(Boolean))];
  const languages = [...new Map(records.filter((row) => row.language).map((row) => [row.language, row.languageLabel]))];
  const stages = [...new Set(records.map((row) => row.stageLabel).filter((value) => value && !['Not recorded', 'Not applicable', '—'].includes(value)))];
  const columns = [
    { key: 'id', label: 'Submission', render: (row) => <strong className="sm-id">{row.id}</strong> },
    { key: 'teamName', label: 'Team', render: (row) => <span className="sm-identity"><strong>{row.teamName}</strong>{row.teamId && row.teamId !== row.teamName && <small>{row.teamId}</small>}</span> },
    { key: 'challengeTitle', label: 'Challenge', render: (row) => <span className="sm-identity"><strong>{row.challengeTitle}</strong>{row.challengeId && row.challengeId !== row.challengeTitle && <small>{row.challengeId}</small>}</span> },
    { key: 'languageLabel', label: 'Language' },
    { key: 'verdict', label: 'Verdict', render: (row) => <span className={`sm-verdict sm-verdict--${row.verdict}`}>{labelize(row.verdict)}</span> },
    { key: 'amount', label: 'Score impact', render: (row) => <span className={Number(row.amount) > 0 ? 'sm-positive' : Number(row.amount) < 0 ? 'sm-negative' : undefined}>{row.scoreLabel}</span> },
    { key: 'time', label: 'Submitted', render: (row) => <time dateTime={row.time}>{row.time || '—'}</time> },
    { key: 'view', label: 'Action', render: (row) => <button type="button" className="adm-button" aria-label={`View submission ${row.id}`} onClick={() => setDetail(row)}>View</button> },
  ];
  const emptyTitle = records.length ? 'No matching records' : 'No submissions yet';
  const emptyMessage = records.length
    ? 'Try a different search or filter.'
    : source === 'demo'
      ? 'No isolated sample submissions are available.'
      : 'Submissions made in the shared Coding Arena will appear here automatically. Practice activity is excluded.';
  return <section className="sm-page">
    <header className="sm-heading">
      <div><p>MANAGEMENT // SUBMISSIONS</p><h1>Submissions Monitoring</h1><span>{wording('Development preview · simulated judging', 'Official judging')} · read-only records</span></div>
      <span className="sm-badge">{wording('MOCK', 'LIVE')}</span>
    </header>
    {initialSource === 'demo' && <div className="sm-source-switch">
      <button type="button" className="adm-button" aria-pressed={source === 'demo'} onClick={() => switchSource('demo')}>Isolated demo</button>
      <button type="button" className="adm-button" aria-pressed={source === 'shared'} onClick={() => switchSource('shared')}>Shared mock submissions</button>
      <span>{source === 'demo' ? 'Fictional samples do not affect rankings.' : 'Shared browser-local simulator records from Coding Arena. No code was executed; no record can be edited or deleted here.'}</span>
    </div>}
    <div className={`sm-stats${initialSource === 'demo' ? ' sm-stats--demo' : ''}`}>{statCards.map((stat) => <StatCard key={stat.label} {...stat} />)}</div>
    <section className="sm-panel">
      <div className="sm-panel-heading"><h2>Submission records</h2><span>{filtered.length} records · read-only · Practice excluded</span></div>
      <div className="sm-toolbar">
        <SearchField label="Search submissions" value={query} onChange={change(setQuery)} placeholder="Search ID, team, challenge or language" />
        <FilterSelect label="Filter verdict" value={verdict} onChange={change(setVerdict)} options={[{ value: 'all', label: 'All verdicts' }, ...verdicts.map((value) => ({ value, label: labelize(value) }))]} />
        <FilterSelect label="Filter phase" value={phase} onChange={change(setPhase)} options={[{ value: 'all', label: 'All phases' }, { value: 'phase-one', label: 'Phase One' }, { value: 'knockout', label: 'Knockout' }]} />
        <FilterSelect label="Filter stage" value={stage} onChange={change(setStage)} options={[{ value: 'all', label: 'All stages' }, ...stringOptions(stages)]} />
        <FilterSelect label="Filter language" value={language} onChange={change(setLanguage)} options={[{ value: 'all', label: 'All languages' }, ...languages.map(([value, label]) => ({ value, label }))]} />
        <FilterSelect label="Sort submissions" value={sort} onChange={change(setSort)} options={[
          { value: 'time', label: 'Newest first' }, { value: 'id', label: 'Submission ID' }, { value: 'teamName', label: 'Team' },
          { value: 'challengeTitle', label: 'Challenge' }, { value: 'languageLabel', label: 'Language' }, { value: 'verdict', label: 'Verdict' }, { value: 'amount', label: 'Score impact' },
        ]} />
      </div>
      <DataTable rows={filtered.slice((current - 1) * 8, current * 8)} columns={columns} emptyTitle={emptyTitle} emptyMessage={emptyMessage} />
      <Pagination page={current} pageCount={pageCount} total={filtered.length} from={(current - 1) * 8 + 1} to={Math.min(current * 8, filtered.length)} onChange={setPage} />
    </section>
    {detail && <Modal title={`Submission ${detail.id}`} onClose={close} variant="drawer">
      <div className="adm-modal__body sm-detail sm-drawer">
        <p className="sm-sim-note">{wording('SIMULATED JUDGING RESULTS · No code was executed or queued. This record is read-only.', 'OFFICIAL JUDGING RESULT · This record is read-only.')}</p>
        <section className="sm-detail-section">
          <h3>Submission identity</h3>
          <dl>
            <div><dt>Team</dt><dd>{detail.teamName}{detail.teamId && detail.teamId !== detail.teamName ? ` · ${detail.teamId}` : ''}</dd></div>
            <div><dt>Challenge</dt><dd>{detail.challengeTitle}{detail.challengeId && detail.challengeId !== detail.challengeTitle ? ` · ${detail.challengeId}` : ''}</dd></div>
            <div><dt>Language</dt><dd>{detail.languageLabel}</dd></div>
            <div><dt>Verdict</dt><dd><span className={`sm-verdict sm-verdict--${detail.verdict}`}>{labelize(detail.verdict)}</span></dd></div>
            <div><dt>Competition phase</dt><dd>{detail.phaseLabel}</dd></div>
            <div><dt>Stage</dt><dd>{detail.stageLabel}</dd></div>
            <div><dt>Match</dt><dd>{detail.matchLabel}</dd></div>
            <div><dt>Submitted at</dt><dd><time dateTime={detail.time}>{detail.time || '—'}</time></dd></div>
          </dl>
        </section>
        <section className="sm-detail-section">
          <h3>Execution and scoring</h3>
          <dl>
            {detail.duration != null && <div><dt>{wording('Simulated execution time', 'Execution time')}</dt><dd>{detail.durationLabel}</dd></div>}
            {detail.memory != null && <div><dt>{wording('Simulated memory usage', 'Memory usage')}</dt><dd>{detail.memoryLabel}</dd></div>}
            <div><dt>Score impact</dt><dd>{formatSigned(detail.amount)} pts</dd></div>
            <div><dt>Associated scoring transaction</dt><dd><span className="sm-transaction"><strong>{detail.transactionLabel}</strong>{detail.transactionDetail && <small>{detail.transactionDetail}</small>}</span></dd></div>
          </dl>
          <p className="sm-muted">Manual score adjustments remain exclusively in Leaderboard and are not available on submission records.</p>
        </section>
        <section className="sm-detail-section">
          <h3>Test result summary</h3>
          {detail.publicTests?.length
            ? <ul className="sm-test-list">{detail.publicTests.map((test, index) => <li key={`${test.name}-${index}`}><span>{test.name}</span><b className={test.passed ? 'is-pass' : 'is-fail'}>{test.passed ? 'Passed' : 'Failed'}</b></li>)}</ul>
            : <p className="sm-muted">{detail.publicTests ? 'No public tests were recorded for this submission.' : 'Public test summary is not available for this record.'}</p>}
          <div className="sm-test-hidden"><span>Hidden tests</span><b>{detail.hiddenTests ? `${detail.hiddenTests.passed} / ${detail.hiddenTests.total} passed` : 'Not available'}</b></div>
          {detail.passed != null && detail.total != null && <p className="sm-muted">Overall{wording(' simulated', '')} result: {detail.passed} / {detail.total} tests passed. Hidden inputs and outputs are not displayed.</p>}
        </section>
        <section className="sm-detail-section">
          <h3>Submitted source <span>READ ONLY{wording(' · SIMULATED', '')}</span></h3>
          <SubmissionSource key={detail.id} id={detail.id} code={detail.code} language={detail.language} />
        </section>
      </div>
      <footer><button className="adm-button" type="button" onClick={close}>Close</button></footer>
    </Modal>}
  </section>;
}
