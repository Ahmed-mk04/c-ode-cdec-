import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, FilePlus2, LockKeyhole, MoreHorizontal, UnlockKeyhole, Upload } from 'lucide-react';
import { ConfirmDialog, Modal, SearchField, Toast } from '../AdminUI';
import { contestantProjection, emptyChallenge, importTemplate, normalizeChallengeAssignment, parseImport, validateChallenge } from './challengeModel';
import { resolveWave } from './waveAssignment';
import { generateStarter, LANGUAGES, TYPES } from './languages';
import { TOURNAMENT_STAGES } from '../tournament/tournamentSchedule';
import './challenges.css';
import { wording } from '../../../live/mode.js';

const copy = (value) => structuredClone(value);
const options = (values) => values.map((value) => ({ value, label: value }));
const FieldErrors = createContext({});
function ChallengeField({ label, issue, children }) {
  const id = useId();
  const errors = useContext(FieldErrors)[issue ?? label];
  return <div className="ch-field"><label htmlFor={id}>{label}</label>{children({
    id, 'aria-invalid': errors?.length ? true : undefined,
    'aria-describedby': errors?.length ? `${id}-error` : undefined,
  })}{errors?.length > 0 && <span className="ch-field-error" id={`${id}-error`}>{errors.join(' ')}</span>}</div>;
}
const Field = ({ label, issue, value, onChange, multiline = false, type = 'text' }) => <ChallengeField label={label} issue={issue}>{(props) => multiline
  ? <textarea {...props} value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
  : <input {...props} type={type} value={value ?? ''} onChange={(event) => onChange(type === 'number' ? (event.target.value === '' ? '' : Number(event.target.value)) : event.target.value)} />}</ChallengeField>;
