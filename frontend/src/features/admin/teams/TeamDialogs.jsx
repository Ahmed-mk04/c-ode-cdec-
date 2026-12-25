import { useState } from 'react';
import { Check, Copy, Eye, EyeOff, KeyRound, Monitor, Printer, RefreshCw, ShieldCheck, Upload, Users } from 'lucide-react';
import { Modal, StatusBadge } from '../AdminUI';
import { generateMockPassword, validateTeam } from './mockTeamsAdapter';
import { LIVE, wording } from '../../../live/mode.js';

export function TeamEmblem({ team, large = false }) {
  const initials = (team.name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase() || 'TM';
  return team.emblem ? <img className={`tr-emblem${large ? ' tr-emblem--large' : ''}`} src={team.emblem} alt="" /> : <span className={`tr-emblem tr-emblem--initials${large ? ' tr-emblem--large' : ''}`} aria-hidden="true">{initials}</span>;
}

function TextField({ id, label, value, onChange, error, placeholder, required = true, readOnly = false }) {
  return <label className="tr-field" htmlFor={id}><span>{label}{required && <b> *</b>}</span><input id={id} value={value} onChange={(event) => onChange?.(event.target.value)} placeholder={placeholder} required={required} readOnly={readOnly} aria-invalid={!!error || undefined} aria-describedby={error ? `${id}-error` : undefined} />{error && <small id={`${id}-error`} role="alert">{error}</small>}</label>;
}

function PasswordField({ value, onChange, error, id = 'tr-password' }) {
  const [visible, setVisible] = useState(false);
  const [generationError, setGenerationError] = useState('');
  return <div className="tr-field"><label htmlFor={id}>DEDICATED PASSWORD <b>*</b></label><div className="tr-password"><input id={id} type={visible ? 'text' : 'password'} autoComplete="new-password" value={value} onChange={(event) => onChange(event.target.value)} required aria-invalid={!!error || undefined} aria-describedby={error ? `${id}-error` : undefined} /><button type="button" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>{error && <small id={`${id}-error`} role="alert">{error}</small>}{generationError && <small role="alert">{generationError}</small>}<button type="button" className="tr-link-button" onClick={() => { try { onChange(generateMockPassword(LIVE ? '' : undefined)); setGenerationError(''); } catch (err) { setGenerationError(err.message); } }}><RefreshCw size={14} />{wording(' Generate fictional password', ' Generate password')}</button></div>;
}

export function TeamForm({ team, nextId, teams, onClose, onSave, onAction }) {
  const editing = Boolean(team);
  const [fields, setFields] = useState(() => ({ name: team?.name || '', members: team ? [...team.members] : ['', ''], workstation: team?.workstation || '', emblem: team?.emblem || '', account: team?.account || 'Enabled', musicMuted: Boolean(team?.musicMuted), password: '' }));
  const [errors, setErrors] = useState({});
  const [fileError, setFileError] = useState('');
  const set = (field, value) => setFields((current) => ({ ...current, [field]: value }));
  const setMember = (index, value) => setFields((current) => ({ ...current, members: current.members.map((item, i) => i === index ? value : item) }));
  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = validateTeam(fields, teams, team?.id, { passwordRequired: !editing });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    try { await onSave(fields); } catch (error) { setErrors(error.fields || { form: error.message }); }
  };
  const upload = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) { setFileError('Use a PNG, JPEG or WebP image up to 2 MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => { set('emblem', reader.result); setFileError(''); };
    reader.onerror = () => setFileError('Could not read this image.');
    reader.readAsDataURL(file);
  };
  return <Modal title={editing ? 'Edit team information' : 'Add team'} onClose={onClose}>
    <form onSubmit={submit} noValidate>
      <div className="adm-modal__body tr-form">
        <p className="tr-modal-intro">ADMINISTRATOR-MANAGED ACCOUNT <span>·</span> {wording('FICTIONAL PREVIEW', 'OFFICIAL ACCOUNT')}</p>
        <div className="tr-emblem-picker"><TeamEmblem team={fields} large /><div><strong>Team emblem</strong><small>PNG, JPEG or WebP · up to 2 MB. Initials are used by default.</small><label className="tr-upload"><Upload size={14} /> Upload emblem<input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} /></label>{fields.emblem && <button type="button" className="tr-link-button" onClick={() => set('emblem', '')}>Use initials</button>}{fileError && <small role="alert" className="tr-error">{fileError}</small>}</div></div>
        <div className="tr-form-grid">
          <TextField id="tr-id" label="TEAM IDENTIFIER" value={team?.id || nextId} required={false} readOnly />
          <TextField id="tr-name" label="TEAM NAME" value={fields.name} onChange={(value) => set('name', value)} error={errors.name} placeholder="Enter team name" />
          <TextField id="tr-member-1" label="OPERATIVE 01 · FULL NAME" value={fields.members[0]} onChange={(value) => setMember(0, value)} error={errors.member1} placeholder="First member" />
          <TextField id="tr-member-2" label="OPERATIVE 02 · FULL NAME" value={fields.members[1]} onChange={(value) => setMember(1, value)} error={errors.member2} placeholder="Second member" />
          <TextField id="tr-workstation" label="ASSIGNED COMPUTER" value={fields.workstation} onChange={(value) => set('workstation', value)} error={errors.workstation} placeholder="e.g. PC-08" />
          {editing ? <div className="tr-field"><span>ACCOUNT STATUS</span><div className="tr-readonly">{fields.account} · manage via actions</div></div> : <label className="tr-field" htmlFor="tr-account"><span>ACCOUNT STATUS</span><select id="tr-account" value={fields.account} onChange={(event) => set('account', event.target.value)}><option>Enabled</option><option>Disabled</option></select></label>}
        </div>
        {errors.members && <p className="tr-error" role="alert">{errors.members}</p>}
        {errors.account && <p className="tr-error" role="alert">{errors.account}</p>}
        {editing ? <><div className="tr-session-controls"><strong>Session &amp; audio{wording(' · simulated', '')}</strong><p>{wording('One active session per team is required; enforcement needs a backend. Music control is a mock setting and does not affect devices.', 'One active session per team. The music setting applies to this team only.')}</p><label><input type="checkbox" checked={fields.musicMuted} onChange={(event) => set('musicMuted', event.target.checked)} /> Mute team music{wording(' (mock)', '')}</label><div><button type="button" className="adm-button" onClick={() => onAction('reset', team)}>Reset password</button><button type="button" className="adm-button" onClick={() => onAction('terminate', team)}>Disconnect session</button></div><small>Reset or disconnect opens a separate confirmation. Unsaved form edits will not be applied.</small></div></> : <><PasswordField value={fields.password} onChange={(value) => set('password', value)} error={errors.password} /><p className="tr-form-note">{wording('Fictional credential only. The password is shown once after issuance and is not stored by this preview.', 'The password is shown once after issuance and cannot be retrieved later.')}</p></>}
        {errors.form && <p className="tr-error" role="alert">{errors.form}</p>}
      </div>
      <footer><button className="adm-button" type="button" onClick={onClose}>Cancel</button><button className="adm-button adm-button--primary" type="submit">{editing ? 'Save changes' : 'Create team'}</button></footer>
    </form>
  </Modal>;
}

