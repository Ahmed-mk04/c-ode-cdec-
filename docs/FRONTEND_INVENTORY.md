# Frontend source inventory

Companion to [FRONTEND_HANDOVER.md](FRONTEND_HANDOVER.md), audited 2026-12-24.
Paths below are relative to `frontend/src/`. This covers every JSX source file
and the supporting JS modules. Colocated CSS is part of each component's design
contract; do not replace styling during service integration. File presence is
not proof a component is routed. Private fixture contents are intentionally not
copied here.

## Final preservation classification

Root `CLAUDE.md` is mandatory. All routed pages, presentation components, CSS,
fonts/icons/branding, audio/control details, navigation/admin controls and
approved competition behavior below are protected. Mock adapters, query-role
selection, simulations and browser authority are replaceable, not requirements.

The single functional exception is the inspected external execution system:
submission/solution format, starter conventions, test schema/evaluation,
languages and execution DTOs may adapt as technically necessary. Function/
typed-parameter/protected-signature modules below describe BEFORE implementation,
not constraints on that backend. Arena layout/editor/controls and Run/Submit/
Results presentation stay protected. Competition scoring/penalties/cooldowns/
timers/access/tournament/Sudden Death are never part of the exception.
No backend stack is mandated. Outside the exception only necessary connectivity,
auth transport/subscriptions/state/mock-persistence changes are allowed without
explicit owner approval. No whole folder is exempt from preservation.

Source/asset hashes and real screenshot coverage are under
`docs/frontend-baseline/2026-12-24/`; reproduction/acceptance instructions are in
`docs/FRONTEND_PRESERVATION_BASELINE.md`. Existing gap/legacy/unrouted labels
remain limitations, not permission to remove approved features or add controls.

## Entry, branding, home and common visual components

| Source | Components / responsibility |
| --- | --- |
| `main.jsx`, `App.jsx`, `routes.js` | StrictMode mount, App/AppRoutes, lazy pathname routing, nav labels; local top-level music/VS/results |
| `components/GlassLogoReveal.jsx`, `GlassLogoRevealCOde.jsx` | GlassIconReveal/GlassReveal21st and branded reveal engine |
| `components/IntroAnimation.jsx`, `HomeSections.jsx` | Initial logo flow and homepage composition |
| `components/COdeHero.jsx`, `HeroPreview.jsx` | Branded hero and generic external-image preview |
| `components/COdeNavBar.jsx` | Shared TEAM/ADMIN navigation, not auth |
| `components/InvestigationDeck.jsx`, `investigationCards.js`, `MobiusPreview.jsx` | Branded evidence-card deck/content and original carousel preview |
| `lib/utils.js` | Shared utility helpers |
| `assets/c-ode-icon.svg`, `assets/logos/*` | Imported branding; white logo has `.svg.svg` filename |

### `components/ui/` JSX files

| Source basename | Responsibility |
| --- | --- |
| `bottom-nav-bar` | Original BottomNavBar |
| `cinematic-phase-track` | CinematicPhaseTrack |
| `cinematic-scoreboard` | CinematicEmblem, StandingRow, CinematicScoreboard |
| `code-leaderboard` | TeamEmblem, StandingRow, COdeLeaderboard |
| `competition-phases` | CompetitionPhases |
| `edge-blur-marquee-hero` | EdgeBlurMarqueeHero |
| `knockout-bracket` | Result/TeamRow/MatchCard/KnockoutBracket |
| `liquid-glass-mobius-carousel` | Carousel/player, DeckCarousel/CardFace/CardReveal/DeckPlayer, cover/gallery internals |
| `upstash-leaderboard` | Generic TrophyIcon/CrownIcon/UpstashLeaderboard, no connected Upstash service |

## Cinematic implementation and preview wrappers

