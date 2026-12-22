import { useId } from 'react';
import './ChampionshipCard.css';

const PLACEMENTS = {
  bronze: { rank: '03', title: 'THIRD PLACE', division: 'BRONZE DIVISION', tier: 'BRONZE' },
  silver: { rank: '02', title: 'SECOND PLACE', division: 'SILVER DIVISION', tier: 'SILVER' },
  gold: { rank: '01', title: 'CHAMPION', division: 'C-ODE WORLD FINAL', tier: 'GOLD' },
};

// Deterministic embers/glints so every card and rerender stays visually stable.
const MOTES = {
  bronze: [
    [11, 61, 0, 5.8, 1], [87, 44, 1.4, 6.2, 1.2], [18, 82, 2.6, 5.2, .8], [78, 76, .7, 6.8, 1],
    [8, 34, 3.1, 6.4, .75], [91, 66, 2.1, 5.6, .9],
  ],
  silver: [
    [12, 38, .5, 6.8, .8], [88, 56, 2.2, 7.2, .9], [22, 76, 3.4, 6.4, .7], [79, 25, 1.6, 7.6, .75],
  ],
  gold: [
    [10, 34, 0, 5.6, .9], [88, 30, 1.2, 6.1, 1], [16, 67, 2.5, 5.2, .8], [83, 70, .6, 6.6, 1.1],
    [7, 83, 3.2, 5.9, .7], [93, 52, 2, 5.4, .85], [24, 20, 1.7, 6.9, .65], [76, 15, 3.6, 6.3, .75],
    [31, 88, 4.1, 5.1, .8], [69, 86, .9, 6.5, .7], [44, 9, 2.8, 7.1, .6], [58, 93, 1.5, 7.4, .65],
  ],
};

