import { useCallback, useEffect, useState } from 'react';
import { Award, History, Pencil, Trophy } from 'lucide-react';
import { DataTable, Modal, SearchField, Toast } from '../AdminUI';
import { TeamEmblem } from '../teams/TeamDialogs';
import { rankActiveTeams } from '../../leaderboard-c-ode/sharedStandings';
import './leaderboardManagement.css';
import { wording } from '../../../live/mode.js';

const format = (value) => value.toLocaleString('en-US');
const signed = (value) => `${value > 0 ? '+' : ''}${format(value)}`;

export function AdjustmentForm({ team, onClose, onConfirm }) {
  const [direction, setDirection] = useState('add');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const value = Number(amount);
  const validAmount = /^\d+$/.test(amount) && Number.isSafeInteger(value) && value > 0;
  const delta = validAmount ? (direction === 'add' ? value : -value) : null;
  const newScore = delta === null ? null : team.points + delta;
  const validScore = newScore !== null && Number.isSafeInteger(newScore);
  const submit = async (event) => {
    event.preventDefault();
    if (!validAmount) { setError('Enter a positive whole number within the supported range.'); return; }
    if (!validScore) { setError('The resulting score is outside the supported range.'); return; }
    if (!reason.trim()) { setError('Enter a reason for this adjustment.'); return; }
    if (pending) return;
    setPending(true);
    try { await onConfirm(team.id, delta, reason, team.points); } catch (err) { setError(err.message); }
    finally { setPending(false); }
  };
  return <Modal title="Edit points" onClose={onClose}><form onSubmit={submit} noValidate><div className="adm-modal__body lb-form">
    <div className="lb-form-team"><span>SELECTED TEAM</span><strong>{team.name}</strong><small>Current score <b>{format(team.points)} pts</b></small></div>
    <label><span>ADJUSTMENT</span><select value={direction} onChange={(event) => setDirection(event.target.value)}><option value="add">Add Points</option><option value="deduct">Deduct Points</option></select></label>
    <label><span>AMOUNT</span><input type="number" min="1" step="1" inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Enter points" /></label>
    <label><span>REASON</span><textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why is this adjustment needed?" /></label>
    <div className="lb-new-score"><span>NEW SCORE</span><strong>{validScore ? `${format(newScore)} pts` : '—'}</strong></div>
    <p className="lb-form-note">{wording('Simulated adjustment only. ', '')}Existing challenge awards are not changed.</p>{error && <p className="lb-form-error" role="alert">{error}</p>}
  </div><footer><button type="button" className="adm-button" onClick={onClose} disabled={pending}>Cancel</button><button type="submit" className="adm-button adm-button--primary" disabled={pending}>Confirm Adjustment</button></footer></form></Modal>;
}

export function AdjustmentHistory({ records, teams, onClose }) {
  const names = new Map(teams.map((team) => [team.id, team.name]));
  return <Modal title="Adjustment history" onClose={onClose} variant="drawer"><div className="adm-modal__body lb-history"><p>Manual score adjustments{wording(' in this local simulation', '')}.</p>{records.length ? records.map((record) => <article key={record.id}><div><strong>{names.get(record.teamId) || record.teamId}</strong><b className={record.amount < 0 ? 'is-negative' : 'is-positive'}>{signed(record.amount)} pts</b></div><p>{format(record.before)} → {format(record.after)} pts</p><p className="lb-history-reason">{record.reason}</p><small>{record.actor} · <time dateTime={record.time}>{record.time}</time></small></article>) : <div className="lb-history-empty">No manual adjustments yet.</div>}</div><footer><button type="button" className="adm-button" onClick={onClose}>Close</button></footer></Modal>;
}

