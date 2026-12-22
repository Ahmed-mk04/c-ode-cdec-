// Dossier-scoped adaptation of the existing C-ODE leaderboard emblem.
// Kept local so the approved leaderboard and its untracked files are untouched.
function initialsFor(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '??';
  if (words.length === 1) return words[0].slice(0, 2);
  return `${words[0][0]}${words[1][0]}`;
}

export default function TeamEmblem({ team = {}, size = 38, decorative = false, className = '' }) {
  const accent = team.accent || '#F4E542';
  const code = (team.emblemCode || initialsFor(team.name)).slice(0, 2).toUpperCase();

  if (team.emblem) {
    return (
      <img
        className={`mt-emblem mt-emblem--image ${className}`.trim()}
        src={team.emblem}
        alt={decorative ? '' : `${team.name || 'Team'} emblem`}
        aria-hidden={decorative || undefined}
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
      />
    );
  }

  return (
    <svg
      className={`mt-emblem ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : `${team.name || 'Team'} emblem`}
      aria-hidden={decorative || undefined}
    >
      <path d="M2 2H35L46 13V46H2V2Z" fill="#081F29" />
      <path d="M2 2H35L46 13V46H2V2Z" fill="none" stroke={accent} strokeOpacity="0.62" strokeWidth="1.4" />
      <path d="M35 2.4V13H45.6" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="1.4" />
      <path d="M7 20.5L25.5 2" stroke={accent} strokeOpacity="0.08" strokeWidth="1.2" />
      <path d="M13 39.5H35" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.82" />
      <circle cx="40" cy="39" r="2" fill={accent} fillOpacity="0.82" />
      <text x="23" y="31" textAnchor="middle" fill={accent} fontSize="17.5" fontWeight="700" fontFamily="'Barlow Condensed', 'Arial Narrow', sans-serif" letterSpacing="0.4">
        {code}
      </text>
    </svg>
  );
}
