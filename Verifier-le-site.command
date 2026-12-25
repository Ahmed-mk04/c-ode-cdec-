#!/bin/zsh
# Joue une mini-compétition sur le vrai site, avec le PC juge, puis efface tout.
cd "${0:A:h}"
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
[[ -f .env.live ]] || { print "❌ Le fichier .env.live manque."; exit 1; }
node --env-file=.env.live backend/scripts/check-site.js
