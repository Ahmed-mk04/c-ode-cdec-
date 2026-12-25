import { useCallback, useEffect, useState } from 'react';
import ArenaEditor from './ArenaEditor';
import { buildSharedArenaWaves } from './sharedArenaData';
import { TOURNAMENT_STAGES } from '../admin/tournament/tournamentSchedule';
import { teamMatchContext } from '../admin/tournament/teamMatchContext';
import { resolveWave } from '../admin/challenges/waveAssignment';
import { isChallengeUnlocked } from './scoring';
import TeamMatchPresentation from '../waiting-room/TeamMatchPresentation';
import { SharedWaitingView } from '../waiting-room/SharedWaitingRoom';
import { challengesAdapter, competitionAdapter, teamsAdapter, tournamentAdapter, mockStorageError } from '../admin/sharedMock';
import { Editor, Importer, WaveEditor } from '../admin/challenges/ChallengesManagement';
import { buildTestChallengeRegistry, emptyChallenge } from '../admin/challenges/challengeModel';
import { ConfirmDialog, Modal, Toast } from '../admin/AdminUI';
import CaseDirectory from './CaseDirectory';
import { buildMatchScoreboard } from './matchScoreboard';
import LiveMatchScoreboard from './LiveMatchScoreboard';
import { suddenDeathContext, suddenDeathOpen, SUDDEN_DEATH_SCORING } from '../admin/tournament/suddenDeath';
import { isMockRulesAdmin } from '../protocol/rulesRole';
import '../admin/Admin.css';
import { AVAILABLE, LIVE, SIMULATION, wording } from '../../live/mode.js';
import { runPublicTestsOnJudge, submitToJudge } from '../../live/client.js';

async function recordArenaVerdict(teamId, data, language, code) {
  const request = { id: crypto.randomUUID(), teamId, challengeId: data.id, phase: data.phase, language, code, attemptId: data.attemptId ?? null };
  const prepare = (submission) => {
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
      throw new Error(wording('This case is no longer available to your mock team.', 'This case is no longer available to your team.'));
    }
    if (!record || (current && (JSON.stringify(current.publicTests) !== JSON.stringify(data.publicTests) ||
        current.starterCode[language].declaration !== data.starterCode[language].declaration))) {
      throw new Error('The published case changed. Review it and submit again.');
    }
    const death = data.phase === 'sudden-death';
    const knockout = data.phase === 'knockout';
    const stageIndex = record.tournamentStage;
    const stage = death ? 'Sudden Death' : knockout
      ? `Stage ${stageIndex + 1} · ${TOURNAMENT_STAGES[stageIndex].name}`
      : resolveWave(record, competition.waves).wave?.name;
    const match = knockout || death ? teamMatchContext(tournament, teamId).next : null;
    const decayKey = knockout
      ? JSON.stringify(['knockout', competition.competitionId ?? 'competition', match?.id, data.id])
      : JSON.stringify(['phase-one', competition.competitionId ?? 'competition', data.id]);
    return {
      ...submission, matchId: match?.id ?? null,
      context: { scoring: death ? SUDDEN_DEATH_SCORING : record.scoring, problem: { publicTests: current.publicTests },
        teamName: team.name, challengeTitle: record.title, stage, decayKey },
    };
  };
  const submission = await competitionAdapter.submitOfficial(request, prepare);
  const award = competitionAdapter.snapshot().transactions.find((entry) =>
    entry.type === 'award' && entry.teamId === teamId && entry.phase === data.phase && entry.challengeId === data.id);
  const { verdict, publicTests, passed, total, duration, memory, stderr } = submission;
  return { result: { verdict, publicTests, passed, total, duration, memory, stderr },
    delta: submission.amount, earned: award?.amount ?? 0, at: Date.parse(submission.time) };
}

