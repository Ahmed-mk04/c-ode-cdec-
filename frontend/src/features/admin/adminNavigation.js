import { Activity, BookOpen, Boxes, ClipboardList, FileCode2, Flag, Gauge, LayoutDashboard, ListChecks, MonitorPlay, Settings2, SlidersHorizontal, Swords, Trophy, Users } from 'lucide-react';

// Route identifiers are local shell view keys, not routes or permissions.
export const ADMIN_NAVIGATION = [
  { label: 'COMMAND', items: [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'competition', label: 'Competition Control', icon: Gauge },
  ] },
  { label: 'MANAGEMENT', items: [
    { id: 'teams', label: 'Teams Management', icon: Users },
    { id: 'challenges', label: 'Challenges Management', icon: FileCode2 },
    { id: 'tests', label: 'Test Cases', icon: ListChecks },
    { id: 'scoring', label: 'Scoring Settings', icon: SlidersHorizontal },
    { id: 'waves', label: 'Challenge Waves', icon: Boxes },
    { id: 'submissions', label: 'Submissions', icon: ClipboardList },
  ] },
  { label: 'TOURNAMENT', items: [
    { id: 'tournament', label: 'Tournament Control', icon: Swords },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  ] },
  { label: 'BROADCAST', items: [
    { id: 'projector', label: 'Projector Control', icon: MonitorPlay },
    { id: 'championship', label: 'Championship Control', icon: Flag },
  ] },
  { label: 'SYSTEM', items: [
    { id: 'rules', label: 'Rules Management', icon: BookOpen },
    { id: 'settings', label: 'Settings', icon: Settings2 },
    { id: 'activity', label: 'Activity Logs', icon: Activity },
  ] },
];
