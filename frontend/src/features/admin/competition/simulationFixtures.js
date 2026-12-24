import { TOURNAMENT_STAGES } from '../tournament/tournamentSchedule.js';

export const simulationWaves = [
  { id: 'SIM-WAVE-01', name: 'Phase One · Signal Intake', unlocked: false },
  { id: 'SIM-WAVE-02', name: 'Phase One · Evidence Review', unlocked: false },
];

const challenge = (id, title, phase, assignment) => ({
  id, title, status: 'published', phase, ...(phase === 'knockout'
    ? { tournamentStage: assignment }
    : { waveId: simulationWaves[assignment].id, wave: simulationWaves[assignment].name }),
});

export const simulationChallenges = [
  ...Array.from({ length: 8 }, (_, index) => challenge(`SIM-P1-${String(index + 1).padStart(2, '0')}`, `Phase One Case ${index + 1}`, 'phase-one', index < 4 ? 0 : 1)),
  ...TOURNAMENT_STAGES.map((stage, index) => challenge(`SIM-KO-${String(index + 1).padStart(2, '0')}`, stage.name, 'knockout', index)),
];