export default function SharedArena() {
  const [, refresh] = useState(0);
  const [search, setSearch] = useState(() => window.location.search);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [scoreTick, setScoreTick] = useState(0);
  const close = useCallback(() => setDialog(null), []);
  useEffect(() => {
    const update = () => { refresh((value) => value + 1); setScoreTick((value) => value + 1); };
    const unsub = [challengesAdapter, competitionAdapter, teamsAdapter, tournamentAdapter].map((adapter) => adapter.subscribe(update));
    const timer = window.setInterval(update, 1000);
    const sync = () => setSearch(window.location.search);
    window.addEventListener('popstate', sync);
    return () => { unsub.forEach((fn) => fn()); window.clearInterval(timer); window.removeEventListener('popstate', sync); };
  }, []);
  if (!AVAILABLE) return <main>Case Directory unavailable until an authorized service is connected.</main>;
  const admin = isMockRulesAdmin(search, true);
  const roster = teamsAdapter.list();
  const requested = new URLSearchParams(search).get('team');
  const team = roster.find((item) => item.id === requested) || (!requested ? roster[0] : null);
  const progressTeam = admin ? 'admin-preview' : (team?.id || 'none');
  const competition = competitionAdapter.snapshot();
  // Published projection order is the shared canonical order. ADMIN may append
  // private drafts, but must never let them reorder published TEAM cases.
  const publishedRecords = challengesAdapter.publicList();
  const allRecords = admin
    ? [...publishedRecords, ...challengesAdapter.list().filter((item) => item.status !== 'published' && !publishedRecords.some((published) => published.id === item.id))]
    : publishedRecords;
  const tournament = tournamentAdapter.snapshot();
  let matchScoreboard = null;
  if (!admin) {
    try {
      matchScoreboard = buildMatchScoreboard({
        team, competition, tournament, scores: (id) => competitionAdapter.matchScores(id),
      });
    } catch (cause) {
      matchScoreboard = { error: cause.message || 'Match score data unavailable.' };
    }
  }
  void scoreTick;
  const now = Date.now();
  const waves = buildSharedArenaWaves({ records: allRecords, competition, tournament, teamId: team?.id, teamEnabled: team?.account === 'Enabled', admin });
  const showWorkspace = waves.some((wave) => wave.cases.some((entry) => isChallengeUnlocked(entry, now)));
  const notify = (message) => { setError(''); setNotice(message); };
  const controls = admin ? {
    onNew: (phase, group) => {
      const wave = competition.waves.find((item) => item.id === group);
      const stage = /^stage-(\d+)$/.exec(group || '');
      setDialog({ type: 'edit', item: { ...emptyChallenge(), phase,
        waveId: phase === 'phase-one' ? wave?.id ?? null : null,
        wave: phase === 'phase-one' ? wave?.name ?? '' : '',
        tournamentStage: phase === 'knockout' && stage ? Number(stage[1]) : null } });
    },
    onImport: () => setDialog({ type: 'import' }),
    draftCount: allRecords.filter((item) => item.status === 'draft').length,
    onPublishImportedBatch: () => setDialog({ type: 'publish-imported-batch' }),
    onRebuildTestRegistry: SIMULATION ? () => setDialog({ type: 'rebuild-test-registry' }) : undefined,
    onNewWave: () => setDialog({ type: 'wave', wave: {} }),
    onEdit: (id) => {
      const item = challengesAdapter.get(id);
      if (!item) {
        const orphan = challengesAdapter.publicList().find((record) => record.id === id);
        if (!orphan) { setError('Challenge record not found.'); return; }
        setDialog({ type: 'delete-challenge', id, orphan });
        return;
      }
      setDialog({ type: 'edit', item: { ...item, _originalId: item.id } });
    },
    onDelete: (id) => setDialog({ type: 'delete-challenge', id }),
    onEditWave: (id) => setDialog({ type: 'wave', wave: competition.waves.find((wave) => wave.id === id) }),
    onUnlockWave: (id) => setDialog({ type: 'unlock', id }),
  } : null;
  return <>
    {!showWorkspace && <LiveMatchScoreboard data={matchScoreboard} />}
    {admin
      ? <main className="ae-admin-case-page">
        <CaseDirectory open standalone waves={waves} states={{}} now={now} admin={controls} />
      </main>
       : <TeamMatchPresentation key={progressTeam} competition={team ? competition : undefined} now={now}>
        {showWorkspace ? <ArenaEditor sharedWaves={waves} sharedCompetition={{ ...competition, tournament }} teamKey={progressTeam} matchScoreboard={matchScoreboard}
           onSimulatedVerdict={LIVE ? submitToJudge : team ? (...args) => recordArenaVerdict(team.id, ...args) : undefined}
           onPublicRun={LIVE ? runPublicTestsOnJudge : undefined}
            onOfficialRequestOpen={team ? (data) => {
              if (data.phase === 'sudden-death') {
                const context = suddenDeathContext(tournamentAdapter.snapshot(), team.id, data.matchId);
                return context?.attempt.id === data.attemptId && context?.attempt.challengeId === data.id && suddenDeathOpen(context, Date.now());
              }
             const session = tournamentAdapter.snapshot().sessions.at(-1);
             const match = teamMatchContext(tournamentAdapter.snapshot(), team.id).next;
             return competitionAdapter.snapshot().phase === 'knockout' && session?.status === 'running' &&
               Date.now() >= session.matchStart && Date.now() < session.endsAt &&
               session.challengeIds.includes(data.id) && TOURNAMENT_STAGES[session.index].matches.includes(match?.id);
           } : undefined}
           />
          : <SharedWaitingView inArena {...{ team, roster, competition, tournament, now }} />}
      </TeamMatchPresentation>}
     {!admin && showWorkspace && <div className="shared-arena-notice">{wording('DEVELOPMENT MOCK', 'C-ODE')} · TEAM {LIVE ? team?.name : team?.id || 'UNAVAILABLE'} · {wording('SIMULATED PROGRESS', 'OFFICIAL SESSION')}</div>}
    {(error || mockStorageError) && <div className="shared-arena-error" role="alert">{error || mockStorageError}</div>}
     {admin && dialog?.type === 'edit' && <div className="shared-arena-dialog"><Modal title={wording('Challenge editor · mock', 'Challenge editor')} onClose={close}><Editor initial={dialog.item} records={challengesAdapter.list()} waves={competition.waves} onCancel={close} onDelete={(id) => setDialog({ type: 'delete-challenge', id })} onSave={async (item, originalId) => { await challengesAdapter.save(item, originalId); close(); notify(wording('Mock challenge saved.', 'Challenge saved.')); }} /></Modal></div>}
      {admin && dialog?.type === 'import' && <div className="shared-arena-dialog"><Modal title={wording('Import challenges · mock', 'Import challenges')} onClose={close}><Importer records={challengesAdapter.list()} waves={competition.waves} onCancel={close} onImport={async (items, status) => { try { await challengesAdapter.importChallenges(items, status); close(); notify(status === 'published' ? 'Challenges imported and published.' : wording('Mock drafts imported.', 'Drafts imported.')); } catch (err) { setError(err.message); } }} /></Modal></div>}
      {admin && dialog?.type === 'publish-imported-batch' && <ConfirmDialog title="Publish imported batch?" description={`Validate and publish all ${admin.draftCount} imported draft challenges as one atomic batch. No records will be overwritten.`} confirmLabel="Publish imported batch" onClose={close} onConfirm={async () => { try { await challengesAdapter.publishDraftBatch(); close(); notify('Imported challenge batch published.'); } catch (err) { close(); setError(err.message); } }} />}
      {admin && SIMULATION && dialog?.type === 'rebuild-test-registry' && <ConfirmDialog title="Rebuild 90 test challenges?" description="This development-only operation first resets competition progress, then replaces every challenge with 90 published test challenges. Teams, waves, rules and settings are preserved." note="This explicitly confirmed development operation changes this browser profile." confirmLabel="Reset and rebuild 90" onClose={close} onConfirm={() => { try { const next = buildTestChallengeRegistry(competition.waves); competitionAdapter.resetCompetition(); challengesAdapter.replaceAllPublished(next); close(); notify('90 test challenges rebuilt and published.'); } catch (err) { close(); setError(err.message); } }} />}
     {admin && dialog?.type === 'wave' && <WaveEditor wave={dialog.wave} onClose={close} onDelete={(id) => setDialog({ type: 'delete-wave', id })} onSave={async (name) => { if (dialog.wave.id) await competitionAdapter.renameWave(dialog.wave.id, name, challengesAdapter); else await competitionAdapter.addWave(name); close(); notify(wording('Mock wave saved.', 'Wave saved.')); }} />}
      {admin && dialog?.type === 'delete-challenge' && <ConfirmDialog title="Delete challenge?" description={dialog.orphan ? `The full administrator record for "${dialog.orphan.title}" is missing. This removes its orphaned published projection. Existing submission and result safeguards still apply.` : 'This permanently removes the challenge. Challenges with official submissions or results cannot be deleted.'} confirmLabel="Delete challenge" onClose={close} onConfirm={async () => { try { await challengesAdapter.remove(dialog.id, competitionAdapter.snapshot()); close(); notify(wording('Mock challenge deleted.', 'Challenge deleted.')); } catch (err) { setError(err.message); close(); } }} />}
     {admin && dialog?.type === 'delete-wave' && <ConfirmDialog title="Delete wave?" description="Only an empty wave can be deleted. Remove or reassign its challenges first." confirmLabel="Delete wave" onClose={close} onConfirm={async () => { try { await competitionAdapter.removeWave(dialog.id, challengesAdapter.list()); close(); notify(wording('Mock wave deleted.', 'Wave deleted.')); } catch (err) { setError(err.message); close(); } }} />}
    {admin && dialog?.type === 'unlock' && <ConfirmDialog title="Unlock wave?" description={wording('This affects only the local development mock.', 'Every team will immediately see the cases of this wave.')} confirmLabel="Unlock Wave" onClose={close} onConfirm={async () => { try { await competitionAdapter.unlockWave(dialog.id); close(); notify(wording('Mock wave unlocked.', 'Wave unlocked.')); } catch (err) { close(); setError(err.message); } }} />}
    <Toast message={notice} onDismiss={() => setNotice('')} />
  </>;
}
