import InvestigationBackground from './InvestigationBackground';
import TeamLogin from './TeamLogin';
import './LoginPreview.css';

/**
 * Standalone C-ODE Team Login preview (/preview/login).
 * `TeamLogin` calls the mock adapter; a future integration can supply a real
 * `onAuthenticated` destination (normally the Waiting Room) from here.
 */
export default function LoginPreview() {
  return (
    <main className="codelogin" data-testid="login-preview">
      <InvestigationBackground />
      <div className="codelogin__layout">
        <TeamLogin />
      </div>
    </main>
  );
}
