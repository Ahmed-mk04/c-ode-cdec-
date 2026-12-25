import { Fingerprint, ShieldCheck } from 'lucide-react';
import logo from '../../assets/logos/c-ode-full-logo.svg';
import CaseHistory from './CaseHistory';
import CompetitionStats from './CompetitionStats';
import TeamIdentityCard from './TeamIdentityCard';
import TournamentRecord from './TournamentRecord';
import './MyTeamPreview.css';
import { AVAILABLE, LIVE, SIMULATION } from '../../live/mode.js';

/**
 * Read-only contestant view. The caller supplies an authorized profile;
 * development controls and mock data are deliberately not imported here.
 */
export default function MyTeamPage({ profile, previewBadge, previewControls, previewNotice, historyKey, sharedMock = false }) {
  return (
    <main className={`myteam${sharedMock || LIVE ? ' myteam--shared' : ''}`} data-testid="my-team-page">
      <div className="myteam__wrap">
        <header className="myteam__header">
          <div className="myteam__top">
            <img className="myteam__logo" src={logo} alt="C-ODE" />
            {AVAILABLE && previewBadge}
          </div>
          <div className="myteam__heading">
            <div>
              <p className="myteam__eyebrow"><Fingerprint size={17} aria-hidden="true" /> TEAM OPERATIONS <span>/</span> CLASSIFIED DOSSIER</p>
              <h1>MY <span>TEAM</span></h1>
              <p className="myteam__intro">{sharedMock ? 'Your mock team identity, casework, and tournament record.' : 'Your team identity, official casework, and tournament record.'}</p>
            </div>
            <div className="myteam__clearance"><ShieldCheck size={19} aria-hidden="true" /><span>TEAM CLEARANCE<strong>{sharedMock ? 'DEVELOPMENT PREVIEW' : 'AUTHORIZED ACCESS'}</strong></span></div>
          </div>
        </header>

        {SIMULATION && previewControls}
        <div className="myteam__overview">
          <TeamIdentityCard team={profile.team} competition={profile.competition} seedLabel={profile.tournament.seedLabel} sharedMock={sharedMock} />
          <CompetitionStats statistics={profile.statistics} competition={profile.competition} sharedMock={sharedMock} />
        </div>
        <div className="myteam__details">
          <CaseHistory key={historyKey ?? `${profile.team.id}-${profile.competition.state}`} cases={profile.cases} progress={profile.statistics.progress} sharedMock={sharedMock} />
          <TournamentRecord tournament={profile.tournament} />
        </div>

        <footer className="myteam__footer">
          <span><ShieldCheck size={14} aria-hidden="true" /> CLASSIFIED // TEAM RECORD IS READ-ONLY</span>
          {AVAILABLE && previewNotice}
        </footer>
      </div>
    </main>
  );
}