export function TeamDetails({ team, onClose, onAction }) {
  return <Modal title="Team dossier" onClose={onClose} variant="drawer">
    <div className="tr-drawer">
      <div className="tr-dossier-identity"><TeamEmblem team={team} large /><div><small>CLASSIFIED TEAM RECORD · {team.id}</small><h2>{team.name}</h2><StatusBadge tone={team.account === 'Enabled' ? 'success' : 'danger'}>{team.account}</StatusBadge></div></div>
      <div className="tr-detail-section"><h3><Users size={16} /> TEAM PERSONNEL</h3><div className="tr-detail-grid"><div><small>OPERATIVE 01</small><strong>{team.members[0]}</strong></div><div><small>OPERATIVE 02</small><strong>{team.members[1]}</strong></div><div><small>WORKSTATION</small><strong>{team.workstation}</strong></div><div><small>CONNECTION</small><strong>{team.connection}</strong></div><div><small>COMPETITION</small><strong>{team.competition}</strong></div><div><small>CREDENTIALS</small><strong>{team.distributed ? 'Distributed' : 'Distribution pending'}</strong></div></div></div>
      <div className="tr-detail-section"><h3><ShieldCheck size={16} /> OFFICIAL RECORD <span>READ ONLY</span></h3><div className="tr-detail-grid tr-detail-grid--three">{[['GLOBAL RANK', team.rank == null ? '—' : `#${team.rank}`], ['OFFICIAL POINTS', team.points.toLocaleString('en-US')], ['SOLVED', team.solved], ['SUBMISSIONS', team.submissions], ['TOURNAMENT SEED', team.seed == null ? '—' : `#${team.seed}`], ['MATCH STATUS', team.matchStatus]].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div></div>
      <div className="tr-detail-section"><h3><Monitor size={16} /> SESSION CONTEXT <span>{wording('MOCK', 'LIVE')}</span></h3><p>Session: {team.session.state} · Connected: {team.session.connectedAt || 'Not available'} · Disconnected: {team.session.disconnectedAt || 'Not available'}</p><p>{wording('Single active session and workstation enforcement require the future backend.', 'Only one computer at a time can use this team account.')}</p></div>
      <div className="tr-detail-section"><h3>RECENT TEAM ACTIVITY</h3>{team.activity.map((item) => <div className="tr-activity" key={item.id}><span>{item.text}</span><small>{item.time}</small></div>)}</div>
      <button className="adm-button" type="button" onClick={() => onAction('actions', team)}>Team actions</button>
    </div>
  </Modal>;
}

export function ActionsDialog({ team, onClose, onAction }) {
  const actions = [
    ['details', 'View team details'], ['edit', 'Edit team information'], ['reset', 'Reset team password'],
    [team.account === 'Enabled' ? 'disable' : 'enable', team.account === 'Enabled' ? 'Disable account' : 'Enable account'],
    ['terminate', wording('Disconnect simulated session', 'Disconnect session')], ['distribution', 'Credential distribution'], ['delete', 'Delete team'],
  ];
  return <Modal title={`Manage ${team.name}`} onClose={onClose}><div className="adm-modal__body"><p className="tr-form-note">Select an action. {wording('Changes affect the browser-local mock registry only; workstation', 'Changes apply immediately; workstation')} assignment stays in Edit team information.</p><div className="tr-action-list">{actions.map(([action, label]) => <button type="button" key={action} onClick={() => onAction(action, team)}>{label}<span>›</span></button>)}</div></div><footer><button className="adm-button" type="button" onClick={onClose}>Close</button></footer></Modal>;
}

export function ResetForm({ team, onClose, onNext }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  return <Modal title="Reset team password" onClose={onClose}><form onSubmit={(event) => { event.preventDefault(); if (!password.trim()) { setError('Enter or generate a password.'); return; } onNext(password); }} noValidate><div className="adm-modal__body tr-form"><p className="tr-form-note">Issue a new{wording(' fictional', '')} credential for <strong>{team.name}</strong>. Existing passwords cannot be retrieved.</p><PasswordField id="tr-reset-password" value={password} onChange={setPassword} error={error} /></div><footer><button className="adm-button" type="button" onClick={onClose}>Cancel</button><button className="adm-button adm-button--primary" type="submit">Review reset</button></footer></form></Modal>;
}

export function CredentialDialog({ team, password, onClose, onDistributed, notify }) {
  const copy = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable. Use the visible card instead.');
      await navigator.clipboard.writeText(`C-ODE ${wording('MOCK ', '')}TEAM CREDENTIALS\nTeam: ${team.name}\nPassword: ${password}\nWorkstation: ${team.workstation}`);
      notify(wording('Fictional credentials copied.', 'Credentials copied.'));
    } catch (error) { notify(error.message || 'Could not copy credentials.', true); }
  };
  return <Modal title="Credential distribution" onClose={onClose}><div className="adm-modal__body tr-form"><p className="tr-credential-warning">ONE-TIME{wording(' FICTIONAL', '')} CREDENTIAL · CLOSING THIS CARD CLEARS THE PASSWORD</p><div className="tr-credential-print"><div className="tr-card-brand">C-ODE <span>TEAM CREDENTIAL CARD{wording(' · DEMO ONLY', '')}</span></div><p>TEAM <strong>{team.name}</strong></p><p>TEAM ID <strong>{team.id}</strong></p><p>PASSWORD <strong>{password}</strong></p><p>WORKSTATION <strong>{team.workstation}</strong></p><small>{wording('Fictional preview credential. ', '')}Handle printed copies securely.</small></div><p className="tr-form-note">{wording('The preview cannot retrieve', 'Nobody can retrieve')} an existing password. Issue a new one through reset if needed.</p><div className="tr-credential-actions"><button type="button" className="adm-button" onClick={copy}><Copy size={14} /> Copy credentials</button><button type="button" className="adm-button" onClick={() => window.print()}><Printer size={14} /> Print card</button><button type="button" className="adm-button" disabled={team.distributed} onClick={onDistributed}><Check size={14} /> {team.distributed ? 'Distribution confirmed' : 'Confirm distributed'}</button></div></div><footer><button className="adm-button adm-button--primary" type="button" onClick={onClose}>Done · clear password</button></footer></Modal>;
}

export function DistributionDialog({ team, onClose, onDistributed, onReset }) {
  return <Modal title="Credential distribution" onClose={onClose}><div className="adm-modal__body tr-form"><div className="tr-distribution"><KeyRound size={22} /><div><strong>{team.name}</strong><span>{team.id} · {team.workstation}</span></div></div><p className="tr-form-note">Status: <strong>{team.distributed ? 'Distributed' : 'Distribution pending'}</strong>. Existing passwords cannot be retrieved. Reset the credential to issue a new one-time card.</p><div className="tr-credential-actions"><button type="button" className="adm-button" onClick={onReset}>Reset and issue credential</button><button type="button" className="adm-button" disabled={team.distributed} onClick={onDistributed}><Check size={14} /> Confirm distributed</button></div></div><footer><button className="adm-button" type="button" onClick={onClose}>Close</button></footer></Modal>;
}
