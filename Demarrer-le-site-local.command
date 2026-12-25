#!/bin/zsh
# Répétition sur ce Mac, sans Vercel ni Supabase. Fermer la fenêtre arrête le site.
cd "${0:A:h}"
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
stop() { print "\n❌ $1"; print "Appuyez sur Entrée pour fermer."; read -r; exit 1; }
command -v node >/dev/null || stop "Node.js n'est pas installé (https://nodejs.org)."
[[ -f .env.live ]] || stop "Le fichier .env.live manque (voir docs/GUIDE_HEBERGEMENT.md)."
print "Préparation du site…"
npm run build:frontend >/tmp/c-ode-site.log 2>&1 || stop "Le site n'a pas pu être préparé. Détails : /tmp/c-ode-site.log"
print "✅ Le site va s'ouvrir : http://localhost:5050"
print "   Connexion admin : nom « admin », mot de passe ADMIN_PASSWORD dans le fichier .env.live\n"
(sleep 2; open "http://localhost:5050/login") &
# Une base vide force la base locale : la répétition ne touche jamais Supabase.
DATABASE_URL= node backend/src/live/local.js || stop "Le site s'est arrêté (voir le message ci-dessus)."
