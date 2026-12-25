// Plays a one-minute competition on the real site, with the real judge, then
// erases it. Refuses to start when the site already contains anything.
//   node --env-file=.env.live backend/scripts/check-site.js
import { randomBytes, randomUUID } from "node:crypto";

const { SITE_URL: site, ADMIN_PASSWORD: password, ADMIN_LOGIN: login = "admin" } = process.env;
const TEAMS = 16;
const say = (text) => console.log(text);
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const seconds = (ms) => `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
const problem = (message) => Object.assign(new Error(message), { expected: true });

function client() {
  let cookie = "";
  const known = {};
  const state = {};
  const call = async (path, body) => {
    const response = await fetch(new URL(`/api${path}`, site), {
      method: body ? "POST" : "GET", signal: AbortSignal.timeout(40_000),
      headers: { "Content-Type": "application/json", "x-c-ode": "1", cookie }, body: body && JSON.stringify(body),
    }).catch(() => { throw problem("Le site ne répond pas. Vérifiez Internet."); });
    cookie = response.headers.getSetCookie()[0]?.split(";")[0] ?? cookie;
    const data = await response.json().catch(() => null);
    if (!response.ok) throw Object.assign(problem(data?.error?.message ?? `Réponse ${response.status}`), { code: data?.error?.code });
    state.encoding = response.headers.get("content-encoding") ?? state.encoding;
    return data;
  };
  const absorb = (sync) => {
    for (const [key, { hash, value }] of Object.entries(sync.keys)) { known[key] = hash; state[key] = value && JSON.parse(value); }
  };
  return {
    state, call,
    login: (name, secret) => call("/auth/login", { name, password: secret }),
    logout: () => call("/auth/logout", {}),
    async sync() { absorb(await call("/sync", { known })); },
    async command(target, method, ...args) {
      const answer = await call("/command", { target, method, args, known });
      absorb(answer.sync);
      return answer.result;
    },
  };
}

const definition = { name: "addOne", parameters: [{ name: "value", type: "integer" }], returnType: "integer" };
const challenge = {
  id: "TEST-ADD-ONE", title: "Test", difficulty: "Easy", phase: "phase-one", wave: "Test", statement: "Add one.", constraints: "None.",
  examples: [{ input: "1", output: "2", explanation: "One more." }], function: definition, templates: {},
  reference: { language: "python", solution: "def addOne(value): return value + 1" },
  publicTests: [{ args: [1], expected: 2 }], hiddenTests: [{ args: [41], expected: 42 }], comparison: { mode: "exact", tolerance: 0 },
  scoring: { initialPoints: 100, decayInterval: 300, decayAmount: 10, minimumPoints: 10, wrongPenalty: 0 },
};
const right = { python: "return value + 1", c: "return value + 1; }", cpp: "return value + 1; }" };

async function send(team, language, body) {
  const item = team.state.published.find(({ id }) => id === challenge.id);
  const { generateStarter } = await import("../../frontend/src/features/admin/challenges/languages.js");
  const declaration = generateStarter(item.function, language).split("\n").find((line) => line.includes("addOne"));
  const id = randomUUID();
  const startedAt = Date.now();
  await team.call("/submissions", {
    id, challengeId: item.id, phase: "phase-one", language, declaration, attemptId: null,
    code: `${declaration}\n    ${body}\n`,
  });
  for (;;) {
    await wait(400);
    const answer = await team.call(`/jobs/${id}`);
    if (answer.status === "done") return { verdict: answer.result.verdict, points: answer.delta, ms: Date.now() - startedAt };
    if (Date.now() - startedAt > 60_000) throw problem("Le PC juge ne répond pas. Lancez Demarrer-le-juge.command, attendez « Judge ready », puis recommencez.");
  }
}

async function erase(admin) {
  await admin.command("competition", "resetCompetition");
  for (const { id } of admin.state.teams.teams) await admin.command("teams", "remove", id);
  for (const { id } of [...admin.state.published]) await admin.command("challenges", "remove", id);
  for (const { id } of [...admin.state.context.waves]) await admin.command("competition", "removeWave", id);
}

const isEmpty = ({ teams, published, context }) =>
  !teams?.teams?.length && !published?.length && !context?.waves?.length && (context?.phase ?? "preparation") === "preparation";

const admin = client();
let mine = false;
let failed = false;
try {
  say(`Site : ${site}`);
  await admin.login(login, password).catch((error) => {
    throw error.code === "SESSION_ACTIVE" ? problem("L'admin est déjà connecté ailleurs. Déconnectez-le, puis recommencez.") : error;
  });
  await admin.sync();
  say("✅ Connexion admin");
  if (!isEmpty(admin.state)) throw problem("Le site contient déjà des équipes, des vagues ou des challenges. Test annulé : rien n'a été modifié.");
  mine = true;

  await admin.command("competition", "addWave", "Test");
  await admin.command("challenges", "importChallenges", [challenge], "published");
  const teams = [];
  for (let index = 1; index <= TEAMS; index += 1) {
    const secret = randomBytes(12).toString("hex");
    await admin.command("teams", "create", { name: `Test ${index}`, members: ["A", "B"], workstation: `T-${index}`, account: "Enabled", password: secret, emblem: "" });
    const team = client();
    await team.login(`Test ${index}`, secret);
    teams.push(team);
  }
  say(`✅ ${TEAMS} équipes de test connectées`);
  await admin.command("competition", "transition", "startPhaseOne");
  for (const wave of admin.state.context.waves.filter(({ unlocked }) => !unlocked)) await admin.command("competition", "unlockWave", wave.id);
  await wait(11_000); // the opening shown on every screen
  await Promise.all(teams.map((team) => team.sync()));

  const wrong = await send(teams[0], "python", "return value");
  if (wrong.verdict !== "wrong-answer") throw problem(`Une mauvaise réponse a reçu « ${wrong.verdict} ».`);
  say(`✅ Mauvaise réponse refusée par le juge (${seconds(wrong.ms)})`);
  await wait(3500);
  const languages = Object.keys(right);
  const results = await Promise.all(teams.map((team, index) => send(team, languages[index % 3], right[languages[index % 3]])));
  const accepted = results.filter(({ verdict }) => verdict === "accepted").length;
  if (accepted !== TEAMS) throw problem(`Seulement ${accepted} bonnes réponses acceptées sur ${TEAMS} : ${results.map(({ verdict }) => verdict).join(", ")}`);
  say(`✅ ${TEAMS} bonnes réponses envoyées en même temps : ${accepted} acceptées (Python, C, C++)`);
  say(`   La plus rapide : ${seconds(Math.min(...results.map(({ ms }) => ms)))}, la plus lente : ${seconds(Math.max(...results.map(({ ms }) => ms)))}`);

  const times = [];
  for (let round = 0; round < 5; round += 1) {
    await Promise.all(teams.map(async (team) => { const at = Date.now(); await team.sync(); times.push(Date.now() - at); }));
  }
  times.sort((a, b) => a - b);
  say(`✅ Mise à jour des écrans : ${times[times.length >> 1]} ms en général, ${times.at(-1)} ms au pire`);
  delete admin.state.encoding;
  await admin.call("/sync", { known: {} });
  say(`   Compression : ${admin.state.encoding ?? "aucune"}`);
} catch (error) {
  failed = true;
  say(`\n❌ ${error.expected ? error.message : error.stack}`);
} finally {
  if (mine) {
    try {
      await admin.sync();
      await erase(admin);
      say(isEmpty(admin.state) ? "✅ Données de test effacées" : "❌ Il reste des données de test : dites-le à Claude.");
    } catch (error) { failed = true; say(`❌ Les données de test n'ont pas pu être effacées : ${error.message}`); }
  }
  await admin.logout().catch(() => {});
}
say(failed ? "\nLe contrôle n'est pas réussi." : "\n✅ Tout marche. Le site est prêt.");
process.exit(failed ? 1 : 0);