| Source | Components / modules |
| --- | --- |
| `components/battle-intro/BattleIntro.jsx` | BattleIntro; TapeRow/MatchDetect/Dossier/VsStage/Standby/Countdown/InvestigationBegins internal scenes |
| `components/battle-intro/BattleIntroGraphics.jsx` | FingerprintGlyph, Barcode, BloodSplash, SlashMark |
| `components/battle-intro/battleIntroAudio.js` | Existing procedural cinematic audio controller; no service integration |
| `components/battle-victory/BattleVictory.jsx` | Dossier/BattleVictory, score/winner/transfer/elimination presentation |
| `components/phase-leader/PhaseLeaderReveal.jsx`, `phaseLeaderAudio.js` | Frozen leader visual and existing audio controller |
| `components/champion-reveal/ChampionReveal.jsx` | Controlled stages, PlacementSparks, stage ready/completion/audio callbacks |
| `components/champion-reveal/ChampionshipCard.jsx` | Crown/Engraving/card artwork |
| `components/champion-reveal/ChampionshipPodium.jsx` | Three-place stepped podium |
| `components/champion-reveal/championAudio.js`, `championAudio.test.js` | Supplied recording playback, buses/ducking/ownership; colocated unit tests |
| `components/cinematic/CinematicEffects.jsx` | Shared cinematic effects |
| `features/battle-intro/BattleIntroPreview.jsx`, `previewData.js` | Isolated fictional opponents and replay controls |
| `features/battle-victory/BattleVictoryPreview.jsx` | Isolated result harness |
| `features/phase-leader/PhaseLeaderPreview.jsx` | Isolated leader harness |
| `features/champion-reveal/ChampionPreview.jsx` | Independent ceremony/audio controls and local preferences |

## Shared administration and supporting models

| Source | Responsibility / status |
| --- | --- |
| `features/admin/AdminUI.jsx` | StatusBadge, StatCard, FormField, SelectField, SearchField, FilterSelect, DataTable, Pagination, EmptyState, LoadingState, ErrorState, Modal, ConfirmDialog, Toast |
| `features/admin/UnifiedAdminSettings.jsx` | UnifiedAdminSettings/SettingsSections, exactly competition/teams/submissions |
| `features/admin/adminModel.js` | Role/model helpers, not role enforcement |
| `features/admin/sharedMock.js` | Shared adapter composition, subscribers, local recovery/expiry timers |
| `features/admin/challenges/ChallengesManagement.jsx` | ChallengeField, Editor, Importer, WaveEditor; default legacy wrapper is not a separate current route; named components reused by SharedArena |
| `features/admin/challenges/challengeModel.js` | Authoring/import validation, private/public projection adapters, synthetic import template and 90-case test registry |
| `features/admin/challenges/languages.js`, `waveAssignment.js` | Twenty starter schemas, scalar type mappings, portable names; stable wave resolution |
| `features/admin/teams/TeamsManagement.jsx` | SortLabel/RowMenu, roster filters/table/actions/CSV/print |
| `features/admin/teams/TeamDialogs.jsx` | TeamEmblem/TextField/PasswordField/TeamForm/TeamDetails/ActionsDialog/ResetForm/CredentialDialog/DistributionDialog |
| `features/admin/teams/mockTeamsAdapter.js`, `teamManagementData.js` | Local roster/session/credential simulation and table data/projections |
| `features/admin/competition/CompetitionControl.jsx` | Current unified lifecycle controls plus legacy non-unified rendering branch |
| `features/admin/competition/LeaderboardManagement.jsx` | Standings and AdjustmentForm/AdjustmentHistory; reused in shared leaderboard |
| `features/admin/competition/SubmissionsMonitoring.jsx` | Shared/demo source switch, filters/statistics/detail, no real judge |
| `features/admin/competition/SubmissionSource.jsx`, `submissionSource.js` | Escaped source display and tokenizer, never code execution |
| `features/admin/competition/competitionMock.js` | Browser authority simulation, scoring/requests/settlement/recovery, legacy presentation APIs |
| `features/admin/competition/competitionClock.js`, `lockSharedScores.js` | Display clocks and same-browser mutation serialization |
| `features/admin/competition/submissionData.js`, `submissionsDemo.js`, `simulationFixtures.js` | Safe display shaping and isolated fictional data |
| `features/admin/tournament/TournamentControl.jsx` | StageEditor/MatchInspector reused; default TournamentControl is a legacy unrouted manual-control wrapper |
| `features/admin/tournament/tournamentSchedule.js` | Seven-stage model/config/pause/attempt/closure persistence; legacy confirmResult retained |
| `features/admin/tournament/tournamentDemo.js` | Separate fictional rankings/challenges and confirmed seed projection |
| `features/admin/tournament/knockoutMatchScores.js`, `planStageFinalization.js` | Match-scoped ledger validation and automatic non-tied finalization plan |
| `features/admin/tournament/suddenDeath.js`, `teamMatchContext.js` | Tie-attempt rules and team-specific match/participation projections |
| `features/admin/rules/RulesManagement.jsx` | Old wrapper, not standalone current route; PublicRules owns current editing |

