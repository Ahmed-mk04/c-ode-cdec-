// Fictional preview data for the C-ODE preliminary leaderboard only.
// Team identities are shared with the tournament bracket preview.
import { teams as bracketTeams } from "../bracket/previewData";

const teamProfiles = [
  {
    emblemCode: "CW",
    accent: "#F4E542",
    members: ["Maya Chen", "Arjun Patel"],
    solved: 12,
    points: 9840,
    previousRank: 3,
  },
  {
    emblemCode: "NS",
    accent: "#90CAD8",
    members: ["Elena Voss", "Idris Bello"],
    solved: 12,
    points: 9420,
    previousRank: 1,
  },
  {
    emblemCode: "BB",
    accent: "#E7C77E",
    members: ["Sofia Marino", "Kenji Watanabe"],
    solved: 12,
    points: 9110,
    previousRank: 4,
  },
  {
    emblemCode: "ST",
    accent: "#7CD9C1",
    members: ["Noor Haddad", "Theo Lindqvist"],
    solved: 11,
    points: 8760,
    previousRank: 2,
  },
  {
    emblemCode: "LL",
    accent: "#FF9F91",
    members: ["Amara Okafor", "Lucas Ferreira"],
    solved: 11,
    points: 8430,
    previousRank: 5,
  },
  {
    emblemCode: "RS",
    accent: "#F4E542",
    members: ["Hana Kim", "Mateo Rivas"],
    solved: 11,
    points: 8020,
    previousRank: 8,
  },
  {
    emblemCode: "DF",
    accent: "#B9A7EE",
    members: ["Zara Malik", "Felix Braun"],
    solved: 10,
    points: 7680,
    previousRank: 6,
  },
  {
    emblemCode: "VZ",
    accent: "#90CAD8",
    members: ["Imani Brooks", "Ravi Deshmukh"],
    solved: 10,
    points: 7340,
    previousRank: 10,
  },
  {
    emblemCode: "CA",
    accent: "#E7C77E",
    members: ["Anika Sharma", "Jonas Weber"],
    solved: 10,
    points: 6920,
    previousRank: 7,
  },
  {
    emblemCode: "SL",
    accent: "#7CD9C1",
    members: ["Leila Farouk", "Owen Gallagher"],
    solved: 9,
    points: 6550,
    previousRank: 12,
  },
  {
    emblemCode: "DG",
    accent: "#FF9F91",
    members: ["Camila Torres", "Daichi Mori"],
    solved: 9,
    points: 6180,
    previousRank: 9,
  },
  {
    emblemCode: "BL",
    accent: "#F4E542",
    members: ["Nia Thompson", "Tomas Novak"],
    solved: 8,
    points: 5740,
    previousRank: 15,
  },
  {
    emblemCode: "NW",
    accent: "#B9A7EE",
    members: ["Priya Nair", "Simon Park"],
    solved: 8,
    points: 5310,
    previousRank: 11,
  },
  {
    emblemCode: "KC",
    accent: "#90CAD8",
    members: ["Layla Mansour", "Viktor Petrov"],
    solved: 7,
    points: 4880,
    previousRank: 13,
  },
  {
    emblemCode: "DC",
    accent: "#E7C77E",
    members: ["Jade Laurent", "Samir Qureshi"],
    solved: 6,
    points: 4260,
    previousRank: 16,
  },
  {
    emblemCode: "SX",
    accent: "#7CD9C1",
    members: ["Ruby Sinclair", "Emeka Obi"],
    solved: 5,
    points: 3940,
    previousRank: 14,
  },
];

export const demoStandings = bracketTeams.map((team, index) => ({
  id: String(team.id),
  rank: index + 1,
  name: team.name,
  ...teamProfiles[index],
}));

export const demoPhases = [
  {
    id: "registration",
    label: "Registration",
    detail: "16 teams confirmed",
    status: "complete",
  },
  {
    id: "case-briefing",
    label: "Case Briefing",
    detail: "Rules and case files issued",
    status: "complete",
  },
  {
    id: "global-ranking",
    label: "Global Ranking",
    detail: "Preliminary scoring live",
    status: "current",
  },
  {
    id: "knockout",
    label: "Knockout Stage",
    detail: "All 16 seeds enter the bracket",
    status: "upcoming",
  },
  {
    id: "grand-final",
    label: "Grand Final",
    detail: "Champion case decided",
    status: "upcoming",
  },
];

export const demoConfig = {
  currentPhaseId: "global-ranking",
  currentTeamId: "4",
  highSeedCount: 8,
  problemsTotal: 12,
  initialTimerSeconds: 11 * 3600 + 47 * 60 + 12,
  stats: {
    registeredTeams: 16,
    participants: 32,
  },
  updatedLabel: "Snapshot refreshed just now",
};