export default function LeaderboardManagement({ adapter, teams, onChange }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState('');
  const closeAdjustment = useCallback(() => setSelected(null), []);
  const closeHistory = useCallback(() => setHistoryOpen(false), []);
  const dismissNotice = useCallback(() => setNotice(''), []);
  useEffect(() => { if (!notice) return undefined; const timer = setTimeout(dismissNotice, 3500); return () => clearTimeout(timer); }, [notice, dismissNotice]);
  const state = adapter.snapshot();
  void revision;
  const roster = new Map(teams.map((team) => [team.id, team]));
  const ranked = rankActiveTeams(state.teams, state, teams).map((team) => ({ ...team, emblem: roster.get(team.id)?.emblem || '' }));
  const filtered = ranked.filter((team) => team.name.toLowerCase().includes(query.trim().toLowerCase()));
  const history = state.transactions.filter((record) => record.type === 'adjustment');
  const confirm = async (id, delta, reason, before) => { await adapter.adjust(id, delta, reason, before); setRevision((value) => value + 1); onChange(); setSelected(null); setNotice('Mock score adjustment recorded.'); };
  const columns = [
    { key: 'rank', label: 'Rank', render: (team) => <span className={`lb-rank ${team.rank <= 3 ? `lb-rank--${team.rank}` : ''}`}>{String(team.rank).padStart(2, '0')}</span> },
    { key: 'name', label: 'Team', render: (team) => <div className="lb-team"><TeamEmblem team={team} /><div><strong>{team.name}</strong>{!team.active && <small>Inactive · historical record</small>}</div></div> },
    { key: 'points', label: 'Total points', render: (team) => <strong className="lb-points">{format(team.points)}</strong> },
    { key: 'solved', label: 'Solved', render: (team) => format(team.solved) },
    { key: 'submissions', label: 'Submissions', render: (team) => format(team.submissions) },
    { key: 'penalties', label: 'Penalty points', render: (team) => <span className="lb-penalty">{format(team.penalties)}</span> },
    { key: 'edit', label: 'Action', render: (team) => <button type="button" className="adm-button lb-edit" disabled={!team.active} onClick={() => setSelected(team)} aria-label={`Edit points for ${team.name}`}><Pencil size={13} /> Edit Points</button> },
  ];
  return <section className="lb-page"><header className="lb-heading"><div><p>MANAGEMENT // RANKINGS</p><h1>Leaderboard Management</h1><span>Shared scores · local simulation only</span></div><span className="lb-mock">MOCK DATA</span></header>
    <div className="lb-podium">{[0, 1, 2].map((index) => { const team = ranked[index]; return <article key={index} className={`lb-podium-card lb-podium-card--${index + 1}`}><div className="lb-podium-top"><span><Award size={15} /> {team?.provisionalTie ? 'PROVISIONAL TIE' : ['FIRST PLACE', 'SECOND PLACE', 'THIRD PLACE'][index]}</span><b>#{team?.rank ?? index + 1}</b></div>{team ? <><div className="lb-podium-team"><TeamEmblem team={team} /><strong>{team.name}</strong></div><div className="lb-podium-score">{format(team.points)} <small>PTS</small></div></> : <p>No team available</p>}</article>; })}</div>
    <section className="lb-registry"><div className="lb-registry-head"><div><h2><Trophy size={17} /> Team rankings</h2><p>{state.confirmedPhaseOneRankings ? 'Official Phase One order is frozen.' : 'Provisional ties share a rank until the official draw at confirmation.'}</p></div><div className="lb-toolbar"><SearchField label="Search teams" value={query} onChange={setQuery} placeholder="Search teams..." /><button type="button" className="adm-button" onClick={() => setHistoryOpen(true)}><History size={15} /> History</button></div></div><DataTable columns={columns} rows={filtered} emptyMessage="Try a different team name." /></section>
    {selected && <AdjustmentForm team={selected} onClose={closeAdjustment} onConfirm={confirm} />}
    {historyOpen && <AdjustmentHistory records={history} teams={state.teams} onClose={closeHistory} />}
    <Toast message={notice} onDismiss={dismissNotice} />
  </section>;
}
