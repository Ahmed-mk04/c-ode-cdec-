import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Eye, EyeOff, Loader2, Lock, RotateCcw, ShieldCheck, User } from 'lucide-react';
import logo from '../../assets/logos/c-ode-full-logo.svg';
import { authenticateTeam as authenticateMock } from './mockAuth';
import { LIVE } from '../../live/mode.js';
import { authenticate } from '../../live/client.js';
import './TeamLogin.css';

const teamIntroKey = 'code-team-logo-intro-v1';

const authenticateTeam = LIVE ? authenticate : authenticateMock;
// Leaves the ACCESS GRANTED screen visible before the Waiting Room opens.
const GRANTED_MS = 1600;

const EMPTY_ERRORS = { teamName: '', password: '' };

/**
 * Reuses NexusGate's icon-prefixed FormInput pattern with C-ODE input styling,
 * accessible labels, inline error copy, and an optional trailing action.
 */
function LoginInput({
  id,
  label,
  icon,
  type,
  placeholder,
  value,
  onChange,
  error,
  autoComplete,
  inputRef,
  maxLength,
  trailing,
  disabled,
}) {
  return (
    <div className={`codelogin-field${error ? ' is-invalid' : ''}`}>
      <label className="codelogin-field__label" htmlFor={id}>{label}</label>
      <div className={`codelogin-input${trailing ? '' : ' codelogin-input--plain'}`}>
        <span className="codelogin-input__icon" aria-hidden="true">{icon}</span>
        <input
          id={id}
          name={id}
          ref={inputRef}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={maxLength}
          disabled={disabled}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {trailing}
      </div>
      {error && (
        <p className="codelogin-field__error" id={`${id}-error`} role="alert">
          <AlertTriangle size={12} strokeWidth={2.2} aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

function SuccessView({ team, onReturn }) {
  return (
    <div className="codelogin-success" role="status" aria-live="polite">
      <span className="codelogin-success__seal" aria-hidden="true">
        <ShieldCheck size={38} strokeWidth={2.1} />
      </span>
      <span className="codelogin-success__eyebrow">CLEARANCE CONFIRMED</span>
      <h2 className="codelogin-success__title">ACCESS <span>GRANTED</span></h2>
      <strong className="codelogin-success__team">{team.name}</strong>
      <p className="codelogin-success__members">Operatives: {team.members.join(' · ')}</p>
      <p className="codelogin-success__note">
        {LIVE ? <>Verification complete. Opening your <b>workspace</b>…</>
          : <>Mock verification complete. In the live competition this team proceeds to the <b>Waiting Room</b> when it opens.</>}
      </p>
      <button type="button" className="codelogin-success__return" onClick={onReturn}>
        <RotateCcw size={15} strokeWidth={2.2} aria-hidden="true" />
        Return to login
      </button>
    </div>
  );
}

export default function TeamLogin({ onAuthenticated } = {}) {
  const [teamName, setTeamName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState('idle');
  const [fieldErrors, setFieldErrors] = useState(EMPTY_ERRORS);
  const [authError, setAuthError] = useState('');
  const [grantedTeam, setGrantedTeam] = useState(null);

  const teamRef = useRef(null);
  const passwordRef = useRef(null);
  const submitLock = useRef(false);
  const requestId = useRef(0);
  const abortRef = useRef(null);

  const scanning = status === 'scanning';
  const success = status === 'success' && grantedTeam;

  useEffect(() => () => {
    requestId.current += 1;
    abortRef.current?.abort();
  }, []);

  function clearAuthError() {
    if (authError) setAuthError('');
    if (status === 'error') setStatus('idle');
  }

  function handleTeamChange(event) {
    setTeamName(event.target.value);
    if (fieldErrors.teamName) setFieldErrors((current) => ({ ...current, teamName: '' }));
    clearAuthError();
  }

  function handlePasswordChange(event) {
    setPassword(event.target.value);
    if (fieldErrors.password) setFieldErrors((current) => ({ ...current, password: '' }));
    clearAuthError();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitLock.current || scanning || status === 'success') return;

    const nextErrors = {
      teamName: teamName.trim() ? '' : 'Enter your assigned team name.',
      password: password ? '' : 'Enter your team password.',
    };
    setFieldErrors(nextErrors);
    setAuthError('');

    if (nextErrors.teamName || nextErrors.password) {
      setStatus('idle');
      (nextErrors.teamName ? teamRef : passwordRef).current?.focus();
      return;
    }

    submitLock.current = true;
    const id = ++requestId.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus('scanning');

    try {
      const result = await authenticateTeam({ teamName: teamName.trim(), password }, { signal: controller.signal });
      if (id !== requestId.current) return;

      if (result.ok) {
        setGrantedTeam(result.team);
        setPassword('');
        setShowPassword(false);
        setStatus('success');
        if (onAuthenticated) setTimeout(() => onAuthenticated(result.team), LIVE ? GRANTED_MS : 0);
      } else {
        setAuthError(result.message || 'Team name or password not recognized.');
        setStatus('error');
      }
    } catch (error) {
      if (error?.name === 'AbortError' || id !== requestId.current) return;
      setAuthError('Unable to verify credentials. Try again.');
      setStatus('error');
    } finally {
      if (id === requestId.current) {
        submitLock.current = false;
        abortRef.current = null;
      }
    }
  }

  function resetLogin() {
    try { sessionStorage.removeItem(teamIntroKey); } catch { /* unavailable storage */ }
    requestId.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    submitLock.current = false;
    setTeamName('');
    setPassword('');
    setShowPassword(false);
    setFieldErrors(EMPTY_ERRORS);
    setAuthError('');
    setGrantedTeam(null);
    setStatus('idle');
    requestAnimationFrame(() => teamRef.current?.focus());
  }

  const panelClass = [
    'codelogin-panel',
    scanning ? 'is-scanning' : '',
    status === 'error' ? 'is-error' : '',
    status === 'success' ? 'is-success' : '',
  ].filter(Boolean).join(' ');

  return (
    <section className={panelClass} data-status={status} aria-labelledby="codelogin-title" aria-busy={scanning}>
      <span className="codelogin-panel__corner codelogin-panel__corner--tl" aria-hidden="true" />
      <span className="codelogin-panel__corner codelogin-panel__corner--br" aria-hidden="true" />
      <span className="codelogin-panel__scan" aria-hidden="true" />

      <header className="codelogin-panel__header">
        <img className="codelogin-panel__logo" src={logo} alt="C-ODE" draggable={false} />
        <span className="codelogin-panel__eyebrow">
          <Lock size={11} strokeWidth={2.4} aria-hidden="true" />
          CLASSIFIED ACCESS
        </span>
        <h1 className="codelogin-panel__title" id="codelogin-title">TEAM <span>LOGIN</span></h1>
        <p className="codelogin-panel__subtitle">
          <strong>Authorized teams only.</strong> Use the credentials issued by the competition administrator.
        </p>
      </header>

      <span className="codelogin-sr" role="status" aria-live="polite">
        {scanning ? 'Scanning team credentials.' : ''}
      </span>

      {success ? (
        <SuccessView team={grantedTeam} onReturn={resetLogin} />
      ) : (
        <form className="codelogin-form" onSubmit={handleSubmit} noValidate aria-label="Team login">
          <LoginInput
            id="codelogin-team"
            label="Team Name"
            icon={<User size={18} strokeWidth={1.9} />}
            type="text"
            placeholder="Enter assigned team name"
            value={teamName}
            onChange={handleTeamChange}
            error={fieldErrors.teamName}
            autoComplete="username"
            inputRef={teamRef}
            maxLength={48}
            disabled={scanning}
          />

          <LoginInput
            id="codelogin-password"
            label="Password"
            icon={<Lock size={18} strokeWidth={1.9} />}
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter team password"
            value={password}
            onChange={handlePasswordChange}
            error={fieldErrors.password}
            autoComplete="current-password"
            inputRef={passwordRef}
            maxLength={64}
            disabled={scanning}
            trailing={(
              <button
                type="button"
                className="codelogin-input__toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                title={showPassword ? 'Hide password' : 'Show password'}
                disabled={scanning}
              >
                {showPassword ? <EyeOff size={18} strokeWidth={1.9} aria-hidden="true" /> : <Eye size={18} strokeWidth={1.9} aria-hidden="true" />}
              </button>
            )}
          />

          {authError && (
            <div className="codelogin-alert" role="alert">
              <AlertTriangle size={16} strokeWidth={2.1} aria-hidden="true" />
              <div>
                <strong>Access denied</strong>
                <span>{authError}</span>
              </div>
            </div>
          )}

          <button type="submit" className="codelogin-submit" disabled={scanning} aria-busy={scanning}>
            {scanning ? (
              <>
                <Loader2 className="codelogin-submit__spinner" size={18} strokeWidth={2.3} aria-hidden="true" />
                Scanning credentials
              </>
            ) : (
              <>
                Access the Arena
                <ArrowRight size={18} strokeWidth={2.3} aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      )}

      <footer className="codelogin-panel__footer">
        <ShieldCheck size={13} strokeWidth={2} aria-hidden="true" />
        <span>Admin-issued credentials only</span>
        <i aria-hidden="true" />
        <span>No self-registration</span>
      </footer>
    </section>
  );
}