AdminShell/AdminDashboard/adminNavigation/mockAdminData/AdminPreview described
in old README text are absent; do not create them to satisfy stale documentation.
`competition/projectorStudio.css` remains, but no routed Broadcast Studio exists.

## Arena and code workspace

All paths in this section are under `features/arena-editor/` unless stated.

| Source | Components / responsibility |
| --- | --- |
| `SharedArena.jsx` | Role/team mock selection, authoring dialogs, official request bridge, context/waiting view |
| `ArenaEditor.jsx` | EditorFontSize/SolutionWorkspace/ArenaEditor, Run/Submit simulation, gates, case navigation |
| `CaseDirectory.jsx` | CaseCard/CaseDirectory, waves/stages/challenge controls |
| `CodeEditor.jsx` | Monaco, Python/C/C++ tokenizers, protected declaration, per-model view state |
| `EditorWorkspace.jsx` | PanelButton/EditorWorkspace/useWorkspaceLayout, resizable panes, focus/terminal controls |
| `ProblemFile.jsx` | Samples/RewardSummary/ProblemFile, statement, public examples, reward display |
| `Results.jsx` | Judgment/ResultsPanel, public outputs and aggregate status |
| `LiveMatchScoreboard.jsx`, `matchScoreboard.js` | Active own match identity/score view and safe projection |
| `ScoreboardBoundary.jsx` | Error boundary component |
| `SharedPractice.jsx` | Unrouted, incomplete practice wrapper; not a working production route |
| `sharedArenaData.js` | Full/private vs published directory display mapping, team eligibility/availability/scoped decay |
| `functionTemplates.js` | Older standalone fixture scaffolds (not full current import schema) |
| `drafts.js` | Unified/body/legacy draft migration without deleting older drafts |
| `challengeStore.js` | Local case progress/history persistence |
| `scoring.js` | Pure display reward/timing helpers; backend must own official values |
| `simulation.js` | Regex/bracket-based simulated Run/Submit and legacy interactive session helper; does not execute source |
| `previewData.js`, `mockConfig.js` | Standalone cases, fixture clock, configured sample scoring |
| `features/arena-layout/ArenaPreview.jsx` | Toolbar/CaseFile/Editor/Tests, older static design harness |
| `features/arena-layout/ArenaWorkspace.jsx` | Divider/ArenaWorkspace, older layout implementation |

## Bracket, rankings and event display

| Source | Components / responsibility |
| --- | --- |
| `features/bracket/SharedBracket.jsx` | Shared mock roles, seeding, assignment display, inspection; legacy confirmation branch remains |
| `features/bracket/BracketPreview.jsx` | Path/Overview/Navigation/Placements/BracketBoard/BracketPreview |
| `features/bracket/doubleElimination.js`, `previewData.js` | Exact 16-team/28-match routing; fictional scenarios separately |
| `features/leaderboard-c-ode/SharedLeaderboard.jsx` | Shared role projection into existing management UI |
| `features/leaderboard-c-ode/LeaderboardCOdePreview.jsx` | DemoTimer/LeaderboardCOdePreview, branded standalone demo |
| `features/leaderboard-c-ode/sharedStandings.js`, `previewData.js` | Official tie-order/draw projection and fictional rankings |
| `features/leaderboard/LeaderboardPreview.jsx`, `demoData.js` | Generic UpstashLeaderboardDemo/LeaderboardPreview; remote demo avatars |
| `features/leaderboard-cinematic/LeaderboardCinematicPreview.jsx`, `previewData.js` | CinematicCountdown/LeaderboardCinematicPreview and fixtures |
| `features/live-display/EventDisplayShell.jsx` | Deadline/FullscreenButton/EventDisplayShell |
| `features/live-display/LiveDisplayPreview.jsx`, `demoFeed.js` | SeedHeader/Standings/LiveDisplayPreview, simulated feed |

## Login, team identity and waiting

