import { useEffect, useState } from "react";
import { motion, MotionConfig } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { CinematicEmblem, defaultPointsFormat } from "../../components/ui/cinematic-scoreboard";
import { cinematicConfig } from "../leaderboard-cinematic/previewData";
import EventDisplayShell from "./EventDisplayShell";
import { subscribeDemo } from "./demoFeed";

function SeedHeader({ high }) {
  return (
    <div className={`led-group ${high ? "led-high" : ""}`}>
      <strong>{high ? "High" : "Low"} seeds</strong>
      <span>Solved</span><span>Points</span>
    </div>
  );
}

export function Standings({ entries, gain, problemsTotal = cinematicConfig.problemsTotal }) {
  return (
    <section className="led-board" aria-label="Team standings">
      <SeedHeader high />
      <SeedHeader />
      <MotionConfig reducedMotion="user">
        <ol>
          {entries.map((team) => {
            const scoring = team.id === gain?.id;
            return (
              <motion.li
                key={team.id}
                layout="position"
                transition={{ layout: { duration: 0.65, ease: [0.22, 0.8, 0.24, 1] } }}
                className={`${team.rank <= cinematicConfig.highSeedCount ? "led-high" : ""} ${scoring ? "led-scored" : ""}`}
              >
                <b>{String(team.rank).padStart(2, "0")}</b>
                <CinematicEmblem team={team} decorative />
                <strong>{team.name}</strong>
                <span className="led-solved">
                  {team.solved}<small>/{problemsTotal}</small>
                  {scoring && <mark>+{gain.points} PTS</mark>}
                </span>
                <span className="led-points">{defaultPointsFormat(team.points)}</span>
              </motion.li>
            );
          })}
        </ol>
      </MotionConfig>
    </section>
  );
}

export default function LiveDisplayPreview({ subscribe = subscribeDemo }) {
  const [snapshot, setSnapshot] = useState(null);
  useEffect(() => subscribe(setSnapshot), [subscribe]);
  if (!snapshot) return null;
  const { entries, endsAt, gain, replay } = snapshot;
  return (
    <EventDisplayShell
      title="Global"
      accent="Ranking"
      endsAt={endsAt}
      demo={subscribe === subscribeDemo}
      footer={
        <span>
          <ArrowRight size="1.3em" />
          {replay ? "Demo replay · Standings reset" : `All ${entries.length} teams advance to the Round of 16`}
        </span>
      }
    >
      <Standings entries={entries} gain={gain} />
    </EventDisplayShell>
  );
}
