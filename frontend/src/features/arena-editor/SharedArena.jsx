import { useCallback, useEffect, useState } from 'react';
import ArenaEditor from './ArenaEditor';
import { buildSharedArenaWaves } from './sharedArenaData';
import { TOURNAMENT_STAGES } from '../admin/tournament/tournamentSchedule';
import { teamMatchContext } from '../admin/tournament/teamMatchContext';
import { resolveWave } from '../admin/challenges/waveAssignment';
import { isChallengeUnlocked } from './scoring';
import { participantMusicAllowed } from '../admin/competition/competitionMock';
import { matchPresentation } from '../waiting-room/sharedWaitingData';
import TeamMatchPresentation from '../waiting-room/TeamMatchPresentation';
import { SharedWaitingView } from '../waiting-room/SharedWaitingRoom';
import { challengesAdapter, competitionAdapter, teamsAdapter, tournamentAdapter, mockStorageError } from '../admin/sharedMock';
import { Editor, Importer, WaveEditor } from '../admin/challenges/ChallengesManagement';
import { emptyChallenge } from '../admin/challenges/challengeModel';
import { ConfirmDialog, Modal, Toast } from '../admin/AdminUI';
import { isMockRulesAdmin } from '../protocol/rulesRole';
import '../admin/Admin.css';

async function recordArenaVerdict(teamId, data, result, language, isCurrent, code) {
  const publicTests = Array.isArray(result.publicTests)
    ? result.publicTests.map(({ name, passed }) => ({ name, passed: Boolean(passed) }))
    : null;
  const publicCount = publicTests?.length ?? 0;
  const hiddenTotal = Math.max(0, (Number.isSafeInteger(result.total) ? result.total : 0) - publicCount);
  const hiddenPassed = Math.max(0, Math.min(hiddenTotal, (Number.isSafeInteger(result.passed) ? result.passed : 0) -
    (publicTests?.filter((test) => test.passed).length ?? 0)));
  const hiddenTests = hiddenTotal > 0 ? { passed: hiddenPassed, total: hiddenTotal } : null;
  const submission = await competitionAdapter.recordVerdict({
    teamId, challengeId: data.id, phase: data.phase, verdict: result.verdict,
    language, code, duration: result.duration, memory: result.memory, publicTests, hiddenTests,
    passed: Number.isSafeInteger(result.passed) ? result.passed : null,
    total: Number.isSafeInteger(result.total) ? result.total : null,
  }, (request) => {
    if (!isCurrent()) throw new Error('The submission was canceled when you left the case.');
    challengesAdapter.refresh();
    tournamentAdapter.refresh();
    const records = challengesAdapter.publicList();
    const record = records.find((item) => item.id === data.id);
    const team = teamsAdapter.list().find((item) => item.id === teamId);
    const tournament = tournamentAdapter.snapshot();
    const competition = competitionAdapter.snapshot();
    const waves = buildSharedArenaWaves({
      records, competition, tournament,
      teamId, teamEnabled: team?.account === 'Enabled',
    });
    const current = waves.flatMap((wave) => wave.cases).find((item) => item.id === data.id);
    if (!current || current.phase !== data.phase || !isChallengeUnlocked(current, Date.now())) {
      throw new Error('This case is no longer available to your mock team.');
    }
    if (JSON.stringify(current.publicTests) !== JSON.stringify(data.publicTests) ||
        current.starterCode[language].declaration !== data.starterCode[language].declaration) {
      throw new Error('The published case changed. Review it and submit again.');
    }
    const knockout = current.phase === 'knockout';
    const stageIndex = record.tournamentStage;
    const stage = knockout
      ? `Stage ${stageIndex + 1} · ${TOURNAMENT_STAGES[stageIndex].name}`
      : resolveWave(record, competition.waves).wave?.name;
    const match = knockout ? teamMatchContext(tournament, teamId).next : null;
    return {
      ...request, scoring: record.scoring,
      teamName: team?.name ?? '', challengeTitle: record?.title ?? '',
      stage, matchId: match?.id ?? null,
    };
  });
  const award = competitionAdapter.snapshot().transactions.find((entry) =>
    entry.type === 'award' && entry.teamId === teamId && entry.phase === data.phase && entry.challengeId === data.id);
  return { delta: submission.amount, earned: award?.amount ?? 0, at: Date.parse(submission.time) };
}

