# Mettre C-ODE en ligne (Vercel + Supabase)

Le site a 3 morceaux :

| Morceau | Où | Rôle |
|---|---|---|
| Site + API | Vercel | Les pages et les règles du jeu |
| Base de données | Supabase | Équipes, scores, solutions envoyées |
| Juge | Un ordinateur avec Docker | Exécute le code des participants, isolé |

Le juge ne peut pas tourner dans une fonction Vercel, car il a besoin de Docker.
Un PC portable de l'équipe suffit : il appelle lui-même le site, il n'y a aucun port à ouvrir.

## 0. Répéter sur un seul ordinateur (sans Vercel ni Supabase)

1. Installer Node.js 22 ou plus.
2. Installer les dépendances :

   ```bash
   npm ci --prefix frontend && npm ci --prefix backend --ignore-scripts
   ```

3. Copier `.env.live.example` en `.env.live`, puis remplir les mots de passe. Laisser `DATABASE_URL` vide.
4. Lancer le site :

   ```bash
   npm run live
   ```

5. Ouvrir <http://localhost:5050>. Le juge se lance à part (étape 3 ci-dessous, avec `SITE_URL=http://localhost:5050`).

Sur le Mac déjà préparé, tout est prêt : double-cliquer sur `Demarrer-le-site-local.command`, puis sur `Demarrer-le-juge.command`.

## 1. Supabase

1. Créer un projet. Choisir une région proche de l'événement et noter le mot de passe de la base.
2. Bouton **Connect** → **Transaction pooler** (port `6543`) → copier l'adresse.
   Ne pas remplacer la partie entre crochets : c'est la place du mot de passe.
3. Enregistrer l'adresse complète dans `.env.live`. Le mot de passe est demandé sans être affiché :

   ```bash
   node backend/scripts/set-database-password.js 'l-adresse-copiée'
   ```

Il n'y a aucun SQL à lancer : le site crée ses tables tout seul au premier appel.
Elles sont dans un espace privé (`c_ode`), invisible depuis l'API publique de Supabase.

Le projet gratuit est mis en pause après environ une semaine sans activité : ouvrir le site la veille.

## 2. Vercel

**Le plus simple, sur le Mac préparé :** double-cliquer sur `Mettre-en-ligne.command`. Il crée le projet `c-ode`,
envoie les réglages de `.env.live` sans les afficher, met le site en ligne, le vérifie et note son adresse pour le juge.
Le relancer après chaque changement met le site à jour. Il faut être connecté (`npx vercel login`).

La version gratuite s'arrête à 1 million de demandes par mois, partagées par tous les sites du compte.
50 écrans d'équipes ouverts 24 h sans arrêt en font environ 540 000, l'admin, le projecteur et le juge environ
200 000 de plus. Fermer les pages et le juge après chaque utilisation.

`Verifier-le-site.command` contrôle le site en ligne avec le juge, sur un site encore vide, puis efface ses données.

**Si Vercel tombe en panne pendant l'événement :** double-cliquer sur `Demarrer-le-site-secours.command`. Ce Mac
remplace Vercel avec les mêmes données Supabase, pour les ordinateurs du même Wi-Fi.

Sinon, à la main :

