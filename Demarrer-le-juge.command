#!/bin/zsh
# Double-cliquer pour transformer ce Mac en PC juge. Fermer la fenêtre l'arrête.
cd "${0:A:h}"
stop() { print "\n❌ $1"; print "Appuyez sur Entrée pour fermer."; read -r; exit 1; }
[[ -f "$HOME/.c-ode-juge/env.sh" ]] && source "$HOME/.c-ode-juge/env.sh"
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
command -v node >/dev/null || stop "Node.js n'est pas installé (https://nodejs.org)."
[[ -f .env.live ]] || stop "Le fichier .env.live manque (voir docs/GUIDE_HEBERGEMENT.md)."

print "1/3  Démarrage de la boîte fermée (environ 30 secondes la première fois)…"
if ! docker info >/dev/null 2>&1; then
  if command -v colima >/dev/null; then
    # --mount none : le code des participants ne voit aucun fichier de ce Mac.
    colima start --mount none --ssh-config=false --activate=false >/tmp/c-ode-juge.log 2>&1 || stop "La boîte fermée ne démarre pas. Détails : /tmp/c-ode-juge.log"
  else stop "Docker n'est pas démarré. Ouvrez Docker Desktop puis recommencez."; fi
fi
print "2/3  Vérification du juge…"
docker image inspect c-ode-judge >/dev/null 2>&1 || docker build -t c-ode-judge judge || stop "Le juge n'a pas pu être préparé. Vérifiez Internet."
print "3/3  Connexion au site : $(sed -n 's/^SITE_URL=//p' .env.live)"
print "\n✅ Laissez cette fenêtre ouverte, le Mac branché et l'écran du portable ouvert.\n"
# caffeinate empêche la mise en veille tant que le juge travaille.
caffeinate -is node --env-file=.env.live judge/worker.js || stop "Le juge s'est arrêté (voir le message ci-dessus)."