export default function SharedArena() {
  const [, refresh] = useState(0);
  const [search, setSearch] = useState(() => window.location.search);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const close = useCallback(() => setDialog(null), []);
  useEffect(() => {
    const update = () => refresh((value) => value + 1);
    const unsub = [challengesAdapter, competitionAdapter, teamsAdapter, tournamentAdapter].map((adapter) => adapter.subscribe(update));
    const timer = window.setInterval(update, 1000);
    const sync = () => setSearch(window.location.search);
    window.addEventListener('popstate', sync);
    return () => { unsub.forEach((fn) => fn()); window.clearInterval(timer); window.removeEventListener('popstate', sync); };
  }, []);
  if (!import.meta.env.DEV) return <main>Case Directory unavailable until an authorized service is connected.</main>;
  const admin = isMockRulesAdmin(search, true);
  const roster = teamsAdapter.list();
  const requested = new URLSearchParams(search).get('team');
  const team = roster.find((item) => item.id === requested) || (!requested ? roster[0] : null);
  const progressTeam = admin ? 'admin-preview' : (team?.id || 'none');
  const competition = competitionAdapter.snapshot();
  const allRecords = admin ? challengesAdapter.list() : challengesAdapter.publicList();
  const tournament = tournamentAdapter.snapshot();
  const now = Date.now();
  const practice = competition.practiceEnabled;
  const presentation = admin ? null : matchPresentation({ competition, tournament, team, now });
  const waves = buildSharedArenaWaves({ records: allRecords, competition, tournament, teamId: team?.id, teamEnabled: team?.account === 'Enabled', admin });
  const showWorkspace = admin || waves.some((wave) => wave.cases.some((entry) => isChallengeUnlocked(entry, now)));
  const notify = (message) => { setError(''); setNotice(message); };
  const controls = admin ? {
    onNew: () => setDialog({ type: 'edit', item: emptyChallenge() }),
    onImport: () => setDialog({ type: 'import' }),
    onNewWave: () => setDialog({ type: 'wave', wave: {} }),
    onEdit: (id) => {
      const item = challengesAdapter.get(id);
      if (!item) { setError('The full mock challenge is available only in the administrator tab that created it.'); return; }
      setDialog({ type: 'edit', item: { ...item, _originalId: item.id } });
    },
    onEditWave: (id) => setDialog({ type: 'wave', wave: competition.waves.find((wave) => wave.id === id) }),
    onUnlockWave: (id) => setDialog({ type: 'unlock', id }),
  } : null;
  return <>
    <TeamMatchPresentation key={progressTeam} presentation={presentation} competition={!admin && team ? competition : undefined} now={now} roster={roster}>
      {showWorkspace ? <ArenaEditor sharedWaves={waves} sharedCompetition={{ ...competition, tournament }} teamKey={progressTeam} admin={controls}
        onSimulatedVerdict={!admin && team ? (...args) => recordArenaVerdict(team.id, ...args) : undefined} />
        : <SharedWaitingView inArena {...{ team, roster, competition, tournament, practice, now }} />}
    </TeamMatchPresentation>
    {showWorkspace && <div className="shared-arena-notice">DEVELOPMENT MOCK · {admin ? 'ADMIN' : `TEAM ${team?.id || 'UNAVAILABLE'}`} · SIMULATED PROGRESS{!admin && ` · MUSIC ${participantMusicAllowed(competition, team) ? 'ALLOWED' : 'MUTED'}`}</div>}
    {(error || mockStorageError) && <div className="shared-arena-error" role="alert">{error || mockStorageError}</div>}
    {admin && dialog?.type === 'edit' && <div className="shared-arena-dialog"><Modal title="Challenge editor · mock" onClose={close}><Editor initial={dialog.item} records={challengesAdapter.list()} waves={competition.waves} onCancel={close} onSave={(item, originalId) => { challengesAdapter.save(item, originalId); close(); notify('Mock challenge saved.'); }} /></Modal></div>}
    {admin && dialog?.type === 'import' && <div className="shared-arena-dialog"><Modal title="Import challenges · mock" onClose={close}><Importer records={challengesAdapter.list()} waves={competition.waves} onCancel={close} onImport={(items) => { try { challengesAdapter.importDrafts(items); close(); notify('Mock drafts imported.'); } catch (err) { setError(err.message); } }} /></Modal></div>}
    {admin && dialog?.type === 'wave' && <WaveEditor wave={dialog.wave} onClose={close} onSave={(name) => { if (dialog.wave.id) competitionAdapter.renameWave(dialog.wave.id, name, challengesAdapter); else competitionAdapter.addWave(name); close(); notify('Mock wave saved.'); }} />}
    {admin && dialog?.type === 'unlock' && <ConfirmDialog title="Unlock wave?" description="This affects only the local development mock." confirmLabel="Unlock Wave" onClose={close} onConfirm={() => { try { competitionAdapter.unlockWave(dialog.id); close(); notify('Mock wave unlocked.'); } catch (err) { close(); setError(err.message); } }} />}
    <Toast message={notice} onDismiss={() => setNotice('')} />
  </>;
}
