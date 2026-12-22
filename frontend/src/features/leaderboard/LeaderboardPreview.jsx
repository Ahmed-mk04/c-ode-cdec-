import { UpstashLeaderboard } from "../../components/ui/upstash-leaderboard";
import { demoEntries } from "./demoData";
import "./LeaderboardPreview.css";

export function UpstashLeaderboardDemo() {
  return (
    <div className="w-full max-w-md mx-auto p-4">
      <UpstashLeaderboard
        entries={demoEntries}
        title="Top Players"
        scoreLabel="Points"
      />
    </div>
  );
}

export default function LeaderboardPreview() {
  return (
    <main className="leaderboard-preview min-h-screen w-full overflow-x-hidden bg-background text-foreground">
      <UpstashLeaderboardDemo />
    </main>
  );
}
