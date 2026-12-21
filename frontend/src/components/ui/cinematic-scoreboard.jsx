import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";
import { cn } from "../../lib/utils";
import "./cinematic-scoreboard.css";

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

/**
 * Metallic crest emblem. Uses `team.emblem` when a real asset exists and
 * otherwise draws a deterministic monogram from the team's supplied accent.
 */
export function CinematicEmblem({ team = {}, size = 42, decorative = false, className }) {
  const accent = team.accent || "#F4E542";
  const code = (team.emblemCode || initialsFor(team.name)).slice(0, 2).toUpperCase();

  if (team.emblem) {
    return (
      <img
        className={cn("cns-emblem", "cns-emblem--image", className)}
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
      className={cn("cns-emblem", className)}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `${team.name || "Team"} emblem`}
      aria-hidden={decorative || undefined}
    >
      <path
        d="M24 2.5 42.5 10v18.6L24 45.5 5.5 28.6V10Z"
        fill="#061b24"
        stroke={accent}
        strokeOpacity="0.62"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M24 6.3 39 12.1v15.1L24 40.3 9 27.2V12.1Z"
        fill={accent}
        fillOpacity="0.08"
        stroke="#ffffff"
        strokeOpacity="0.1"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d="M24 2.5v3.8M42.5 10l-3.5 2.1M5.5 10l3.5 2.1M42.5 28.6 39 27.2M5.5 28.6 9 27.2"
        fill="none"
        stroke={accent}
        strokeOpacity="0.48"
        strokeWidth="1"
      />
      <text
        x="24"
        y="29.2"
        textAnchor="middle"
        fill={accent}
        fontSize="16.5"
        fontWeight="700"
        fontFamily="'Barlow Condensed', 'Arial Narrow', sans-serif"
        letterSpacing="0.5"
      >
        {code}
      </text>
      <path
        d="M17.5 33.6h13"
        stroke={accent}
        strokeOpacity="0.72"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="24" cy="37.6" r="1.25" fill={accent} fillOpacity="0.85" />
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

/**
 * FLIP transition for rank changes. When a future live feed reorders
 * `entries`, surviving rows glide from their previous slot to the new one.
 */
function useFlipRows(orderKey) {
  const rowRefs = useRef(new Map());
  const previousTops = useRef(new Map());
  const previousOrder = useRef(orderKey);
  const flipTimers = useRef(new Map());

  useEffect(
    () => () => {
      flipTimers.current.forEach((timer) => window.clearTimeout(timer));
      flipTimers.current.clear();
    },
    []
  );

  // Runs after every commit so the stored slot positions always reflect the
  // latest layout; rows only glide when the ranking order actually changes.
  useLayoutEffect(() => {
    const tops = new Map();
    rowRefs.current.forEach((node, id) => {
      if (node) tops.set(id, node.getBoundingClientRect().top);
    });

    const orderChanged = previousOrder.current !== orderKey;
    const previous = previousTops.current;
    previousTops.current = tops;
    previousOrder.current = orderKey;

    if (!orderChanged || previous.size === 0) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;

    const frames = [];
    rowRefs.current.forEach((node, id) => {
      if (!node) return;
      const before = previous.get(id);
      const after = tops.get(id);
      if (!Number.isFinite(before) || !Number.isFinite(after)) return;

      const delta = before - after;
      if (Math.abs(delta) < 1) return;

      const pending = flipTimers.current.get(id);
      if (pending) window.clearTimeout(pending);

      node.style.transition = "none";
      node.style.transform = `translateY(${delta}px)`;
      void node.offsetHeight;
      frames.push(
        window.requestAnimationFrame(() => {
          node.style.transition = "transform 0.48s cubic-bezier(0.22, 0.8, 0.24, 1)";
          node.style.transform = "";
          const timer = window.setTimeout(() => {
            node.style.transition = "";
            node.style.transform = "";
            flipTimers.current.delete(id);
          }, 520);
          flipTimers.current.set(id, timer);
        })
      );
    });

    return () => frames.forEach((frame) => window.cancelAnimationFrame(frame));
  });

  return (id) => (node) => {
    if (node) rowRefs.current.set(id, node);
    else rowRefs.current.delete(id);
  };
}

function StandingRow({
  entry,
  rank,
  index,
  isTopSeed,
  isCurrent,
  registerRow,
  scoreFormat,
  scoreLabel,
  problemsTotal,
  currentTeamLabel,
}) {
  const movement = getMovement(entry, rank);
  const movementTone = movement > 0 ? "up" : movement < 0 ? "down" : "flat";
  const MoveIcon = movement > 0 ? ArrowUp : ArrowDown;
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
  const breakdown = entry.solvedByDifficulty;
  const hasBreakdown =
    breakdown &&
    ["easy", "medium", "hard"].every((level) => Number.isFinite(breakdown[level]));
  const solvedBreakdown = hasBreakdown
    ? `${breakdown.easy} easy · ${breakdown.medium} medium · ${breakdown.hard} hard`
    : null;
  const solvedDescription = `${
    Number.isFinite(totalProblems)
      ? `${solved} of ${totalProblems} problems solved`
      : `${solved} problems solved`
  }${solvedBreakdown ? ` (${solvedBreakdown})` : ""}`;

  return (
    <li
      ref={registerRow(entry.id)}
      className={cn(
        "cns-row",
        isTopSeed ? "cns-row--top" : "cns-row--lower",
        isCurrent && "cns-row--current"
      )}
      style={{ "--cns-row-index": index }}
      data-team-id={entry.id}
      data-current={isCurrent || undefined}
    >
      <span className="cns-rank" aria-label={`Rank ${rank}`}>
        {String(rank).padStart(2, "0")}
      </span>

      <div className="cns-team">
        <CinematicEmblem team={entry} size={42} decorative />
        <div className="cns-team-copy">
          <div className="cns-team-line">
            <span className="cns-team-name">{entry.name}</span>
            {isCurrent && (
              <span className="cns-you">
                <span className="cns-you-dot" aria-hidden="true" />
                {currentTeamLabel}
              </span>
            )}
          </div>
          {members.length > 0 && (
            <span className="cns-members" aria-label={members.join(" and ")}>
              {members.map((member, memberIndex) => (
                <span
                  key={`${member}-${memberIndex}`}
                  className="cns-member"
                  aria-hidden="true"
                >
                  {member}
                </span>
              ))}
            </span>
          )}
        </div>
      </div>

      <span
        className="cns-solved"
        aria-label={solvedDescription}
        title={
          hasBreakdown
            ? `Easy ${breakdown.easy} · Medium ${breakdown.medium} · Hard ${breakdown.hard}`
            : undefined
        }
      >
        <b>{solved}</b>
        {Number.isFinite(totalProblems) && (
          <span className="cns-solved-total">
            /{totalProblems}
            <span className="cns-solved-word"> solved</span>
          </span>
        )}
      </span>

      <span
        className={cn("cns-move", `cns-move--${movementTone}`)}
        aria-label={movementLabel(movement)}
        title={movementLabel(movement)}
      >
        {movement === 0 ? (
          <span className="cns-move-flat" aria-hidden="true">
            —
          </span>
        ) : (
          <>
            <MoveIcon size={12} strokeWidth={2.6} aria-hidden="true" />
            <span aria-hidden="true">{Math.abs(movement)}</span>
          </>
        )}
      </span>

      <span className="cns-points" aria-label={`${points} ${scoreLabel.toLowerCase()}`}>
        {points}
        <span className="cns-points-unit">pts</span>
      </span>
    </li>
  );
}

/**
 * Unified cinematic standings board. All data arrives through props so a
 * future ranking feed can supply fresh entries, seed counts or a new current
 * team without touching the component.
 */
export function CinematicScoreboard({
  entries = [],
  title = "Preliminary standings",
  maxEntries = 16,
  currentTeamId,
  highSeedCount = 8,
  problemsTotal,
  scoreFormat = defaultPointsFormat,
  scoreLabel = "Points",
  rankColumnLabel = "Rank",
  teamColumnLabel = "Team / Investigators",
  solvedColumnLabel = "Solved",
  movementColumnLabel = "Move",
  pointsColumnLabel,
  currentTeamLabel = "Your team",
  advanceLabel,
  live = false,
  className,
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
  const highSeedEnd = String(highCount).padStart(2, "0");
  const lowSeedStart = String(highCount + 1).padStart(2, "0");
  const totalSeedEnd = String(orderedEntries.length).padStart(2, "0");
  const advanceText = advanceLabel ?? `All ${orderedEntries.length} teams advance to knockout`;
  const orderKey = orderedEntries.map((entry) => entry.id).join("|");
  const registerRow = useFlipRows(orderKey);

  const rows = [];
  orderedEntries.forEach((entry, index) => {
    if (index === highCount && highCount > 0 && index < orderedEntries.length) {
      rows.push(
        <li key="seed-cut" className="cns-cut" aria-hidden="true">
          <span className="cns-cut-tag">High seeds 01–{highSeedEnd}</span>
          <span className="cns-cut-rule" />
          <span className="cns-cut-note">
            <ArrowRight size={10} strokeWidth={2.4} />
            <span className="cns-cut-low">
              Low seeds {lowSeedStart}–{totalSeedEnd}
            </span>
            <span className="cns-cut-dot">·</span>
            <span className="cns-cut-advance">{advanceText}</span>
          </span>
          <span className="cns-cut-rule" />
        </li>
      );
    }

    const isCurrent =
      entry.isCurrentTeam === true ||
      (currentTeamId != null && String(entry.id) === String(currentTeamId));

    rows.push(
      <StandingRow
        key={entry.id}
        entry={entry}
        rank={entry.rank}
        index={index}
        isTopSeed={index < highCount}
        isCurrent={isCurrent}
        registerRow={registerRow}
        scoreFormat={scoreFormat}
        scoreLabel={scoreLabel}
        problemsTotal={problemsTotal}
        currentTeamLabel={currentTeamLabel}
      />
    );
  });

  return (
    <div
      data-slot="cinematic-scoreboard"
      className={cn("cns", className)}
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className="cns-sr">
        {title}
      </h2>

      <div className="cns-cols" aria-hidden="true">
        <span>{rankColumnLabel}</span>
        <span className="cns-col-team">{teamColumnLabel}</span>
        <span className="cns-col-number">{solvedColumnLabel}</span>
        <span className="cns-col-move">{movementColumnLabel}</span>
        <span className="cns-col-number">{pointsColumnLabel ?? scoreLabel}</span>
      </div>

      <ol className="cns-rows" aria-live={live ? "polite" : undefined}>
        {rows}
      </ol>
    </div>
  );
}

export default CinematicScoreboard;