const Select = ({ label, issue, value, onChange, values }) => <ChallengeField label={label} issue={issue}>{(props) => <select {...props} value={value ?? ''} onChange={(event) => onChange(event.target.value)}>{values.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>}</ChallengeField>;
const Button = ({ children, onClick, primary = false, disabled = false }) => <button type="button" disabled={disabled} className={`adm-button${primary ? ' adm-button--primary' : ''}`} onClick={onClick}>{children}</button>;
const Tabs = ['Details', 'Function & Starter Code', 'Test Cases', 'Scoring', 'Preview'];
const validationFields = [
  [/^Case identifier|^Invalid case identifier/, 'Case identifier', 0],
  [/^Title/, 'Title', 0],
  [/^Difficulty/, 'Difficulty', 0],
  [/valid competition phase/, 'Competition phase', 0],
  [/^Tournament stage/, 'Tournament stage', 0],
  [/^Wave is required|^Wave assignment:/, 'Wave assignment', 0],
  [/^Problem statement/, 'Problem statement', 0],
  [/^Constraints/, 'Constraints', 0],
  [/^Provide at least one complete example/, 'examples', 0],
  [/^Function name/, 'Function name', 1],
  [/^Function parameters|^Parameters require/, 'parameters', 1],
  [/^Return type/, 'Return type', 1],
  [/^Reference solution/, 'Reference solution (admin only)', 1],
  [/^Starter templates/, 'Starter code (editable override)', 1],
  [/^publicTests|at least one public test/, 'publicTests JSON array (edit tests here)', 2],
  [/^hiddenTests|at least one hidden test/, 'hiddenTests JSON array (edit tests here)', 2],
  [/output comparator|^Unordered comparison/, 'Output comparison', 2],
  [/^Numeric tolerance/, 'Numeric tolerance', 2],
  [/^Scoring/, 'scoring', 3],
];

export function Editor({ initial, records, waves, onSave, onCancel, onDelete }) {
  const [draft, setDraft] = useState(() => copy(initial));
  const [tab, setTab] = useState(initial._preview ? 'Preview' : Tabs[0]);
  const [language, setLanguage] = useState('python');
  const [errors, setErrors] = useState([]);
  const assignment = ['knockout', 'sudden-death'].includes(draft.phase) ? {} : resolveWave(draft, waves);
  const editorRef = useRef(null);
  useEffect(() => {
    if (!errors.length) return;
    const editor = editorRef.current;
    (editor?.querySelector('[aria-invalid="true"]') ?? editor?.querySelector('.ch-errors'))?.focus();
  }, [errors]);
  const inlineErrors = {};
  for (const error of errors) {
    const field = validationFields.find(([pattern]) => pattern.test(error));
    if (field) (inlineErrors[field[1]] ??= []).push(error);
  }
  if (assignment.error && !inlineErrors['Wave assignment']) inlineErrors['Wave assignment'] = [assignment.error];
  const showErrors = (problems) => {
    setErrors(problems);
    const first = validationFields.find(([pattern]) => problems.some((problem) => pattern.test(problem)));
    if (first) setTab(Tabs[first[2]]);
  };
  const [testDeletion, setTestDeletion] = useState(null);
  const [testText, setTestText] = useState(() => ({
    publicTests: JSON.stringify(initial.publicTests ?? [], null, 2),
    hiddenTests: JSON.stringify(initial.hiddenTests ?? [], null, 2),
  }));
  const set = (key, value) => setDraft((d) => ({ ...d, [key]: value }));
  const nested = (key, field, value) => setDraft((d) => ({ ...d, [key]: { ...d[key], [field]: value } }));
  const listUpdate = (key, index, field, value) => setDraft((d) => ({ ...d, [key]: d[key].map((item, i) => i === index ? { ...item, [field]: value } : item) }));
  const fn = draft.function || { name: '', parameters: [], returnType: 'integer' };
  const params = Array.isArray(fn.parameters) ? fn.parameters : [];
  let generated = '';
  try { generated = generateStarter(fn, language); } catch (error) { generated = error.message; }
  const parsedTests = () => {
    const result = {};
    for (const key of ['publicTests', 'hiddenTests']) {
      try { result[key] = JSON.parse(testText[key]); } catch { throw new Error(`${key}: invalid JSON.`); }
      if (!Array.isArray(result[key])) throw new Error(`${key} must be a JSON array.`);
    }
    return result;
  };
  const save = async (publish) => {
    try {
      const tests = parsedTests();
      const { _originalId, _preview, ...fields } = draft;
      const next = { ...fields, ...tests, status: publish ? 'published' : 'draft' };
      if (JSON.stringify(next.scoring) !== JSON.stringify(initial.scoring)) {
        next.scoringMode = 'override';
        next.scoringProfileId = null;
      }
      if (publish) {
        const problems = validateChallenge(next, records, initial._originalId || '', { waves });
        if (problems.length) { showErrors(problems); return; }
      }
      await onSave(normalizeChallengeAssignment(next, waves, { allowUnassigned: !publish }), initial._originalId || '');
    } catch (error) { showErrors([error.message]); }
  };
  const changeTests = (key, mutate) => {
    try {
      const list = JSON.parse(testText[key]);
      if (!Array.isArray(list)) throw new Error();
      setTestText((value) => ({ ...value, [key]: JSON.stringify(mutate(list), null, 2) }));
      setErrors([]);
    } catch { setErrors([`${key}: correct the JSON array before using test actions.`]); }
  };
  const testList = (key) => {
    try { const tests = JSON.parse(testText[key]); return Array.isArray(tests) ? tests : []; } catch { return []; }
  };
  let preview;
  try { preview = contestantProjection(draft, language); } catch { preview = null; }
  return <FieldErrors.Provider value={inlineErrors}><section className="ch-editor" ref={editorRef}>
    <div className="ch-heading"><div><p>{wording('CHALLENGE MANAGEMENT // MOCK EDITOR', 'CHALLENGE MANAGEMENT // EDITOR')}</p><h1>{initial._originalId ? 'Edit challenge' : 'Create challenge'}</h1><span>{wording('Changes exist only in this browser session.', 'Changes are saved on the competition server.')} No code is executed.</span></div><Button onClick={onCancel}>Back to challenges</Button></div>
    <div className="ch-tabs" role="tablist" aria-label="Challenge editor">{Tabs.filter((item) => draft.phase !== 'sudden-death' || item !== 'Scoring').map((item) => <button type="button" role="tab" aria-selected={tab === item} key={item} onClick={() => setTab(item)}>{item}</button>)}</div>
    {errors.length > 0 && <div role="alert" className="ch-errors" tabIndex={-1}><strong>Please review</strong><ul>{errors.map((error, i) => <li key={`${i}-${error}`}>{error}</li>)}</ul></div>}
    <div className="ch-panel">
      {tab === 'Details' && <div className="ch-form">
        <div className="ch-grid"><Field label="Case identifier" value={draft.id} onChange={(v) => set('id', v)} /><Field label="Title" value={draft.title} onChange={(v) => set('title', v)} /><Field label="Difficulty" value={draft.difficulty} onChange={(v) => set('difficulty', v)} />
          <Select label="Competition phase" value={draft.phase || 'phase-one'} onChange={(v) => setDraft((d) => ({ ...d, phase: v, waveId: null, wave: '', tournamentStage: null }))} values={[{ value: 'phase-one', label: 'Phase One' }, { value: 'knockout', label: 'Knockout' }, { value: 'sudden-death', label: 'Sudden Death' }]} />
          {draft.phase === 'sudden-death' ? <p>Dedicated tie-breaker · no points, penalties or decay. Assigned when ADMIN starts an attempt.</p> : draft.phase === 'knockout' ? <Select label="Tournament stage" value={draft.tournamentStage ?? ''} onChange={(v) => set('tournamentStage', v === '' ? null : Number(v))} values={[{ value: '', label: 'Unassigned' }, ...TOURNAMENT_STAGES.map((stage, index) => ({ value: String(index), label: `Stage ${index + 1} · ${stage.name}` }))]} /> : <Select label="Wave assignment" value={assignment.error ? 'unresolved' : assignment.wave?.id ?? ''} onChange={(id) => {
            const wave = waves.find((item) => item.id === id);
            setDraft((d) => ({ ...d, phase: 'phase-one', waveId: wave?.id ?? null, wave: wave?.name ?? '' }));
            setErrors((previous) => previous.filter((error) => !/^Wave is required|^Wave assignment:/.test(error)));
          }} values={[...(assignment.error ? [{ value: 'unresolved', label: 'Unresolved assignment' }] : []), { value: '', label: 'Unassigned' }, ...waves.map(({ id, name }) => ({ value: id, label: name }))]} />}
        </div>
        <Field label="Problem statement" multiline value={draft.statement} onChange={(v) => set('statement', v)} /><Field label="Constraints" multiline value={draft.constraints} onChange={(v) => set('constraints', v)} />
        <h3>Examples</h3>{inlineErrors.examples && <p className="ch-field-error">{inlineErrors.examples.join(' ')}</p>}{(draft.examples || []).map((example, i) => <div className="ch-block" key={i}><strong>Example {i + 1}</strong><Field label="Input" value={example.input} onChange={(v) => listUpdate('examples', i, 'input', v)} /><Field label="Output" value={example.output} onChange={(v) => listUpdate('examples', i, 'output', v)} /><Field label="Explanation" value={example.explanation} onChange={(v) => listUpdate('examples', i, 'explanation', v)} /><Button onClick={() => set('examples', draft.examples.filter((_, index) => index !== i))}>Remove example</Button></div>)}<Button onClick={() => set('examples', [...(draft.examples || []), { input: '', output: '', explanation: '' }])}>Add example</Button>
      </div>}
      {tab === 'Function & Starter Code' && <div className="ch-form">
        {inlineErrors.parameters && <p className="ch-field-error">{inlineErrors.parameters.join(' ')}</p>}
        <div className="ch-grid"><Field label="Function name" value={fn.name} onChange={(v) => nested('function', 'name', v)} /><Select label="Return type" value={fn.returnType} values={options(TYPES)} onChange={(v) => nested('function', 'returnType', v)} /></div>
        <h3>Typed parameters</h3>{params.map((param, i) => <div className="ch-inline" key={i}><Field label={`Parameter ${i + 1}`} value={param.name} onChange={(v) => nested('function', 'parameters', params.map((p, j) => j === i ? { ...p, name: v } : p))} /><Select label="Type" value={param.type} values={options(TYPES)} onChange={(v) => nested('function', 'parameters', params.map((p, j) => j === i ? { ...p, type: v } : p))} /><Button onClick={() => nested('function', 'parameters', params.filter((_, j) => j !== i))}>Remove</Button></div>)}<Button onClick={() => nested('function', 'parameters', [...params, { name: '', type: 'integer' }])}>Add parameter</Button>
        <Select label="Reference solution language (admin only)" value={draft.reference?.language} values={LANGUAGES.map(({ id, label }) => ({ value: id, label }))} onChange={(v) => nested('reference', 'language', v)} /><Field label="Reference solution (admin only)" multiline value={draft.reference?.solution} onChange={(v) => nested('reference', 'solution', v)} />
        <Select label={wording('Starter language — templates only; execution unavailable', 'Starter language')} value={language} values={LANGUAGES.map(({ id, label }) => ({ value: id, label }))} onChange={setLanguage} /><p className="ch-note">{wording('Generated signatures are a future integration contract; this preview does not enforce protected editor regions or validate custom templates.', 'The judge calls this function. Keep the generated signature in custom templates.')}</p>
        <Field label="Starter code (editable override)" multiline value={draft.templates?.[language] ?? generated} onChange={(v) => nested('templates', language, v)} /><Button onClick={() => setDraft((d) => { const templates = { ...d.templates }; delete templates[language]; return { ...d, templates }; })}>Reset to generated template</Button>
      </div>}
      {tab === 'Test Cases' && <div className="ch-form">
        <p className="ch-note">Each test is an object: <code>{'{"args":[1],"expected":2}'}</code>. Arguments and expected values are JSON, validated against declared types.</p>
        {['publicTests', 'hiddenTests'].map((key) => <div className="ch-block" key={key}><h3>{key === 'publicTests' ? 'Public tests' : 'Hidden tests — administrator only'}</h3><Field label={`${key} JSON array (edit tests here)`} multiline value={testText[key]} onChange={(v) => setTestText((t) => ({ ...t, [key]: v }))} /><Button onClick={() => changeTests(key, (list) => [...list, { args: [], expected: null }])}>Add test</Button>{testList(key).map((_, i) => <div className="ch-inline" key={i}><span>Test {i + 1}</span><Button onClick={() => changeTests(key, (list) => [...list, copy(list[i])])}>Duplicate test {i + 1}</Button><Button onClick={() => setTestDeletion({ key, index: i })}>Delete test {i + 1}</Button></div>)}</div>)}
        <Select label="Output comparison" value={draft.comparison?.mode} values={options(['exact', 'unordered', 'numeric-tolerance'])} onChange={(v) => nested('comparison', 'mode', v)} />{draft.comparison?.mode === 'numeric-tolerance' && <Field type="number" label="Numeric tolerance" value={draft.comparison?.tolerance} onChange={(v) => nested('comparison', 'tolerance', v)} />}<p className="ch-note">Unordered comparison requires a collection return type.</p>
      </div>}
      {tab === 'Scoring' && <div className="ch-form"><p className="ch-note">Points stay at the initial value until the first accepted submission. Decay begins after that acceptance; earned points remain unchanged.{wording(' Mock preview only.', '')}</p>{inlineErrors.scoring && <p className="ch-field-error">{inlineErrors.scoring.join(' ')}</p>}<div className="ch-grid"><Field type="number" label="Initial points" value={draft.scoring?.initialPoints} onChange={(v) => nested('scoring', 'initialPoints', v)} /><Field type="number" label="Point deduction interval (minutes)" value={draft.scoring?.decayInterval === '' ? '' : draft.scoring?.decayInterval / 60} onChange={(v) => nested('scoring', 'decayInterval', v === '' ? '' : Math.round(v * 60))} /><Field type="number" label="Points deducted per interval" value={draft.scoring?.decayAmount} onChange={(v) => nested('scoring', 'decayAmount', v)} /><Field type="number" label="Minimum reward" value={draft.scoring?.minimumPoints} onChange={(v) => nested('scoring', 'minimumPoints', v)} /><Field type="number" label="Penalty per incorrect submission" value={draft.scoring?.wrongPenalty} onChange={(v) => nested('scoring', 'wrongPenalty', v)} /></div>{draft.scoring && Number.isFinite(draft.scoring.initialPoints) && Number.isFinite(draft.scoring.minimumPoints) && Number.isFinite(draft.scoring.decayAmount) && draft.scoring.decayInterval > 0 && <div className="ch-block"><strong>Point decay preview</strong><p>First accepted: {draft.scoring.initialPoints} points → after {draft.scoring.decayInterval / 60} min: {Math.max(draft.scoring.minimumPoints, draft.scoring.initialPoints - draft.scoring.decayAmount)} points → minimum: {draft.scoring.minimumPoints} points.</p></div>}</div>}
      {tab === 'Preview' && <div className="ch-form">{preview ? <><span className="ch-tag">{preview.difficulty}</span><h2>{preview.title || 'Untitled challenge'}</h2><p>{preview.statement}</p><h3>Constraints</h3><p>{preview.constraints}</p>{preview.examples.map((example, i) => <div className="ch-block" key={i}><strong>Example {i + 1}</strong><p><b>Input:</b> {example.input}</p><p><b>Output:</b> {example.output}</p><p><b>Explanation:</b> {example.explanation}</p></div>)}<Select label="Preview language" value={language} values={LANGUAGES.map(({ id, label }) => ({ value: id, label }))} onChange={setLanguage} /><pre>{preview.starterCode}</pre></> : <p>Complete a valid function definition to preview starter code.</p>}</div>}
    </div>
     <div className="ch-footer"><Button onClick={onCancel}>Cancel</Button>{initial._originalId && <Button onClick={() => onDelete?.(initial._originalId)}>Delete challenge</Button>}<Button onClick={() => save(false)}>Save draft</Button><Button primary onClick={() => save(true)}>Validate & publish</Button></div>
    {testDeletion && <ConfirmDialog title="Delete test?" description={`Remove test ${testDeletion.index + 1} from this draft?`} confirmLabel="Delete test" onClose={() => setTestDeletion(null)} onConfirm={() => { changeTests(testDeletion.key, (list) => list.filter((_, i) => i !== testDeletion.index)); setTestDeletion(null); }} />}
  </section></FieldErrors.Provider>;
}

export function Importer({ records, waves, onImport, onCancel }) {
  const [raw, setRaw] = useState('');
  const [message, setMessage] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [mode, setMode] = useState('draft');
  let entries = [];
  let parseError = '';
  if (raw.trim()) {
    try { entries = parseImport(raw, records, waves); } catch (error) { parseError = error.message; }
  }
  const valid = entries.filter((entry) => !entry.errors.length && !entry.conflict);
  const conflicts = entries.filter((entry) => entry.conflict).length;
  const invalid = entries.filter((entry) => entry.errors.length && !entry.conflict).length;
  const publicationInvalid = mode === 'published'
    ? valid.filter((entry) => validateChallenge(entry.challenge, records, '', { allowUnassigned: false, waves }).length)
    : [];
  const publishBlocked = conflicts || invalid || publicationInvalid.length;
  const load = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.json')) { setRaw(''); setMessage('Choose a JSON file.'); return; }
    try { setRaw(await file.text()); setMessage(''); } catch { setRaw(''); setMessage('Unable to read file.'); }
  };
  const download = () => {
    const template = { ...importTemplate, challenges: importTemplate.challenges.map((item) => ({ ...item, wave: '' })) };
    const url = URL.createObjectURL(new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'c-ode-challenges-v1.json';
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <section className="ch-editor">
     <div className="ch-heading"><div><p>CHALLENGE MANAGEMENT // IMPORT</p><h1>Import challenges</h1><span>Version 1 JSON only. Use an existing waveId or an unambiguous Wave name, or leave assignment blank for drafts.</span></div><Button onClick={onCancel}>Back to challenges</Button></div>
    <div className="ch-panel ch-form">
      <div className="ch-drop" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); load(event.dataTransfer.files[0]); }}><Upload size={22} /><strong>Drop JSON here or select a file</strong><input aria-label="Choose JSON file" type="file" accept=".json,application/json" onChange={(event) => load(event.target.files[0])} /></div>
        <Button onClick={download}>Download JSON template</Button>
        <p className="ch-note">Sudden Death JSON uses <code>{'"phase": "sudden-death"'}</code>, with no wave or tournamentStage assignment. Use the same function, examples, reference solution and test schema. Scoring is normalized to zero points, penalties and decay.</p>
       <Select label="Import mode" value={mode} values={[{ value: 'draft', label: 'Import as Draft' }, { value: 'published', label: 'Import & Publish' }]} onChange={setMode} />
      <Field label="Import JSON — edit to correct entries and conflicts" multiline value={raw} onChange={setRaw} />
      {(parseError || message) && <div className="ch-errors" role="alert">{parseError || message}</div>}
      {entries.length > 0 && <><p><strong>{valid.length} valid</strong> · {invalid} invalid · {conflicts} conflicting</p><div className="ch-import-list">{entries.map((entry, i) => <div className="ch-block" key={i}><strong>{typeof entry.challenge?.id === 'string' && entry.challenge.id ? entry.challenge.id : `Entry ${i + 1}`} — {typeof entry.challenge?.title === 'string' && entry.challenge.title ? entry.challenge.title : 'Untitled'}</strong><p>{entry.conflict ? 'CONFLICT — change identifier; no overwrite is permitted.' : entry.errors.length ? 'INVALID' : 'READY TO IMPORT'}</p>{entry.errors.length > 0 ? <ul>{entry.errors.map((error, j) => <li key={j}>{error}</li>)}</ul> : <p>{entry.challenge.phase === 'knockout' ? TOURNAMENT_STAGES[entry.challenge.tournamentStage]?.name ?? 'Unassigned Tournament Stage' : entry.challenge.wave || 'Unassigned Wave'}</p>}</div>)}</div></>}
    </div>
     <div className="ch-footer"><Button onClick={onCancel}>Cancel</Button><Button primary disabled={!valid.length || (mode === 'published' && publishBlocked)} onClick={() => setConfirm(true)}>{mode === 'published' ? 'Import & publish' : `Import ${valid.length} valid drafts`}</Button></div>
     {confirm && <ConfirmDialog title={mode === 'published' ? 'Import and publish challenges?' : 'Import valid drafts?'} description={mode === 'published' ? `${valid.length} challenges will be validated and published as one batch. Any invalid, conflicting, or unassigned record blocks the import.` : `${valid.length} valid challenges will be added as drafts. Invalid and conflicting entries will be skipped; no records are overwritten.`} confirmLabel={mode === 'published' ? 'Import & publish' : 'Import drafts'} onClose={() => setConfirm(false)} onConfirm={() => { onImport(valid.map((entry) => entry.challenge), mode); setConfirm(false); }} />}
  </section>;
}

