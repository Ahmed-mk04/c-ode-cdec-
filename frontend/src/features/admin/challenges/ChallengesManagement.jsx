import { useMemo, useState } from 'react';
import { BookOpen, FilePlus2, Layers, Upload } from 'lucide-react';
import { ConfirmDialog, DataTable, FilterSelect, Pagination, SearchField, StatCard } from '../AdminUI';
import { contestantProjection, emptyChallenge, importTemplate, parseImport, validateChallenge } from './challengeModel';
import { generateStarter, LANGUAGES, TYPES } from './languages';
import './challenges.css';

const copy = (value) => structuredClone(value);
const options = (values) => values.map((value) => ({ value, label: value }));
const Field = ({ label, value, onChange, multiline = false, type = 'text' }) => <label className="ch-field"><span>{label}</span>{multiline ? <textarea value={value ?? ''} onChange={(event) => onChange(event.target.value)} /> : <input type={type} value={value ?? ''} onChange={(event) => onChange(type === 'number' ? (event.target.value === '' ? '' : Number(event.target.value)) : event.target.value)} />}</label>;
const Select = ({ label, value, onChange, values }) => <label className="ch-field"><span>{label}</span><select value={value ?? ''} onChange={(event) => onChange(event.target.value)}>{values.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>;
const Button = ({ children, onClick, primary = false, disabled = false }) => <button type="button" disabled={disabled} className={`adm-button${primary ? ' adm-button--primary' : ''}`} onClick={onClick}>{children}</button>;
const Tabs = ['Details', 'Function & Starter Code', 'Test Cases', 'Scoring', 'Preview'];

function Editor({ initial, records, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => copy(initial));
  const [tab, setTab] = useState(initial._preview ? 'Preview' : Tabs[0]);
  const [language, setLanguage] = useState('python');
  const [errors, setErrors] = useState([]);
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
  const save = (publish) => {
    try {
      const tests = parsedTests();
      const { _originalId, _preview, ...fields } = draft;
      const next = { ...fields, ...tests, status: publish ? 'published' : 'draft' };
      if (publish) {
        const problems = validateChallenge(next, records, initial._originalId || '');
        if (problems.length) { setErrors(problems); return; }
      }
      onSave(next, initial._originalId || '');
    } catch (error) { setErrors([error.message]); }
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
  return <section className="ch-editor">
    <div className="ch-heading"><div><p>CHALLENGE MANAGEMENT // MOCK EDITOR</p><h1>{initial._originalId ? 'Edit challenge' : 'Create challenge'}</h1><span>Changes exist only in this browser session. No code is executed.</span></div><Button onClick={onCancel}>Back to challenges</Button></div>
    <div className="ch-tabs" role="tablist" aria-label="Challenge editor">{Tabs.map((item) => <button type="button" role="tab" aria-selected={tab === item} key={item} onClick={() => setTab(item)}>{item}</button>)}</div>
    {errors.length > 0 && <div role="alert" className="ch-errors"><strong>Please review</strong><ul>{errors.map((error, i) => <li key={`${i}-${error}`}>{error}</li>)}</ul></div>}
    <div className="ch-panel">
      {tab === 'Details' && <div className="ch-form">
        <div className="ch-grid"><Field label="Case identifier" value={draft.id} onChange={(v) => set('id', v)} /><Field label="Title" value={draft.title} onChange={(v) => set('title', v)} /><Field label="Difficulty (configurable)" value={draft.difficulty} onChange={(v) => set('difficulty', v)} /><Field label="Wave assignment" value={draft.wave} onChange={(v) => set('wave', v)} /></div>
        <Field label="Problem statement" multiline value={draft.statement} onChange={(v) => set('statement', v)} /><Field label="Constraints" multiline value={draft.constraints} onChange={(v) => set('constraints', v)} />
        <h3>Examples</h3>{(draft.examples || []).map((example, i) => <div className="ch-block" key={i}><strong>Example {i + 1}</strong><Field label="Input" value={example.input} onChange={(v) => listUpdate('examples', i, 'input', v)} /><Field label="Output" value={example.output} onChange={(v) => listUpdate('examples', i, 'output', v)} /><Field label="Explanation" value={example.explanation} onChange={(v) => listUpdate('examples', i, 'explanation', v)} /><Button onClick={() => set('examples', draft.examples.filter((_, index) => index !== i))}>Remove example</Button></div>)}<Button onClick={() => set('examples', [...(draft.examples || []), { input: '', output: '', explanation: '' }])}>Add example</Button>
      </div>}
      {tab === 'Function & Starter Code' && <div className="ch-form">
        <div className="ch-grid"><Field label="Function name" value={fn.name} onChange={(v) => nested('function', 'name', v)} /><Select label="Return type" value={fn.returnType} values={options(TYPES)} onChange={(v) => nested('function', 'returnType', v)} /></div>
        <h3>Typed parameters</h3>{params.map((param, i) => <div className="ch-inline" key={i}><Field label={`Parameter ${i + 1}`} value={param.name} onChange={(v) => nested('function', 'parameters', params.map((p, j) => j === i ? { ...p, name: v } : p))} /><Select label="Type" value={param.type} values={options(TYPES)} onChange={(v) => nested('function', 'parameters', params.map((p, j) => j === i ? { ...p, type: v } : p))} /><Button onClick={() => nested('function', 'parameters', params.filter((_, j) => j !== i))}>Remove</Button></div>)}<Button onClick={() => nested('function', 'parameters', [...params, { name: '', type: 'integer' }])}>Add parameter</Button>
        <Select label="Reference solution language (admin only)" value={draft.reference?.language} values={LANGUAGES.map(({ id, label }) => ({ value: id, label }))} onChange={(v) => nested('reference', 'language', v)} /><Field label="Reference solution (admin only)" multiline value={draft.reference?.solution} onChange={(v) => nested('reference', 'solution', v)} />
        <Select label="Starter language — templates only; execution unavailable" value={language} values={LANGUAGES.map(({ id, label }) => ({ value: id, label }))} onChange={setLanguage} /><p className="ch-note">Generated signatures are a future integration contract; this preview does not enforce protected editor regions or validate custom templates.</p>
        <Field label="Starter code (editable override)" multiline value={draft.templates?.[language] ?? generated} onChange={(v) => nested('templates', language, v)} /><Button onClick={() => setDraft((d) => { const templates = { ...d.templates }; delete templates[language]; return { ...d, templates }; })}>Reset to generated template</Button>
      </div>}
      {tab === 'Test Cases' && <div className="ch-form">
        <p className="ch-note">Each test is an object: <code>{'{"args":[1],"expected":2}'}</code>. Arguments and expected values are JSON, validated against declared types.</p>
        {['publicTests', 'hiddenTests'].map((key) => <div className="ch-block" key={key}><h3>{key === 'publicTests' ? 'Public tests' : 'Hidden tests — administrator only'}</h3><Field label={`${key} JSON array (edit tests here)`} multiline value={testText[key]} onChange={(v) => setTestText((t) => ({ ...t, [key]: v }))} /><Button onClick={() => changeTests(key, (list) => [...list, { args: [], expected: null }])}>Add test</Button>{testList(key).map((_, i) => <div className="ch-inline" key={i}><span>Test {i + 1}</span><Button onClick={() => changeTests(key, (list) => [...list, copy(list[i])])}>Duplicate test {i + 1}</Button><Button onClick={() => setTestDeletion({ key, index: i })}>Delete test {i + 1}</Button></div>)}</div>)}
        <Select label="Output comparison" value={draft.comparison?.mode} values={options(['exact', 'unordered', 'numeric-tolerance'])} onChange={(v) => nested('comparison', 'mode', v)} />{draft.comparison?.mode === 'numeric-tolerance' && <Field type="number" label="Numeric tolerance" value={draft.comparison?.tolerance} onChange={(v) => nested('comparison', 'tolerance', v)} />}<p className="ch-note">Unordered comparison requires collection types, which are not yet supported.</p>
      </div>}
      {tab === 'Scoring' && <div className="ch-form"><p className="ch-note">Global decay begins only after the first accepted submission; this preview does not calculate or award scores.</p><div className="ch-grid">{[['initialPoints', 'Initial points'], ['decayInterval', 'Decay interval (seconds)'], ['decayAmount', 'Decay amount'], ['minimumPoints', 'Minimum points'], ['wrongPenalty', 'Wrong submission penalty']].map(([key, label]) => <Field key={key} type="number" label={label} value={draft.scoring?.[key]} onChange={(v) => nested('scoring', key, v)} />)}</div></div>}
      {tab === 'Preview' && <div className="ch-form">{preview ? <><span className="ch-tag">{preview.difficulty}</span><h2>{preview.title || 'Untitled challenge'}</h2><p>{preview.statement}</p><h3>Constraints</h3><p>{preview.constraints}</p>{preview.examples.map((example, i) => <div className="ch-block" key={i}><strong>Example {i + 1}</strong><p><b>Input:</b> {example.input}</p><p><b>Output:</b> {example.output}</p><p><b>Explanation:</b> {example.explanation}</p></div>)}<Select label="Preview language" value={language} values={LANGUAGES.map(({ id, label }) => ({ value: id, label }))} onChange={setLanguage} /><pre>{preview.starterCode}</pre></> : <p>Complete a valid function definition to preview starter code.</p>}</div>}
    </div>
    <div className="ch-footer"><Button onClick={onCancel}>Cancel</Button><Button onClick={() => save(false)}>Save draft</Button><Button primary onClick={() => save(true)}>Validate & publish</Button></div>
    {testDeletion && <ConfirmDialog title="Delete test?" description={`Remove test ${testDeletion.index + 1} from this draft?`} confirmLabel="Delete test" onClose={() => setTestDeletion(null)} onConfirm={() => { changeTests(testDeletion.key, (list) => list.filter((_, i) => i !== testDeletion.index)); setTestDeletion(null); }} />}
  </section>;
}

function Importer({ records, onImport, onCancel }) {
  const [raw, setRaw] = useState('');
  const [message, setMessage] = useState('');
  const [confirm, setConfirm] = useState(false);
  let entries = [];
  let parseError = '';
  if (raw.trim()) {
    try { entries = parseImport(raw, records); } catch (error) { parseError = error.message; }
  }
  const valid = entries.filter((entry) => !entry.errors.length && !entry.conflict);
  const conflicts = entries.filter((entry) => entry.conflict).length;
  const invalid = entries.filter((entry) => entry.errors.length && !entry.conflict).length;
  const load = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.json')) { setRaw(''); setMessage('Choose a JSON file.'); return; }
    try { setRaw(await file.text()); setMessage(''); } catch { setRaw(''); setMessage('Unable to read file.'); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(importTemplate, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'c-ode-challenges-v1.json';
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <section className="ch-editor">
    <div className="ch-heading"><div><p>CHALLENGE MANAGEMENT // IMPORT</p><h1>Import challenges</h1><span>Version 1 JSON only. Nothing is overwritten; imported records remain drafts.</span></div><Button onClick={onCancel}>Back to challenges</Button></div>
    <div className="ch-panel ch-form">
      <div className="ch-drop" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); load(event.dataTransfer.files[0]); }}><Upload size={22} /><strong>Drop JSON here or select a file</strong><input aria-label="Choose JSON file" type="file" accept=".json,application/json" onChange={(event) => load(event.target.files[0])} /></div>
      <Button onClick={download}>Download JSON template</Button>
      <Field label="Import JSON — edit to correct entries and conflicts" multiline value={raw} onChange={setRaw} />
      {(parseError || message) && <div className="ch-errors" role="alert">{parseError || message}</div>}
      {entries.length > 0 && <><p><strong>{valid.length} valid</strong> · {invalid} invalid · {conflicts} conflicting</p><div className="ch-import-list">{entries.map((entry, i) => <div className="ch-block" key={i}><strong>{typeof entry.challenge?.id === 'string' && entry.challenge.id ? entry.challenge.id : `Entry ${i + 1}`} — {typeof entry.challenge?.title === 'string' && entry.challenge.title ? entry.challenge.title : 'Untitled'}</strong><p>{entry.conflict ? 'CONFLICT — change identifier; no overwrite is permitted.' : entry.errors.length ? 'INVALID' : 'READY TO IMPORT'}</p>{entry.errors.length > 0 && <ul>{entry.errors.map((error, j) => <li key={j}>{error}</li>)}</ul>}</div>)}</div></>}
    </div>
    <div className="ch-footer"><Button onClick={onCancel}>Cancel</Button><Button primary disabled={!valid.length} onClick={() => setConfirm(true)}>Import {valid.length} valid drafts</Button></div>
    {confirm && <ConfirmDialog title="Import valid drafts?" description={`${valid.length} valid challenges will be added as drafts. Invalid and conflicting entries will be skipped; no records are overwritten.`} confirmLabel="Import drafts" onClose={() => setConfirm(false)} onConfirm={() => { onImport(valid.map((entry) => entry.challenge)); setConfirm(false); }} />}
  </section>;
}

export default function ChallengesManagement({ adapter }) {
  const [records, setRecords] = useState(() => adapter.list());
  const [editor, setEditor] = useState(null);
  const [importing, setImporting] = useState(false);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [wave, setWave] = useState('all');
  const [sort, setSort] = useState('id');
  const [page, setPage] = useState(1);
  const [confirm, setConfirm] = useState(null);
  const [notice, setNotice] = useState('');
  const refresh = () => setRecords(adapter.list());
  const rows = useMemo(() => {
    const value = (item) => sort === 'initial points' ? item.scoring?.initialPoints
      : sort === 'public tests' ? item.publicTests?.length
        : sort === 'hidden tests' ? item.hiddenTests?.length : item[sort];
    return records.filter((item) => `${item.id} ${item.title} ${item.wave}`.toLowerCase().includes(query.toLowerCase()) && (status === 'all' || item.status === status) && (difficulty === 'all' || item.difficulty === difficulty) && (wave === 'all' || item.wave === wave)).sort((a, b) => String(value(a) ?? '').localeCompare(String(value(b) ?? ''), undefined, { numeric: true }));
  }, [records, query, status, difficulty, wave, sort]);
  const pageCount = Math.max(1, Math.ceil(rows.length / 8));
  const current = Math.min(page, pageCount);
  const save = (challenge, originalId) => {
    adapter.save(challenge, originalId);
    refresh(); setEditor(null); setNotice(`Challenge ${challenge.id} saved as ${challenge.status}.`);
  };
  const action = (kind, challenge) => {
    if (kind === 'edit' || kind === 'preview') { setEditor({ ...copy(challenge), _originalId: challenge.id, _preview: kind === 'preview' }); return; }
    if (kind === 'duplicate') {
      const duplicate = copy(challenge); let id = `${challenge.id}-copy`; let number = 2;
      while (records.some((item) => item.id.toLowerCase() === id.toLowerCase())) id = `${challenge.id}-copy-${number++}`;
      setEditor({ ...duplicate, id, title: `${duplicate.title} (copy)`, status: 'draft' }); return;
    }
    setConfirm({ kind, challenge });
  };
  if (editor) return <Editor initial={editor} records={records} onCancel={() => setEditor(null)} onSave={save} />;
  if (importing) return <Importer records={records} onCancel={() => setImporting(false)} onImport={(items) => { items.forEach((item) => adapter.save({ ...item, status: 'draft' })); refresh(); setImporting(false); setNotice(`${items.length} drafts imported. No records were overwritten.`); }} />;
  const columns = [
    ...[['id', 'ID'], ['title', 'Title'], ['difficulty', 'Difficulty'], ['wave', 'Wave'], ['points', 'Initial points'], ['tests', 'Public / hidden'], ['status', 'Status']].map(([key, label]) => ({ key, label, render: (row) => key === 'points' ? row.scoring?.initialPoints : key === 'tests' ? `${row.publicTests?.length || 0} / ${row.hiddenTests?.length || 0}` : row[key] })),
    { key: 'actions', label: 'Actions', render: (row) => <div className="ch-actions">{['edit', 'preview', 'duplicate', 'archive', 'delete'].map((kind) => <button type="button" key={kind} onClick={() => action(kind, row)}>{kind}</button>)}</div> },
  ];
  return <section className="ch-page">
    <div className="ch-heading"><div><p>ADMINISTRATION // CONTENT</p><h1>Challenges Management</h1><span>Manage challenge drafts, tests and starter templates. Preview data is simulated.</span></div><div className="ch-inline"><Button onClick={() => setImporting(true)}><Upload size={15} /> Import JSON</Button><Button primary onClick={() => setEditor(emptyChallenge())}><FilePlus2 size={15} /> New challenge</Button></div></div>
    {notice && <div role="status" className="ch-notice">{notice}<button type="button" onClick={() => setNotice('')}>Dismiss</button></div>}
    <div className="ch-stats"><StatCard label="TOTAL CHALLENGES" value={records.length} detail="All mock records" icon={BookOpen} /><StatCard label="DRAFTS" value={records.filter((r) => r.status === 'draft').length} detail="Not published" icon={FilePlus2} /><StatCard label="PUBLISHED" value={records.filter((r) => r.status === 'published').length} detail="Preview status only" icon={Layers} /></div>
    <div className="ch-panel"><div className="ch-filters"><SearchField label="Search challenges" value={query} onChange={(v) => { setQuery(v); setPage(1); }} placeholder="Search ID, title or wave" /><FilterSelect label="Filter status" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[{ value: 'all', label: 'All statuses' }, ...options(['draft', 'published', 'archived'])]} /><FilterSelect label="Filter difficulty" value={difficulty} onChange={(v) => { setDifficulty(v); setPage(1); }} options={[{ value: 'all', label: 'All difficulties' }, ...options([...new Set(records.map((r) => r.difficulty).filter(Boolean))])]} /><FilterSelect label="Filter wave" value={wave} onChange={(v) => { setWave(v); setPage(1); }} options={[{ value: 'all', label: 'All waves' }, ...options([...new Set(records.map((r) => r.wave).filter(Boolean))])]} /><FilterSelect label="Sort challenges" value={sort} onChange={setSort} options={options(['id', 'title', 'difficulty', 'wave', 'initial points', 'public tests', 'hidden tests', 'status'])} /></div>
      <DataTable columns={columns} rows={rows.slice((current - 1) * 8, current * 8)} emptyMessage="Create a challenge or import a JSON file to begin." /><Pagination page={current} pageCount={pageCount} total={rows.length} from={(current - 1) * 8 + 1} to={Math.min(current * 8, rows.length)} onChange={setPage} />
    </div>
    {confirm && <ConfirmDialog title={`${confirm.kind === 'delete' ? 'Delete' : 'Archive'} challenge?`} description={`${confirm.challenge.id} will be ${confirm.kind === 'delete' ? 'removed from this mock session' : 'archived in this mock session'}.`} confirmLabel={confirm.kind === 'delete' ? 'Delete challenge' : 'Archive challenge'} onClose={() => setConfirm(null)} onConfirm={() => { if (confirm.kind === 'delete') adapter.remove(confirm.challenge.id); else adapter.save({ ...confirm.challenge, status: 'archived' }, confirm.challenge.id); refresh(); setConfirm(null); }} />}
  </section>;
}
