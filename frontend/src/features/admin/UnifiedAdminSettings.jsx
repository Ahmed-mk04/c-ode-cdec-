import { useEffect, useState } from 'react';
import { isMockRulesAdmin } from '../protocol/rulesRole';
import { challengesAdapter, competitionAdapter, demoTournamentAdapter, mockStorageError, teamsAdapter, tournamentAdapter } from './sharedMock';
import CompetitionControl from './competition/CompetitionControl';
import SubmissionsMonitoring from './competition/SubmissionsMonitoring';
import TeamsManagement from './teams/TeamsManagement';
import './Admin.css';
import './UnifiedAdminSettings.css';
import { wording } from '../../live/mode.js';

const sections = [
  ['competition', 'Competition Control'],
  ['teams', 'Teams Management'],
  ['submissions', 'Submissions'],
];

export default function UnifiedAdminSettings() {
  const [search, setSearch] = useState(() => window.location.search);
  useEffect(() => {
    const sync = () => setSearch(window.location.search);
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  if (!isMockRulesAdmin(search, import.meta.env.DEV)) {
    return <main className="adm-shell adm-settings">Administrative settings unavailable for this role.</main>;
  }
  return <SettingsSections search={search} onSearch={setSearch} />;
}

function SettingsSections({ search, onSearch }) {
  const [, setRevision] = useState(0);
  const refresh = () => setRevision((revision) => revision + 1);
  useEffect(() => {
    const unsubscribe = [competitionAdapter, teamsAdapter, challengesAdapter, tournamentAdapter, demoTournamentAdapter]
      .map((adapter) => adapter.subscribe(() => setRevision((revision) => revision + 1)));
    return () => unsubscribe.forEach((cancel) => cancel());
  }, []);
  const requested = new URLSearchParams(search).get('section');
  const section = sections.some(([key]) => key === requested) ? requested : 'competition';
  const teams = teamsAdapter.list();
  const challenges = challengesAdapter.list();
  const goToOwner = (owner) => {
    const url = owner === 'tournament' ? '/brackets?role=admin' : '/leaderboard?role=admin';
    window.history.pushState(null, '', url);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo(0, 0);
  };
  const changeSection = (event, url) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (url === `${window.location.pathname}${window.location.search}`) return;
    window.history.pushState(null, '', url);
    onSearch(window.location.search);
  };

  return <main className="adm-shell adm-settings">
    <header className="adm-settings__header">
      <p className="adm-preview-bar">{wording('DEVELOPMENT MOCK · ADMIN', 'OFFICIAL COMPETITION · ADMIN')}</p>
      <h1>Settings</h1>
      <nav aria-label="Settings sections">
        {sections.map(([key, label]) => {
          const url = `/settings?role=admin&section=${key}`;
          return <a className="adm-button" key={key} href={url} aria-current={section === key ? 'page' : undefined}
            onClick={(event) => changeSection(event, url)}>{label}</a>;
        })}
      </nav>
    </header>
    {mockStorageError && <p role="alert">{mockStorageError}</p>}
    {section === 'competition' && <CompetitionControl unified adapter={competitionAdapter} teams={teams} challenges={challenges}
      tournamentChallenges={challenges} sharedTournament={tournamentAdapter.snapshot()} onChange={refresh} onNavigate={goToOwner} />}
    {section === 'teams' && <TeamsManagement adapter={teamsAdapter} competitionAdapter={competitionAdapter} />}
    {section === 'submissions' && <SubmissionsMonitoring adapter={competitionAdapter} challengesAdapter={challengesAdapter} initialSource="shared" />}
  </main>;
}