| Source | Components / responsibility |
| --- | --- |
| `features/login/LoginPreview.jsx` | Unconnected standalone login page |
| `features/login/TeamLogin.jsx` | LoginInput/SuccessView/TeamLogin, onAuthenticated hook; no session |
| `features/login/InvestigationBackground.jsx` | TapeGroup/InvestigationBackground, visual only |
| `features/login/mockAuth.js` | Independent fictional accounts and delayed credential match |
| `features/my-team/SharedMyTeam.jsx`, `sharedTeamProfile.js` | Shared own-profile stats/match projection |
| `features/my-team/MyTeamPage.jsx`, `MyTeamPreview.jsx`, `mockTeamData.js` | Presentational dossier and isolated scenario wrapper |
| `features/my-team/CaseHistory.jsx` | CaseRow/CaseHistory |
| `features/my-team/CompetitionStats.jsx`, `investigationProgress.js` | Stats and derived progress |
| `features/my-team/DossierPanel.jsx`, `StatTile.jsx`, `StatusPill.jsx`, `TeamEmblem.jsx`, `TeamIdentityCard.jsx` | Reusable dossier/identity primitives |
| `features/my-team/TournamentRecord.jsx` | MatchCard/TournamentRecord |
| `features/waiting-room/SharedWaitingRoom.jsx`, `sharedWaitingData.js` | SharedWaitingView/SharedWaitingRoom, contextual participation/clock/result mapping |
| `features/waiting-room/WaitingRoom.jsx`, `WaitingRoomPreview.jsx` | TeamMark/Radar/WaitingRoom, isolated preview |
| `features/waiting-room/mockWaitingData.js`, `waitingRoomModel.js` | Fictional contexts and permission/connection presentation model |
| `features/waiting-room/TeamMatchPresentation.jsx` | Page presentation/context wrapper |
| `features/waiting-room/TeamVSIntro.jsx`, `teamVSIntro.js` | Participant-targeted overlay, seen marker helpers |
| `features/waiting-room/TeamMatchResult.jsx`, `teamMatchResult.js` | Participant result claim/recovery/ack, legacy claim/time-window helpers |

## Rules, participant music and projector

| Source | Components / responsibility |
| --- | --- |
| `features/protocol/PublicRules.jsx` | Shared published rules/admin draft editor container |
| `features/protocol/ProtocolPage.jsx`, `ProtocolVisual.jsx` | Read-only document; Team/Format/Scoring/Submission/Sealed visual illustrations |
| `features/protocol/ProtocolPreview.jsx` | Existing older isolated wrapper, not explicitly mounted by App |
| `features/protocol/RulesEditor.jsx` | Local draft save dialog |
| `features/protocol/RulesOriginGate.jsx`, `rulesOrigin.js` | Preserve origin-specific preview data; fresh loopback redirect only |
| `features/protocol/rulesData.js`, `rulesRole.js` | Published document/settings filtering; DEV-only mock role selection |
| `features/protocol/mockRulesData.js`, `mockRulesStore.js` | Fictional published/draft LocalStorage document |
| `features/music/ParticipantMusic.jsx`, `participantMusic.js` | One audio element, local user preferences, mock global/team/cinematic policy |
| `features/projector/ProjectorApp.jsx` | Local Login/Ceremony/Waiting; three display pages; mock session and adapters |
| `features/projector/ceremony.js`, `phaseOneLeader.js`, `projectorRoutes.js` | Bounded keyboard stages, frozen official leader, demo/login allowlist |

## Tests, source assets and archived files

- Root `tests/*.test.js`: mock/domain/view-model regressions; see main handover
  for current counts and separate local backend tests.
- `tests/browser/*.mjs`: 16 existing Chrome regressions using their own contexts,
  imports/storage/clock manipulation; not real backend interoperability tests.
- `components/champion-reveal/championAudio.test.js`: separate controller tests,
  not matched by root test glob.
- `frontend/public/`: runtime images/fonts/audio (48 tracked files); `public/` at
  repository root contains original source copies, not Vite's public root.
- `C-ODE_Intro_Kit/`, `C-ODE_Leaderboard_Kit/`: tracked design reference files.
- `archive/unfinished-tournament-simulator/*`: non-executable preservation only;
  do not import or route. Keep old browser namespace untouched.
- Existing feature READMEs provide visual/component details; current correction
  notices and main handover take precedence over earlier route/storage claims.
