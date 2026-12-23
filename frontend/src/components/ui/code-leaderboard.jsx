// C-ODE customization of the approved Upstash Leaderboard component.
// The original component remains available at ./upstash-leaderboard.jsx.
import { useId } from "react";
import { ArrowDown, ArrowRight, ArrowUp, FlaskConical, Trophy } from "lucide-react";
import { cn } from "../../lib/utils";
import "./code-leaderboard.css";

export function defaultPointsFormat(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric.toLocaleString("en-US") : "—";
}

function initialsFor(name = "") {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "??";
  if (words.length === 1) return words[0].slice(0, 2);
  return `${words[0][0]}${words[1][0]}`;
}

export function TeamEmblem({ team = {}, size = 38, decorative = false, className }) {
  const accent = team.accent || "#F4E542";
  const code = (team.emblemCode || initialsFor(team.name)).slice(0, 2).toUpperCase();

  if (team.emblem) {
    return (
      <img
        className={cn("clb-emblem", "clb-emblem--image", className)}
        src={team.emblem}
        alt={decorative ? "" : `${team.name || "Team"} emblem`}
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
      className={cn("clb-emblem", className)}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `${team.name || "Team"} emblem`}
      aria-hidden={decorative || undefined}
    >
      <path d="M2 2H35L46 13V46H2V2Z" fill="#081F29" />
      <path d="M2 2H35L46 13V46H2V2Z" fill="none" stroke={accent} strokeOpacity="0.62" strokeWidth="1.4" />
      <path d="M35 2.4V13H45.6" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="1.4" />
      <path d="M7 20.5L25.5 2" stroke={accent} strokeOpacity="0.08" strokeWidth="1.2" />
      <path d="M13 39.5H35" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.82" />
      <circle cx="40" cy="39" r="2" fill={accent} fillOpacity="0.82" />
      <text
        x="23"
        y="31"
        textAnchor="middle"
        fill={accent}
        fontSize="17.5"
        fontWeight="700"
        fontFamily="'Barlow Condensed', 'Arial Narrow', sans-serif"
        letterSpacing="0.4"
      >
        {code}
      </text>
    </svg>
  );
}

function getMovement(entry, rank) {
  if (Number.isFinite(entry.movement)) return entry.movement;
  if (Number.isFinite(entry.previousRank)) return entry.previousRank - rank;
  return 0;
}

function movementLabel(movement) {
  if (movement > 0) return `Up ${movement} ${movement === 1 ? "place" : "places"}`;
  if (movement < 0) return `Down ${Math.abs(movement)} ${Math.abs(movement) === 1 ? "place" : "places"}`;
  return "No rank change";
}

function StandingRow({
  entry,
  rank,
  showRank,
  scoreFormat,
  scoreLabel,
  currentTeamId,
  problemsTotal,
  onEditPoints,
}) {
  const movement = getMovement(entry, rank);
  const movementTone = movement > 0 ? "up" : movement < 0 ? "down" : "flat";
  const MoveIcon = movement > 0 ? ArrowUp : ArrowDown;
  const isCurrent =
    entry.isCurrentTeam === true ||
    (currentTeamId != null && String(entry.id) === String(currentTeamId));
  const members = Array.isArray(entry.members)
    ? entry.members.filter(Boolean)
    : entry.members
      ? [entry.members]
      : [];
  const solved = Number.isFinite(entry.solved) ? entry.solved : 0;
  const totalProblems = Number.isFinite(entry.totalProblems)
    ? entry.totalProblems
    : problemsTotal;
  const points = scoreFormat(entry.points ?? entry.score ?? 0);
  const solvedDescription = Number.isFinite(totalProblems)
    ? `${solved} of ${totalProblems} problems solved`
    : `${solved} problems solved`;

  return (
    <li className={cn("clb-row", isCurrent && "clb-row--current")} data-current={isCurrent || undefined}>
      {showRank && (
        <span className="clb-rank" aria-label={`Rank ${rank}`}>
          {String(rank).padStart(2, "0")}
        </span>
      )}

      <span
        className={cn("clb-move", `clb-move--${movementTone}`)}
        aria-label={movementLabel(movement)}
        title={movementLabel(movement)}
      >
        {movement === 0 ? (
          <span aria-hidden="true">—</span>
        ) : (
          <>
            <MoveIcon size={13} strokeWidth={2.4} aria-hidden="true" />
            <span aria-hidden="true">{Math.abs(movement)}</span>
          </>
        )}
      </span>

      <div className="clb-team">
        <TeamEmblem team={entry} decorative />
        <div className="clb-team-text">
          <div className="clb-team-line">
            <span className="clb-team-name">{entry.name}</span>
            {isCurrent && <span className="clb-you">Your team</span>}
            {onEditPoints && <button type="button" className="clb-admin-edit" onClick={() => onEditPoints(entry)} aria-label={`Edit points for ${entry.name}`}>Edit Points</button>}
          </div>
          {members.length > 0 && <span className="clb-members">{members.join(" · ")}</span>}
        </div>
      </div>

      <span className="clb-solved" aria-label={solvedDescription}>
        <b>{solved}</b>
        {Number.isFinite(totalProblems) && (
          <span className="clb-solved-total">
            /{totalProblems} <span className="clb-solved-word">solved</span>
          </span>
        )}
      </span>

      <span className="clb-points" aria-label={`${points} ${scoreLabel}`}>
        {points}
        <span className="clb-points-unit">pts</span>
      </span>
    </li>
  );
}