1. **Add New → Project**, puis choisir le dépôt GitHub. Laisser le dossier racine : `vercel.json` règle le reste.
2. Dans **Environment Variables**, ajouter :

   | Nom | Valeur |
   |---|---|
   | `DATABASE_URL` | La valeur enregistrée dans `.env.live` à l'étape 1 |
   | `ADMIN_PASSWORD` | 12 caractères ou plus |
   | `PROJECTOR_PASSWORD` | 12 caractères ou plus, différent |
   | `JUDGE_TOKEN` | 24 caractères ou plus, au hasard |

   Facultatif : `ADMIN_LOGIN` (sinon `admin`), `PROJECTOR_LOGIN` (sinon `projector`), et `DATABASE_CA`
   (le certificat à télécharger dans Supabase → Database → SSL, pour vérifier aussi l'identité de la base).

3. La région est déjà réglée sur Paris (`"regions": ["cdg1"]` dans `vercel.json`), comme la base Supabase. Si la base est ailleurs, changer cette valeur, sinon le site sera lent.
4. **Deploy**. Vérifier `https://votre-site/api/health`. S'il manque un réglage, son nom est affiché.

Après un changement de variable, il faut redéployer.

## 3. Le juge

### Sur le Mac déjà préparé

1. Dans `.env.live`, mettre l'adresse du site : `SITE_URL=https://votre-site.vercel.app`.
2. Double-cliquer sur `Demarrer-le-juge.command`.
3. Attendre `Judge ready`, puis laisser la fenêtre ouverte. La fermer arrête le juge.

Tout est installé dans `~/.c-ode-juge`. Pour tout enlever après l'événement :

```bash
source ~/.c-ode-juge/env.sh && colima delete --force --data; rm -rf ~/.c-ode-juge
```

### Sur un autre ordinateur (secours)

Installer Docker Desktop et Node.js 22, copier le projet, puis préparer l'image une seule fois :

```bash
npm run judge:image
```

Lancer le juge, avec la même valeur `JUDGE_TOKEN` que sur Vercel :

```bash
SITE_URL=https://votre-site.vercel.app JUDGE_TOKEN=la-meme-valeur npm run judge
```

- Brancher l'ordinateur et désactiver la mise en veille.
- On peut lancer un deuxième juge sur un autre ordinateur : les deux se partagent le travail, et l'un remplace l'autre en cas de panne.
- Si le juge s'arrête, les solutions attendent. Aucune équipe n'est pénalisée pour une panne du juge.

## 4. Préparer la compétition

1. Se connecter sur `/login` avec `admin`.
2. **Settings → Teams** : créer les 16 équipes et noter chaque mot de passe (affiché une seule fois).
3. **Arena → New Wave** : créer les vagues, puis **Import JSON** : importer les challenges.
   Avec le fichier `C-ODE_2026_challenges_repartis.json`, créer d'abord 4 vagues nommées exactement `Wave 1`, `Wave 2`, `Wave 3` et `Wave 4`,
   puis choisir la publication pendant l'import. Le Knockout et le Sudden Death sont déjà remplis.
   Chaque challenge doit avoir une phase :
   - Phase One : une vague ;
   - Knockout : une étape (1 à 7), avec au moins un challenge par étape ;
   - Sudden Death : une dizaine de challenges faciles, car chaque tentative en demande un nouveau et ne dure que 5 minutes.
4. **Settings → Competition** : régler les durées.
5. **Rules** : relire puis publier les règles.
6. Projecteur : ouvrir `/projector/login`.

## 5. Répétition générale (obligatoire)

- Connecter au moins 2 équipes, 1 admin et 1 projecteur.
- Envoyer une bonne et une mauvaise réponse dans chaque langage.
- Couper le juge 1 minute, puis le relancer.
- Jouer une étape de Knockout avec une égalité, puis un Sudden Death.
- Terminer par **Reset Competition** : la progression est effacée, les équipes et les challenges restent.

## Problèmes fréquents

| Message | Solution |
|---|---|
| `SETUP_REQUIRED` | Ajouter la variable indiquée dans Vercel, puis redéployer |
| Compte déjà connecté | Se déconnecter avec `/logout` sur l'ancien PC, ou Settings → Teams → Disconnect. Sinon il se libère après 2 minutes |
| Une solution reste en attente | Le juge est éteint ou n'a plus Internet |
| `JUDGE_TOKEN is not the one configured` | Mettre la même valeur sur Vercel et sur le juge |

Ne jamais mettre dans GitHub : `.env.live`, les mots de passe, ou le fichier des challenges (il contient les solutions et les tests cachés).
