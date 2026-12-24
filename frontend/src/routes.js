import { House, Code, Swords, Trophy, BookOpen, Users } from 'lucide-react';

export const routes = [
  { path: '/', label: 'Home', icon: House },
  { path: '/arena', label: 'Arena', icon: Code },
  { path: '/brackets', label: 'Brackets', icon: Swords },
  { path: '/leaderboard', label: 'Ranking', icon: Trophy },
  { path: '/rules', label: 'Rules', icon: BookOpen },
  { path: '/team', label: 'My Team', icon: Users },
];

export const adminRoutes = [
  { path: '/arena', label: 'Arena', icon: Code },
  { path: '/brackets', label: 'Bracket', icon: Swords },
  { path: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { path: '/rules', label: 'Rules', icon: BookOpen },
];