function Crown({ uid }) {
  return (
    <svg className="champ-card__crown" viewBox="0 0 220 130" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-crown`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffbe0" /><stop offset=".26" stopColor="#ffe36a" />
          <stop offset=".58" stopColor="#e2a72d" /><stop offset=".82" stopColor="#9a5a0c" />
          <stop offset="1" stopColor="#f6d35d" />
        </linearGradient>
        <linearGradient id={`${uid}-crown-band`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0a2" /><stop offset=".38" stopColor="#d99a21" />
          <stop offset=".72" stopColor="#7f4608" /><stop offset="1" stopColor="#d49a28" />
        </linearGradient>
        <radialGradient id={`${uid}-gem`} cx=".4" cy=".3" r=".8">
          <stop offset="0" stopColor="#fff7cf" /><stop offset=".4" stopColor="#f0b53c" /><stop offset="1" stopColor="#5c2e05" />
        </radialGradient>
      </defs>
      <path d="M30 100 10 26 66 58 110 10 154 58 210 26 190 100Z" transform="translate(0 7)" fill="#000" opacity=".55" />
      <path d="M30 98 10 26 66 58 110 10 154 58 210 26 190 98Z" fill={`url(#${uid}-crown)`} stroke="#4c2a04" strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M34 80 66 62 110 23 154 62 186 80" fill="none" stroke="#fff8c8" strokeWidth="2.4" opacity=".65" />
      <path d="M46 44 66 60 110 20 154 60 174 44" fill="none" stroke="#7d4608" strokeWidth="2" opacity=".55" />
      <rect x="30" y="96" width="160" height="27" rx="5" fill={`url(#${uid}-crown-band)`} stroke="#4c2a04" strokeWidth="3.5" />
      <path d="M46 109.5H174" fill="none" stroke="#fff1a2" strokeWidth="2" opacity=".72" />
      <circle cx="10" cy="26" r="9.5" fill={`url(#${uid}-crown)`} stroke="#4c2a04" strokeWidth="3.5" />
      <circle cx="210" cy="26" r="9.5" fill={`url(#${uid}-crown)`} stroke="#4c2a04" strokeWidth="3.5" />
      <circle cx="110" cy="10" r="11" fill={`url(#${uid}-crown)`} stroke="#4c2a04" strokeWidth="3.5" />
      <path d="M110 33 120 47 110 63 100 47Z" fill={`url(#${uid}-gem)`} stroke="#4c2a04" strokeWidth="2.5" />
      <path d="M55 84 62 93 55 102 48 93Z" fill="#fff3ad" stroke="#6c3b06" strokeWidth="1.8" />
      <path d="M165 84 172 93 165 102 158 93Z" fill="#fff3ad" stroke="#6c3b06" strokeWidth="1.8" />
    </svg>
  );
}

function Engraving({ variant }) {
  const frames = {
    bronze: [
      'M40 18H360L382 40V460L360 482H40L18 460V40Z',
      'M52 30H348L370 52V448L348 470H52L30 448V52Z',
    ],
    silver: [
      'M42 16H358L384 42V458L358 484H42L16 458V42Z',
      'M54 28H346L372 54V446L346 472H54L28 446V54Z',
      'M66 40H334L360 66V434L334 460H66L40 434V66Z',
    ],
    gold: [
      'M44 24H356L376 44V456L356 476H44L24 456V44Z',
      'M58 36H342L364 58V442L342 464H58L36 442V58Z',
    ],
  };
  const corners = {
    bronze: (
      <>
        <path d="M20 108V43L43 20H108" />
        <path d="M32 92V51L51 32H92" opacity=".6" />
        <path d="M44 71 73 42 84 53 55 82Z" fill="currentColor" stroke="none" opacity=".42" />
        <path d="M63 33 69 41 63 49 57 41Z" fill="currentColor" stroke="none" opacity=".75" />
      </>
    ),
    silver: (
      <>
        <path d="M20 114V41L41 20H114" />
        <path d="M32 96V49L49 32H96" opacity=".72" />
        <path d="M68 36 74 52 90 58 74 64 68 80 62 64 46 58 62 52Z" fill="currentColor" stroke="none" opacity=".52" />
        <circle cx="68" cy="58" r="4" fill="currentColor" />
        <path d="M96 20 108 32M20 96 32 108" opacity=".55" />
      </>
    ),
    gold: (
      <>
        <path d="M20 126V47L47 20H126" strokeWidth="2.1" />
        <path d="M32 108C32 68 51 40 98 30" strokeWidth="1.8" />
        <path d="M34 90C45 63 63 48 90 42" opacity=".72" />
        <path d="M41 77C49 66 61 59 74 58 66 68 55 75 41 77Z" fill="currentColor" stroke="none" opacity=".55" />
        <path d="M50 58C57 47 68 40 81 39 75 49 64 56 50 58Z" fill="currentColor" stroke="none" opacity=".55" />
        <path d="M65 42C71 33 81 27 92 27 87 36 77 42 65 42Z" fill="currentColor" stroke="none" opacity=".5" />
        <path d="M37 101 45 93 53 101 45 109Z" fill="currentColor" stroke="none" opacity=".55" />
        <path d="M67 68 76 79 67 90 58 79Z" fill="currentColor" stroke="none" opacity=".85" />
        <path d="M110 22 118 30 110 38 102 30Z" fill="currentColor" stroke="none" opacity=".65" />
      </>
    ),
  };
  const sides = variant === 'gold'
    ? <><path d="M16 150V350M384 150V350" opacity=".32" /><path d="M23 190V310M377 190V310" opacity=".18" /></>
    : variant === 'silver'
      ? <><path d="M17 156V344M383 156V344" opacity=".38" /><path d="M25 126V374M375 126V374" opacity=".18" /></>
      : <><path d="M17 168V332M383 168V332" opacity=".3" /></>;

  return (
    <svg className="champ-card__engraving" viewBox="0 0 400 500" aria-hidden="true">
      <g className="champ-card__engraving-frame">
        {frames[variant].map((d, index) => <path key={d} d={d} opacity={index === 0 ? .62 : index === 1 ? .32 : .18} />)}
      </g>
      <g className="champ-card__engraving-sides">{sides}</g>
      <g className="champ-card__engraving-corners">
        {[[0, 0, 1, 1], [400, 0, -1, 1], [400, 500, -1, -1], [0, 500, 1, -1]].map(([x, y, sx, sy]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>{corners[variant]}</g>
        ))}
      </g>
      <g className="champ-card__engraving-stud">
        <circle cx="200" cy="22" r="3.2" fill="currentColor" stroke="none" />
        <circle cx="200" cy="478" r="3.2" fill="currentColor" stroke="none" />
        {variant !== 'gold' && <><path d="M190 22H196M204 22H210M190 478H196M204 478H210" /></>}
      </g>
    </svg>
  );
}

export default function ChampionshipCard({ team = {}, placement = 'bronze', compact = false }) {
  const uid = useId().replace(/:/g, '');
  const meta = PLACEMENTS[placement] || PLACEMENTS.bronze;
  const name = String(team.name || 'UNKNOWN TEAM');
  const members = Array.isArray(team.members) ? team.members : [];
  const initials = name.split(/\s+/).filter(Boolean).map((word) => word[0]).slice(0, 2).join('').toUpperCase();
  const score = team.score != null ? (typeof team.score === 'number' ? team.score.toLocaleString('en-US') : team.score) : '—';
  const motes = MOTES[placement] || MOTES.bronze;

  return (
    <article
      className={`champ-card champ-card--${placement} ${compact ? 'champ-card--compact' : ''}`}
      aria-label={`${name}, ${meta.title.toLowerCase()}`}
    >
      <div className="champ-card__aura" aria-hidden="true" />
      <div className="champ-card__armor" aria-hidden="true">
        <div className="champ-card__field">
          <div className="champ-card__rays" />
          <div className="champ-card__pattern" />
          <Engraving variant={placement} />
        </div>
        <div className="champ-card__sheen" />
        <div className="champ-card__motes">
          {motes.map(([x, y, delay, duration, size], index) => (
            <i key={index} style={{ '--mx': `${x}%`, '--my': `${y}%`, '--md': `${delay}s`, '--mu': `${duration}s`, '--ms': size }} />
          ))}
        </div>
      </div>
      <div className="champ-card__content">
        <header className="champ-card__topline">
          <span>C-ODE // CHAMPIONSHIP</span>
          <span>FINAL RANK {meta.rank}</span>
        </header>
        <div className="champ-card__placement">
          <span className="champ-card__rank" aria-hidden="true">{meta.rank}</span>
          <div className="champ-card__placement-copy">
            <strong className="champ-card__placement-title">{meta.title}</strong>
            <span className="champ-card__placement-sub">{meta.division}</span>
          </div>
        </div>
        <div className="champ-card__emblem-zone">
          {placement === 'gold' && <Crown uid={uid} />}
          {placement === 'silver' && (
            <svg className="champ-card__crest-star" viewBox="0 0 100 100" aria-hidden="true">
              <path d="M50 2 60 38 98 50 60 62 50 98 40 62 2 50 40 38Z" fill="currentColor" />
              <circle cx="50" cy="50" r="7" fill="#0a1015" />
            </svg>
          )}
          {placement === 'bronze' && (
            <svg className="champ-card__crest-chevron" viewBox="0 0 120 60" aria-hidden="true">
              <path d="M10 50 60 10 110 50M26 54 60 26 94 54" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="miter" />
            </svg>
          )}
          <div className="champ-card__emblem">
            <span className="champ-card__emblem-ring" aria-hidden="true" />
            <div className="champ-card__emblem-core">
              {team.logo ? <img src={team.logo} alt="" /> : <span>{initials}</span>}
            </div>
          </div>
        </div>
        <div className="champ-card__identity">
          <h2>{name}</h2>
          <span className="champ-card__divider" aria-hidden="true" />
        </div>
        {members.length > 0 && (
          <div className="champ-card__roster" aria-label="Team members">
            {members.slice(0, 2).map((member, index) => {
              const memberName = typeof member === 'string' ? member : member?.name || '';
              return (
                <div className="champ-card__member" key={`${memberName}-${index}`}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <b>{memberName}</b>
                </div>
              );
            })}
          </div>
        )}
        <footer className="champ-card__footer">
          <div className="champ-card__score">
            <span>FINAL SCORE</span>
            <b>{score}</b>
          </div>
          {placement === 'gold'
            ? <span className="champ-card__seal">CHAMPION</span>
            : <span className="champ-card__footer-tag">{`${meta.rank} // ${meta.tier}`}</span>}
        </footer>
      </div>
    </article>
  );
}
