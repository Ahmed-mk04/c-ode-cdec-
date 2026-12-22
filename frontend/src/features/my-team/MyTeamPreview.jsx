import { useState } from 'react';
import { Eye } from 'lucide-react';
import MyTeamPage from './MyTeamPage';
import { buildMyTeamProfile, MY_TEAM_OPTIONS, MY_TEAM_SCENARIO_OPTIONS, parsePreviewSelection } from './mockTeamData';

/**
 * Standalone preview. Selectors change only local fictional preview data; they
 * are not contestant account-management controls and do not navigate.
 */
export default function MyTeamPreview() {
  const [selection, setSelection] = useState(() => parsePreviewSelection(window.location.search));
  const profile = buildMyTeamProfile(selection.teamId, selection.scenarioId);

  return (
    <MyTeamPage
      profile={profile}
      historyKey={`${selection.teamId}-${selection.scenarioId}`}
      previewBadge={<span className="myteam__demo"><Eye size={14} aria-hidden="true" /> PREVIEW DATA <b>DEMO</b></span>}
      previewControls={(
        <div className="myteam__preview-controls" aria-label="Preview mock data">
          <div className="myteam__preview-label"><span>DEMO CONTROLS</span><small>Fictional data only</small></div>
          <label>TEAM
            <select aria-label="Preview team" value={selection.teamId} onChange={(event) => setSelection((current) => ({ ...current, teamId: event.target.value }))}>
              {MY_TEAM_OPTIONS.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
            </select>
          </label>
          <label>COMPETITION STATE
            <select aria-label="Preview competition state" value={selection.scenarioId} onChange={(event) => setSelection((current) => ({ ...current, scenarioId: event.target.value }))}>
              {MY_TEAM_SCENARIO_OPTIONS.map((scenario) => <option key={scenario.id} value={scenario.id}>{scenario.label}</option>)}
            </select>
          </label>
          <span className="myteam__preview-note">PREVIEW ONLY <span>•</span> NO LIVE DATA</span>
        </div>
      )}
      previewNotice={<span>DEMONSTRATION DATA <b>•</b> NO BACKEND CONNECTED</span>}
    />
  );
}
