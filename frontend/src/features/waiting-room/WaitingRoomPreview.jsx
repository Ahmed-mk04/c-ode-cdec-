import { useState } from 'react';
import { Settings2, X } from 'lucide-react';
import WaitingRoom from './WaitingRoom';
import { buildMockWaitingRoom, MOCK_ANNOUNCEMENTS, TEAMS } from './mockWaitingData';
import { CONNECTION_STATES, WAITING_STATES } from './waitingRoomModel';
import './WaitingRoomPreview.css';

const INITIAL = { state: 'PRE_COMPETITION', teamId: 'cipher', connection: 'connected', connectedTeams: 12, opponentAvailable: true, practice: true, announcement: MOCK_ANNOUNCEMENTS.PRE_COMPETITION };

export default function WaitingRoomPreview() {
  const [values, setValues] = useState(INITIAL);
  const [open, setOpen] = useState(false);
  const update = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  return <>
    <WaitingRoom data={buildMockWaitingRoom(values)} />
    <div className="wr-demo">
      <button className="wr-demo__toggle" type="button" aria-expanded={open} aria-controls="wr-demo-controls" onClick={() => setOpen(!open)}>
        {open ? <X size={15} /> : <Settings2 size={15} />} {open ? 'CLOSE PREVIEW' : 'PREVIEW CONTROLS'}
      </button>
      {open && <div className="wr-demo__panel" id="wr-demo-controls">
        <div className="wr-demo__heading"><strong>DEVELOPMENT PREVIEW</strong><span>MOCK DATA ONLY</span></div>
        <div className="wr-demo__grid">
          <label>Waiting state<select value={values.state} onChange={(e) => {
            const state = e.target.value;
            setValues((current) => ({ ...current, state, announcement: MOCK_ANNOUNCEMENTS[state] }));
          }}>{Object.entries(WAITING_STATES).map(([id, item]) => <option key={id} value={id}>{item.heading}</option>)}</select></label>
          <label>Team<select value={values.teamId} onChange={(e) => update('teamId', e.target.value)}>{TEAMS.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}</select></label>
          <label>Connection<select value={values.connection} onChange={(e) => update('connection', e.target.value)}>{Object.entries(CONNECTION_STATES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
          <label>Connected teams<input type="number" min="0" max="16" value={values.connectedTeams} onChange={(e) => update('connectedTeams', e.target.value)} /></label>
          <label className="wr-demo__check"><input type="checkbox" checked={values.opponentAvailable} onChange={(e) => update('opponentAvailable', e.target.checked)} /> Opponent available</label>
          <label className="wr-demo__check"><input type="checkbox" checked={values.practice} onChange={(e) => update('practice', e.target.checked)} /> Practice permitted</label>
          <label className="wr-demo__announcement">Admin announcement<textarea maxLength="240" rows="2" value={values.announcement} onChange={(e) => update('announcement', e.target.value)} /></label>
        </div>
      </div>}
    </div>
  </>;
}