/**
 * Reusable C-ODE standings board.
 * Pass fresh `entries`, `updatedLabel`, `currentTeamId` or `currentPhaseId`
 * props when live data becomes available; the component owns no data fetching.
 */
export function COdeLeaderboard({
  entries = [],
  title = "Preliminary standings",
  eyebrow = "Leaderboard",
  showRank = true,
  maxEntries = 16,
  scoreLabel = "Points",
  scoreFormat = defaultPointsFormat,
  solvedLabel = "Solved",
  problemsTotal,
  currentTeamId,
  highSeedCount = 8,
  advanceLabel = "Advance to knockout",
  demoLabel = "Demo standings",
  updatedLabel,
  className,
  onEditPoints,
  onHistory,
}) {
  const headingId = useId();
  const limit = Number.isFinite(maxEntries) ? Math.max(0, Math.floor(maxEntries)) : entries.length;
  const orderedEntries = entries
    .map((entry, index) => ({
      entry,
      order: Number.isFinite(entry.rank) ? entry.rank : index + 1,
      index,
    }))
    .sort((a, b) => a.order - b.order || a.index - b.index)
    .slice(0, limit)
    .map(({ entry }, index) => ({
      ...entry,
      rank: Number.isFinite(entry.rank) ? entry.rank : index + 1,
    }));

  const highCount = Math.max(0, Math.min(Math.floor(highSeedCount), orderedEntries.length));
  const highEntries = orderedEntries.slice(0, highCount);
  const lowEntries = orderedEntries.slice(highCount);
  const groups = [
    {
      key: "high",
      letter: "H",
      label: "High Seeds",
      range: `Ranks 1–${highEntries.length}`,
      entries: highEntries,
    },
    {
      key: "low",
      letter: "L",
      label: "Low Seeds",
      range: `Ranks ${highCount + 1}–${orderedEntries.length}`,
      entries: lowEntries,
    },
  ].filter((group) => group.entries.length > 0);

  return (
    <div data-slot="c-ode-leaderboard" className={cn("clb", className)}>
      <header className="clb-head">
        <div className="clb-heading">
          <span className="clb-heading-icon" aria-hidden="true">
            <Trophy size={18} />
          </span>
          <div>
            <p className="clb-eyebrow">{eyebrow}</p>
            <h2 id={headingId} className="clb-title">
              {title}
            </h2>
          </div>
        </div>
        <div className="clb-head-meta">
          {demoLabel && (
            <span className="clb-demo-tag">
              <FlaskConical size={12} aria-hidden="true" />
              {demoLabel}
            </span>
          )}
          {updatedLabel && <span className="clb-updated">{updatedLabel}</span>}
          {onHistory && <button type="button" className="clb-admin-edit" onClick={onHistory}>Adjustment History</button>}
        </div>
      </header>

      <div className="clb-groups" aria-labelledby={headingId}>
        {groups.map((group) => (
          <section
            key={group.key}
            className={cn("clb-group", `clb-group--${group.key}`)}
            aria-label={`${group.label}, ${group.range.toLowerCase()}`}
          >
            <header className="clb-group-head">
              <div className="clb-group-title">
                <span className="clb-group-code" aria-hidden="true">
                  {group.letter}
                </span>
                <div>
                  <h3 className="clb-group-name">{group.label}</h3>
                  <p className="clb-group-range">{group.range}</p>
                </div>
              </div>
              <span className="clb-advance">
                <ArrowRight size={13} strokeWidth={2.4} aria-hidden="true" />
                {advanceLabel}
              </span>
            </header>

            <div className="clb-columns" aria-hidden="true">
              {showRank && <span>Rank</span>}
              <span>Move</span>
              <span>Team / Members</span>
              <span className="clb-col-number">{solvedLabel}</span>
              <span className="clb-col-number">{scoreLabel}</span>
            </div>

            <ol className="clb-rows">
              {group.entries.map((entry) => (
                <StandingRow
                  key={entry.id}
                  entry={entry}
                  rank={entry.rank}
                  showRank={showRank}
                  scoreFormat={scoreFormat}
                  scoreLabel={scoreLabel}
                  currentTeamId={currentTeamId}
                  problemsTotal={problemsTotal}
                  onEditPoints={onEditPoints}
                />
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

export default COdeLeaderboard;
