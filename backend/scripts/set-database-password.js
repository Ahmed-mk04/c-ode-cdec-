// Asks for the Supabase password without displaying it, tests the connection
// and saves the complete address in .env.live. Nothing is sent anywhere else.
//   node backend/scripts/set-database-password.js '<address with the [YOUR-…-PASSWORD] placeholder>'
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPgDatabase } from "../src/live/database.js";

const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.env.live");
const template = process.argv[2] ?? "";
const PLACEHOLDER = /\[YOUR-[A-Z-]*PASSWORD\]/;
if (!/^postgres(ql)?:\/\/[^:]+:\[[A-Z-]+\]@/.test(template) || !PLACEHOLDER.test(template)) {
  console.error("Adresse Supabase manquante ou incorrecte.");
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const { stdin } = process;
    let value = "";
    stdin.setRawMode?.(true);
    stdin.setEncoding("utf8");
    const read = (text) => {
      for (const char of text) {
        if (char === "\u0003") process.exit(1);
        if (char === "\r" || char === "\n") {
          stdin.off("data", read);
          stdin.setRawMode?.(false);
          stdin.pause();
          process.stdout.write("\n");
          // Some terminals wrap pasted text in these markers.
          resolve(value.replace(/\[20[01]~/g, "").trim());
          return;
        }
        if (char === "\u007f") value = value.slice(0, -1);
        else if (char >= " ") value += char;
      }
    };
    stdin.on("data", read);
    stdin.resume();
  });
}

const password = await askHidden("Collez le mot de passe Supabase (il reste invisible), puis Entrée : ");
if (!password) {
  console.error("Aucun mot de passe reçu. Recommencez.");
  process.exit(1);
}
const address = template.replace(PLACEHOLDER, () => encodeURIComponent(password));
const database = createPgDatabase({ connectionString: address, max: 1 });
try {
  await database.query("select 1");
} catch (error) {
  console.error(/password|SASL|authentication/i.test(error.message)
    ? "❌ Mot de passe refusé par Supabase. Vérifiez-le et recommencez."
    : `❌ Connexion impossible (${error.code ?? "erreur"}). Attendez une minute et recommencez.`);
  process.exit(1);
}
await database.close();
const lines = readFileSync(file, "utf8").split("\n");
const index = lines.findIndex((line) => line.startsWith("DATABASE_URL="));
if (index < 0) lines.unshift(`DATABASE_URL=${address}`);
else lines[index] = `DATABASE_URL=${address}`;
writeFileSync(file, lines.join("\n"), { mode: 0o600 });
console.log("✅ La base Supabase est reliée. Vous pouvez revenir dans Claude.");
