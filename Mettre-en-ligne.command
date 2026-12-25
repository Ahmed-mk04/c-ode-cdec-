#!/bin/zsh
# Met C-ODE en ligne sur Vercel, ou met à jour le site déjà en ligne.
# Les mots de passe vont de .env.live à Vercel sans être affichés.
cd "${0:A:h}"
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin" VERCEL_TELEMETRY_DISABLED=1
PROJECT=c-ode
SECRETS=(DATABASE_URL ADMIN_PASSWORD PROJECTOR_PASSWORD JUDGE_TOKEN)
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
stop() { print "\n❌ $1"; [[ -s "$work/log" ]] && tail -15 "$work/log"; exit 1; }
vercel() { npx --yes vercel@69.10.0 "$@"; }
address() {
  vercel projects list --json 2>/dev/null | node -e '
    const list = JSON.parse(require("fs").readFileSync(0, "utf8"));
    const project = (list.projects ?? list).find((item) => item.name === process.argv[1]);
    if (project) console.log(project.latestProductionUrl || "none");' "$PROJECT"
}

command -v node >/dev/null || stop "Node.js n'est pas installé (https://nodejs.org)."
[[ -f .env.live ]] || stop "Le fichier .env.live manque (voir docs/GUIDE_HEBERGEMENT.md)."
for name in $SECRETS; do grep -q "^$name=." .env.live || stop "$name est vide dans .env.live."; done
account=$(vercel whoami 2>"$work/log" | tail -1)
[[ -n "$account" ]] || stop "Ce Mac n'est pas connecté à Vercel. Lancez : npx vercel login"

print "Compte Vercel : $account"
print "Projet        : $PROJECT (vos autres projets ne sont pas touchés)"
print -n "\nAppuyez sur Entrée pour mettre le site en ligne, ou Ctrl+C pour annuler. "
read -r || exit 1

print "\n1/4  Préparation du projet…"
if [[ -z "$(address)" ]]; then vercel projects create "$PROJECT" >"$work/log" 2>&1 || stop "Le projet n'a pas pu être créé."; fi
print "2/4  Envoi des réglages secrets…"
grep -E "^(${(j:|:)SECRETS})=" .env.live | vercel env set --file - --environment production --type secret --force --project "$PROJECT" >"$work/log" 2>&1 \
  || stop "Les réglages n'ont pas pu être envoyés."
print "3/4  Mise en ligne (2 à 3 minutes)…"
# Only the project's own files: nothing private or unfinished leaves this Mac.
mkdir "$work/site" && git ls-files -z | tar -c --null -T - -f - | tar -x -C "$work/site" || stop "Les fichiers n'ont pas pu être préparés."
vercel deploy --cwd "$work/site" --project "$PROJECT" --prod --yes >"$work/log" 2>&1 || stop "Vercel n'a pas pu construire le site."
print "4/4  Vérification…"
url=$(address)
[[ "$url" == https://* ]] || stop "L'adresse du site est introuvable. Regardez sur vercel.com."
for attempt in {1..10}; do health=$(curl -s -m 20 "$url/api/health"); [[ "$health" == *'"ok":true'* ]] && break; sleep 3; done
[[ "$health" == *'"ok":true'* ]] || stop "Le site est en ligne ($url) mais son serveur répond : ${health:0:300}"
sed -i '' "s|^SITE_URL=.*|SITE_URL=$url|" .env.live
print "\n✅ C-ODE est en ligne : $url"
print "   Le PC juge utilisera cette adresse : lancez Demarrer-le-juge.command."