export function WaveEditor({ wave, onClose, onSave, onDelete }) {
  const [name, setName] = useState(wave?.name || '');
  const [error, setError] = useState('');
  return <Modal title={wave?.id ? 'Edit wave' : 'New wave'} onClose={onClose}><div className="adm-modal__body">
    <Field label="Wave name" value={name} onChange={setName} />{error && <p role="alert">{error}</p>}
  </div><footer><Button onClick={onClose}>Cancel</Button>{wave?.id && <Button onClick={() => onDelete?.(wave.id)}>Delete wave</Button>}<Button primary onClick={async () => { try { await onSave(name); } catch (err) { setError(err.message); } }}>Save wave</Button></footer></Modal>;
}

export default function ChallengesManagement({ adapter, competitionAdapter }) {
  const [records, setRecords] = useState(() => adapter.list());
  const [editor, setEditor] = useState(null);
  const [importing, setImporting] = useState(false);
  const [query, setQuery] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [notice, setNotice] = useState('');
  const [noticeTone, setNoticeTone] = useState('success');
  const [collapsed, setCollapsed] = useState({});
  const [waveInput, setWaveInput] = useState(null);
  const [waveVersion, setWaveVersion] = useState(0);
  const closeWaveDialog = useCallback(() => setWaveInput(null), []);
  const waves = competitionAdapter.snapshot().waves;
  void waveVersion;
  useEffect(() => {
    if (!notice) return undefined;
    const timeout = setTimeout(() => setNotice(''), 3500);
    return () => clearTimeout(timeout);
  }, [notice]);
  const refresh = () => setRecords(adapter.list());
  const refreshWaves = () => { setWaveVersion((value) => value + 1); refresh(); };
  const runAction = (fn) => { try { fn(); refreshWaves(); setConfirm(null); setNoticeTone('success'); setNotice('Mock changes saved for this session.'); } catch (error) { setConfirm(null); setNoticeTone('error'); setNotice(error.message); } };
  const rows = records.filter((item) => `${item.id} ${item.title} ${item.wave}`.toLowerCase().includes(query.toLowerCase()));
  const save = (challenge, originalId) => {
    adapter.save(challenge, originalId);
    refresh(); setEditor(null); setNoticeTone('success'); setNotice(`Challenge ${challenge.id} saved as ${challenge.status}.`);
  };
  const action = (kind, challenge) => {
    if (kind === 'edit') { setEditor({ ...copy(challenge), _originalId: challenge.id }); return; }
    if (kind === 'duplicate') {
      const duplicate = copy(challenge); let id = `${challenge.id}-copy`; let number = 2;
      while (records.some((item) => item.id.toLowerCase() === id.toLowerCase())) id = `${challenge.id}-copy-${number++}`;
      setEditor({ ...duplicate, id, title: `${duplicate.title} (copy)`, status: 'draft' }); return;
    }
    setConfirm({ kind, challenge });
  };
  if (editor) return <Editor initial={editor} records={records} waves={waves} onCancel={() => setEditor(null)} onSave={save} />;
  if (importing) return <Importer records={records} waves={waves} onCancel={() => setImporting(false)} onImport={(items, status) => runAction(() => { adapter.importChallenges(items, status); setImporting(false); })} />;
  const phaseOne = (item) => item.phase !== 'knockout';
  const belongsTo = (item, wave) => phaseOne(item) && resolveWave(item, waves).wave?.id === wave?.id;
  const sections = [...[...waves, null].map((wave) => ({ wave, items: rows.filter((item) => belongsTo(item, wave)), count: records.filter((item) => belongsTo(item, wave)).length })), { wave: null, knockout: true, items: rows.filter((item) => !phaseOne(item)), count: records.filter((item) => !phaseOne(item)).length }];
  return <section className="ch-page">
    <div className="ch-heading"><div><p>ADMINISTRATION // CONTENT</p><h1>Challenges Management</h1><span>Challenges, scoring and waves · session-only mock preview</span></div><div className="ch-inline"><Button primary onClick={() => setEditor(emptyChallenge())}><FilePlus2 size={15} /> New challenge</Button><Button onClick={() => setImporting(true)}><Upload size={15} /> Import JSON</Button><Button onClick={() => setWaveInput({ name: '' })}>New Wave</Button></div></div>
    <Toast message={notice} tone={noticeTone} onDismiss={() => setNotice('')} />
    <div className="ch-filters"><SearchField label="Search challenges" value={query} onChange={setQuery} placeholder="Search ID, title or wave" /></div>
    {sections.filter(({ wave, count }) => wave || count).map(({ wave, items, count, knockout }, index) => {
      const key = wave?.id || (knockout ? 'knockout' : 'unassigned');
      const expanded = !collapsed[key];
      return <section className="ch-wave" key={key} aria-label={wave?.name || (knockout ? 'Knockout' : 'Unassigned')}>
        <div className="ch-wave-header">
          <button type="button" className="ch-wave-toggle" aria-expanded={expanded} aria-controls={`wave-content-${key}`} onClick={() => setCollapsed((old) => ({ ...old, [key]: !old[key] }))}>
            <span className="ch-wave-chevron"><ChevronDown size={17} /></span>
            <span className="ch-wave-heading"><strong>{wave?.name || (knockout ? 'Knockout' : 'Unassigned')}</strong><small>{count} {count === 1 ? 'challenge' : 'challenges'}</small></span>
          </button>
          {wave && <><span className={`ch-wave-status ${wave.unlocked ? 'is-unlocked' : 'is-locked'}`}>{wave.unlocked ? <UnlockKeyhole size={13} /> : <LockKeyhole size={13} />}{wave.unlocked ? 'Unlocked' : 'Locked'}</span>
            <div className="ch-wave-actions"><Button onClick={() => setWaveInput({ id: wave.id, name: wave.name })}>Edit</Button>{!wave.unlocked && <Button onClick={() => setConfirm({ title: 'Unlock wave?', description: 'Unlocking is simulated and does not start point decay. It is available during Phase One.', label: 'Unlock wave', run: () => competitionAdapter.unlockWave(wave.id) })}>Unlock</Button>}
              <details className="ch-menu ch-wave-menu"><summary aria-label={`More actions for wave ${wave.name}`}><MoreHorizontal size={17} /></summary><div><button type="button" disabled={index === 0} onClick={() => runAction(() => competitionAdapter.moveWave(wave.id, -1))}>Move up</button><button type="button" disabled={index === waves.length - 1} onClick={() => runAction(() => competitionAdapter.moveWave(wave.id, 1))}>Move down</button><button type="button" disabled={count > 0} onClick={() => setConfirm({ title: 'Delete empty wave?', description: 'This removes the empty mock wave.', label: 'Delete wave', run: () => competitionAdapter.removeWave(wave.id, adapter.list()) })}>Delete</button></div></details>
            </div></>}
        </div>
        <div className="ch-table" id={`wave-content-${key}`} hidden={!expanded}><table><thead><tr><th>Identifier</th><th>Title</th><th>Difficulty</th><th>Initial points</th><th>Status</th><th>Actions</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td className="ch-case-id">{item.id}</td><td className="ch-case-title">{item.title || 'Untitled'}{knockout && <small> · {TOURNAMENT_STAGES[item.tournamentStage]?.name || 'Unassigned stage'}</small>}{!wave && !knockout && item.wave && <small> · original wave: {item.wave}</small>}</td><td><span className="ch-difficulty" data-difficulty={String(item.difficulty || '').toLowerCase()}>{item.difficulty}</span></td><td className="ch-points">{item.scoring?.initialPoints ?? '—'} <small>PTS</small></td><td><span className="ch-publication" data-status={item.status}>{item.status}</span></td><td><div className="ch-inline"><Button onClick={() => action('edit', item)}>Edit</Button><details className="ch-menu"><summary aria-label={`More actions for ${item.id}`}><MoreHorizontal size={17} /></summary><div>{['duplicate', 'archive', 'delete'].map((kind) => <button type="button" key={kind} onClick={() => action(kind, item)}>{kind}</button>)}</div></details></div></td></tr>)}</tbody></table>{!items.length && <p className="ch-empty">{query ? 'No matching challenges.' : 'No challenges in this group.'}</p>}</div>
      </section>;
    })}
     {waveInput && <WaveEditor wave={waveInput} onClose={closeWaveDialog} onDelete={(id) => setConfirm({ title: 'Delete wave?', description: 'Only an empty wave can be deleted. Its challenges must be removed or reassigned first.', label: 'Delete wave', run: () => { competitionAdapter.removeWave(id, adapter.list()); setWaveInput(null); } })} onSave={(name) => { if (waveInput.id) competitionAdapter.renameWave(waveInput.id, name, adapter); else competitionAdapter.addWave(name); setWaveInput(null); setNoticeTone('success'); setNotice('Wave saved in this mock session.'); refreshWaves(); }} />}
    {confirm && <ConfirmDialog title={confirm.title || `${confirm.kind === 'delete' ? 'Delete' : 'Archive'} challenge?`} description={confirm.description || `${confirm.challenge.id} will be ${confirm.kind === 'delete' ? 'removed from this mock session' : 'archived in this mock session'}.`} confirmLabel={confirm.label || (confirm.kind === 'delete' ? 'Delete challenge' : 'Archive challenge')} onClose={() => setConfirm(null)} onConfirm={() => runAction(confirm.run || (() => { if (confirm.kind === 'delete') adapter.remove(confirm.challenge.id); else adapter.save({ ...confirm.challenge, status: 'archived' }, confirm.challenge.id); }))} />}
  </section>;
}
