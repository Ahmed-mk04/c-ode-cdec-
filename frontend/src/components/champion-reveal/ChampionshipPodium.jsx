import ChampionshipCard from './ChampionshipCard';
import './ChampionshipPodium.css';

const LEVELS = [
  { placement: 'silver', teamKey: 'second', number: '02', label: 'SECOND PLACE' },
  { placement: 'gold', teamKey: 'first', number: '01', label: 'CHAMPION' },
  { placement: 'bronze', teamKey: 'third', number: '03', label: 'THIRD PLACE' },
];

/** Final three-level metallic podium: silver left, elevated champion centre, bronze right. */
export default function ChampionshipPodium({ first, second, third }) {
  const teams = { first, second, third };
  return (
    <section className="cr-podium champ-podium" aria-label="Final podium">
      <header>
        <span>THE INVESTIGATION IS COMPLETE</span>
        <strong>FINAL PLACEMENTS</strong>
      </header>
      <div className="champ-podium__arena">
        <div className="champ-podium__backdrop" aria-hidden="true" />
        <div className="champ-podium__columns">
          {LEVELS.map(({ placement, teamKey, number, label }) => {
            const team = teams[teamKey] || {};
            return (
              <div className={`champ-podium__column champ-podium__column--${placement}`} key={placement}>
                <div className="champ-podium__card">
                  <ChampionshipCard team={team} placement={placement} />
                </div>
                <div className="champ-podium__step">
                  <span className="champ-podium__contact" aria-hidden="true" />
                  <div className="champ-podium__step-top" aria-hidden="true" />
                  <div className="champ-podium__step-face">
                    <span className="champ-podium__number" aria-hidden="true">{number}</span>
                    <span className="champ-podium__step-copy">
                      <span className="champ-podium__label">{label}</span>
                      <span className="champ-podium__team">{String(team.name || 'UNKNOWN TEAM')}</span>
                    </span>
                  </div>
                </div>
                <span className="champ-podium__floor-shadow" aria-hidden="true" />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
