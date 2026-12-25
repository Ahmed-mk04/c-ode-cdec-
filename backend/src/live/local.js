// Runs the whole API on one computer: `npm run live` (rehearsal or fallback).
// Without DATABASE_URL, data is kept in backend/.data by an embedded PostgreSQL.
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import dotenv from "dotenv";
import { createEmbeddedDatabase } from "./database.js";
import { createLiveApp } from "./app.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
dotenv.config({ path: path.join(root, ".env.live"), quiet: true });
const database = process.env.DATABASE_URL ? undefined : await createEmbeddedDatabase(process.env.LIVE_DATA ?? path.join(root, "backend/.data"));
const api = createLiveApp({ database });
const site = express();
site.disable("x-powered-by");
site.use((req, res, next) => (req.path.startsWith("/api/") ? api(req, res, next) : next()));
const files = path.join(root, "frontend/dist");
site.use(express.static(files));
site.use((_req, res) => res.sendFile(path.join(files, "index.html")));
const port = Number(process.env.PORT) || 5050;
const server = site.listen(port, () => process.stdout.write(`C-ODE: http://localhost:${port}\n`));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.close(async () => { await database?.close(); process.exit(0); }));
