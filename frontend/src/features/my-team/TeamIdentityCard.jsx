import { Fingerprint, IdCard, Monitor, ShieldCheck } from 'lucide-react';
import TeamEmblem from './TeamEmblem';
import StatusPill from './StatusPill';

function initialsFor(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '??';
  return words.slice(0, 2).map((word) => word[0]).join('').toUpperCase();
}

/**
 * Official classified team profile. Strictly read-only: no inputs, edit
 * actions or account controls are rendered for contestants.
 */
export default function TeamIdentityCard({ team, competition, seedLabel, sharedMock = false }) {
  const seedAvailable = Boolean(seedLabel && seedLabel !== 'Pending');
  const members = Array.isArray(team.members) ? team.members.slice(0, 2) : [];

  return (
    <article className="mt-panel mt-id" aria-labelledby="mt-team-name">
      <div className="mt-id__bar">
        <span>
          <Fingerprint size={13} aria-hidden="true" />
          C-ODE // CLASSIFIED TEAM DOSSIER
        </span>
        <span>FILE // {team.teamId}</span>
      </div>

      <div className="mt-id__body">
        <div className="mt-id__emblem-wrap">
          <span className="mt-id__emblem-frame">
            <TeamEmblem team={team} size={92} className="mt-id__emblem" />
          </span>
          <span className="mt-id__emblem-caption">VERIFIED EMBLEM</span>
        </div>

        <div className="mt-id__info">
          <div className="mt-id__flags">
            <StatusPill tone={competition.statusTone}>{competition.statusLabel}</StatusPill>
            <span className={`mt-seed${seedAvailable ? '' : ' is-pending'}`}>
              {seedAvailable ? `SEED ${seedLabel.replace('#', '')}` : 'SEED PENDING'}
            </span>
          </div>
          <p className="mt-id__kicker">{sharedMock ? 'MOCK TEAM IDENTITY' : 'AUTHORIZED TEAM IDENTITY'}</p>
          <h2 className="mt-id__name" id="mt-team-name">{team.name}</h2>
          <p className="mt-id__team-id">
            <IdCard size={13} aria-hidden="true" />
            TEAM ID // {team.teamId}
          </p>
          <p className="mt-id__note">{competition.statusNote}</p>
        </div>
      </div>

      <div className="mt-id__ops" aria-label="Team operatives">
        {members.map((name, index) => (
          <div className="mt-op" key={`${name}-${index}`}>
            <span className="mt-op__label">OPERATIVE {String(index + 1).padStart(2, '0')}</span>
            <span className="mt-op__avatar" aria-hidden="true">{initialsFor(name)}</span>
            <div className="mt-op__text">
              <strong>{name}</strong>
              <span>Active operative // Shared clearance</span>
            </div>
          </div>
        ))}
      </div>

      <footer className="mt-id__foot">
        <span>
          <Monitor size={13} aria-hidden="true" />
          ASSIGNED TERMINAL // {team.workstation}
        </span>
        <span>
          <ShieldCheck size={13} aria-hidden="true" />
          READ-ONLY // ADMIN MANAGED
        </span>
      </footer>
    </article>
  );
}
