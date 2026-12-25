import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { loadConfig } from "./env.js";

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

dotenv.config({
  path: path.join(backendRoot, ".env"),
  quiet: true,
});

export const config = loadConfig(process.env);
