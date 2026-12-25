#!/bin/zsh
# Secours si Vercel est en panne : ce Mac remplace Vercel, avec les mêmes données Supabase.
# Les équipes doivent être sur le même Wi-Fi que ce Mac.
cd "${0:A:h}"
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
stop() { print "\n❌ $1"; print "Appuyez sur Entrée pour fermer."; read -r; exit 1; }
command -v node >/dev/null || stop "Node.js n'est pas installé (https://nodejs.org)."
grep -q '^DATABASE_URL=.' .env.live 2>/dev/null || stop "L'adresse Supabase manque dans .env.live."
print "Préparation du site…"
npm run build:frontend >/tmp/c-ode-site.log 2>&1 || stop "Le site n'a pas pu être préparé. Détails : /tmp/c-ode-site.log"
address=$(ipconfig getifaddr en0 || ipconfig getifaddr en1) || stop "Ce Mac n'est pas connecté à un réseau."
print "\n✅ Adresse à donner aux équipes : http://$address:5050"
print "   Si le Mac demande d'accepter les connexions entrantes, cliquez sur Autoriser."
print "   Pour le juge, mettez SITE_URL=http://localhost:5050 dans .env.live, puis relancez-le.\n"
caffeinate -is node backend/src/live/local.js || stop "Le site s'est arrêté (voir le message ci-dessus)."
