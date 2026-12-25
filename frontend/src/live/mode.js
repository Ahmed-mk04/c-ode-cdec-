// LIVE: the published site, connected to the real server. Development keeps the
// browser-only simulation, unless VITE_LIVE=1 is set.
// Written so that the build removes the simulation from the published files.
export const LIVE = import.meta.env?.PROD === true || import.meta.env?.VITE_LIVE === '1';
export const SIMULATION = import.meta.env?.DEV === true && !LIVE;
export const AVAILABLE = LIVE || SIMULATION;
// Same place, same style: only the sentence changes once the server is real.
export const wording = (simulated, live) => (LIVE ? live : simulated);
