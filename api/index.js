// Vercel entry point: every /api/… request arrives here.
import { createLiveApp } from "../backend/src/live/app.js";

export default createLiveApp();
