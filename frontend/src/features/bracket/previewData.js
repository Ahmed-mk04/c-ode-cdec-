// Fictional teams and sample snapshots for the isolated preview only.
export const teams = [
  "Cipher Works", "Null Signal", "Byte Brigade", "Stack Trace",
  "Logic Labs", "Red Shift", "Dark Fiber", "Vector Zero",
  "Code Atlas", "Silent Loop", "Data Forge", "Binary Bloom",
  "Night Watch", "Kernel Crew", "Deep Cache", "Signal Lost",
].map((name, i) => ({ id: i + 1, name }));

const inProgress = {
  W1: [850, 620], W2: [640, 790], W3: [720, 560], W4: [680, 610],
  W5: [910, 670], W6: [590, 730], W7: [760, 540], W8: [630, 710],
  W9: [870, 740], W10: [660, 800], W11: [890, 700], W12: [780, 650],
  W13: [880, 760], W14: [690, 830],
  L1: [540, 670], L2: [710, 580], L3: [520, 640], L4: [690, 600],
  L5: [780, 620], L6: [630, 760], L7: [580, 700], L8: [740, 650],
  L9: [810, 720], L10: [610, 750], L11: [730, 660], L12: [570, 690],
};

export const snapshots = {
  "In progress": inProgress,
  Completed: {
    ...inProgress, W15: [930, 820], L13: [680, 790],
  },
};
