# Musée 2046 — Les Réussites de l’Humanité

> Projet réalisé pendant la **Nuit de l’Info 2026** (20ᵉ édition) par l’équipe **La Chaîne du Savoir**, étudiants de **Polytech Montpellier**.
> Sujet national choisi : **le musée des réussites de l’Humanité (2006 → 2046)**.

De retour d’un voyage éclair en 2046, nous avons ouvert un musée : une frise des inventions et percées qui ont façonné un avenir durable… officiellement. Car derrière l’histoire officielle se cache **la véritable histoire de l’An-Toine** : des reliques sacrées, un empire intergalactique, un pingouin qui juge tout le monde et une run légendaire sur la Bourgogne.

Le site propose deux lectures de la même histoire :

| Mode officiel | Mode lore (« Archives ») |
|---|---|
| Un musée de nuit, sobre et institutionnel | Un dossier papier déclassifié, tamponné en rouge |
| Les vraies avancées scientifiques de 2005 à 2046 | Ce qui s’est *réellement* passé, d’An -1 BA à 41 AA |

> **BA** = *Before Antoine* · **AA** = *After Antoine* — l’an 1 AA correspond à 2006.

🔗 **Site en ligne :** https://ndi-2026-default-la-chaine-du-savoir.ndi.doit-mtp.fr/
📦 **Dépôt :** https://github.com/La-Chaine-Du-Savoir/ndi-2026

---

## Défis relevés

| Défi | Où le voir | Section |
|---|---|---|
| **Sujet national 2026** — Le musée des réussites de l’Humanité | Tout le site | [Le musée](#sujet-national--le-musée) |
| **CGI** — Fonctionnalité inspirée du casino | `/tcg` + jetons gagnés sur tout le site | [Défi CGI — Casino](#défi-cgi--casino) |
| **CESI Arras** — Faire revenir une mascotte d’antan | Pingu, présent sur toutes les pages | [Défi CESI — Mascotte](#défi-cesi--mascotte) |
| **DO IT Montpellier** — Le dRAMe de la pénurie | `Dockerfile` | [Défi DO IT — Image Docker](#défi-do-it--image-docker) |
| **Niort Tech** — Votre application a un site. Donnez-lui un terminal. | `curl -sL` sur l’URL du site | [Défi Niort Tech — Version Terminal (`curl`)](#défi-niort-tech--version-terminal-curl) |

---

## Sujet national — Le musée

### La frise chronologique (`/`)
Une **exposition permanente** de 27 événements de 2005 à 2046, répartis en **salles thématiques** (Reliques & Lépine, IA & Tech, Écologie & Vivant, Aile Spatiale) et filtrables par salle. Le bouton **« Lever la censure »** fait basculer tout le site dans les archives secrètes, après un avertissement de « choc mémoriel ».

### La visite en 3D (`/viewer`)
Une galerie Three.js qu’on parcourt avec Antoine, un modèle animé qui marche et saute.
- Une salle par aile, un piédestal par événement, des objets 3D posés dessus.
- Un **cadre-écran suspendu au-dessus de chaque piédestal** affiche l’illustration de l’œuvre.
- Deux caméras : suivi d’Antoine ou vol libre (touche `C`).

| Mode suivi | Mode libre |
|---|---|
| `Z` marcher · `S` demi-tour · `Q`/`D` tourner · `Espace` sauter · glisser pour regarder | `ZQSD` voler · `Espace`/`Maj` monter/descendre · glisser pour regarder |

### La collection insolite (`/tcg`)
38 cartes à collectionner illustrées par l’équipe, en 5 raretés (Commune → Légendaire), avec reflets holographiques au survol. On ouvre des boosters en déchirant le paquet à la souris. Voir le [Défi CGI](#défi-cgi--casino).

---

## Défi CGI — Casino

### Où et comment
1. Gagnez des **jetons** en explorant le musée (voir le tableau ci-dessous). Le compteur s’affiche dans la barre de navigation.
2. Rendez-vous sur **`/tcg`** : le premier booster est offert, les suivants coûtent **5 jetons**.
3. Déchirez le paquet, découvrez vos 4 cartes, la plus rare en dernier.
4. Dépliez **« Les chances du casino »** pour voir les vraies probabilités du tirage.

### Mécaniques casino retenues
- **Jetons** : une monnaie virtuelle gagnée en explorant le site, jamais achetée.
- **Boosters** : un tirage aléatoire de 4 cartes, dont 1 garantie Rare ou mieux, révélée en dernier pour le suspense.
- **Probabilités transparentes** : elles sont calculées à partir des poids réellement utilisés par le tirage (par carte, sur la carte garantie, et « au moins une par booster »). Pingu les explique aussi dans le chat (« probas »).

### Valeur ajoutée : le casino récompense la visite du musée
Les jetons s’obtiennent en **découvrant le contenu**, et servent à obtenir des cartes qui racontent ce même musée :

| Action | Gain |
|---|---|
| S’approcher d’une œuvre dans le musée 3D | +1 jeton par œuvre |
| Lire un dossier des archives (mode lore, carte visible 1,5 s) | +1 jeton par dossier |
| Répondre juste au quiz de Pingu (écrire « quiz ») | +2 jetons par question |
| Lever la censure pour la première fois | +3 jetons |

Chaque source ne rapporte qu’une fois, et la progression est sauvegardée dans le navigateur.

### Composante IA
Pingu est un **agent conversationnel à base de règles**, développé sans API externe (`src/app/features/pingu/`) :
- **Détection d’intention** : il normalise le texte (minuscules, accents retirés) et classe le message par expressions régulières : question sur le lore, conversion d’années, navigation, quiz, probabilités, échange de cartes, commandes de réglage.
- **Quiz adaptatif** : il tire une question parmi les œuvres auxquelles le joueur n’a pas encore répondu, et la formule selon le mode, officiel ou lore. C’est lui qui distribue les jetons.
- **Conscience du contexte** : il réagit à l’état réel de l’application (voir [Défi CESI](#défi-cesi--mascotte)).
- **Modèle d’humeur** : un score de colère qui augmente (clics répétés, insultes, cartes nulles proposées à l’échange) et diminue avec le temps. Il modifie son comportement : fréquence d’action, vol de boutons, ton.
- **Calcul** : il explique les probabilités à partir des mêmes données que le tirage.

### Références casino supplémentaires
1. Le panneau **« Les chances du casino »** et sa mention « La banque ne triche pas ».
2. Pingu qui conclut ses calculs par **« La banque gagne toujours. Sauf contre Antoine. »**
3. Le pied de page : **« Aucun argent réel n’a été misé dans ce casino. Pingu, lui, a tout perdu. »**
4. Le badge **« Nouveau ! »** façon tampon sur les cartes fraîchement tirées.
5. Le **compteur de jetons** dans la navbar, qui s’anime à chaque gain.
6. Pingu **négociateur** : il accepte d’échanger des cartes, mais seulement des bonnes (« Pingu pas con »).

Aucun argent réel n’intervient à aucun moment.

---

## Défi CESI — Mascotte

### Concept
**Antoine-Pingu**, un pingouin original dessiné en SVG, qui porte la chemise bleue, les lunettes et le chapeau d’Antoine, le héros de notre lore. C’est un « Clippy » qui **connaît le musée** : il guide, il emmène où on veut aller, il pose des questions sur l’histoire… et il sait se taire. Avec une vraie personnalité : il parle de lui à la troisième personne, vole des boutons et se vexe quand on l’embête.

### Scénario de test (3 à 5 minutes)

| # | Situation | Comment la reproduire | Réaction de Pingu |
|---|---|---|---|
| 1 | **Arrivée sur une page clé** | Ouvrir `/viewer` ou `/tcg` | Il explique les contrôles 3D, ou comment gagner des jetons (une fois par session) |
| 2 | **Tâche principale + aide utile** | Cliquer sur Pingu (ou `Alt+P`), écrire `2035` | Il fait défiler la frise jusqu’à 2035, l’encadre et monte dessus. Il retire le filtre d’aile si l’année était masquée |
| 3 | **Erreur de saisie** | Écrire `quiz`, puis répondre une mauvaise année ou du texte. Ou écrire `2099` | Il corrige (« C’était 2016 »), rappelle le format attendu, ou signale que l’année n’est pas archivée |
| 4 | **Réussite d’une action** | Bonne réponse au quiz, ou approcher une œuvre en 3D | Il annonce les jetons gagnés et le nouveau total |
| 5 | **Inactivité** | Ne plus toucher la souris ni le clavier pendant ~30 s | Il propose son aide (quiz, navigation). En mode Clippy, il vient au centre de l’écran |
| 6 | **Changement d’état** | Lever la censure, ou annuler l’avertissement | « Peureux. » en cas d’annulation, félicitations sinon |
| 7 | **Erreur technique** | Toute erreur JavaScript non gérée | « Pingu a vu une erreur dans la console. C’est pas Pingu. » |

Autres aides concrètes : `2030 en AA` convertit le calendrier, `probas` donne les chances des boosters, `aide` liste tout ce qu’il sait faire.

### Contrôle de l’intrusion
Bouton **⚙ Pingu**, en bas à droite :
- **Curseur d’intrusion à 4 niveaux** :

  | Niveau | Comportement | Inactivité |
  |---|---|---|
  | Discrète | Parle seulement quand on lui parle ou quand c’est utile | jamais |
  | Normale *(défaut)* | Un conseil de temps en temps, se balade | 25 s |
  | Bavarde | Parle souvent, grimpe partout, **vole des boutons** | 18 s |
  | **Mode Clippy** *(bonus)* | Volontairement insupportable : parle toutes les quelques secondes, vole, vous suit | 10 s |

- **« Faire taire Pingu »** : plus aucune intervention spontanée, mais il répond toujours si on lui parle.
- **« Réduire Pingu »** : il disparaît. Le bouton « Rappeler Pingu » le fait revenir.
- **« Rendre les boutons »**, si Pingu en a volé. On peut aussi simplement cliquer sur lui.
- Tous ces choix sont **mémorisés dans le `localStorage`** : rechargez la page pour le vérifier.
- On peut aussi régler Pingu en lui parlant : `chut`, `clippy`, `discret`, `bavard`.

### Accessibilité
- **Clavier** : `Alt+P` pour lui parler, `Tab` jusqu’à Pingu puis les flèches pour le déplacer (`Maj` pour aller plus vite), `Entrée` pour l’activer, `Échap` pour fermer. Le panneau de réglages est entièrement utilisable au clavier.
- **Sans le son** : Pingu n’émet aucun son. Tout passe par des bulles de texte, aussi annoncées aux lecteurs d’écran (`aria-live`).
- **`prefers-reduced-motion`** : pas d’animation (marche, tremblement, battement d’ailes). Il se téléporte au lieu de marcher, et le défilement est instantané.
- Il ne vole **jamais** de bouton dans une fenêtre modale, pour ne pas bloquer l’utilisateur.

---

## Défi DO IT — Image Docker

Objectif : produire l’image Docker **la plus légère possible** (taille sur disque + faible consommation RAM), contenant tout le projet et fonctionnant **sans accès à Internet**.

### Images publiées & mesures

Deux variantes sont construites et publiées automatiquement à chaque push via [`.github/workflows/docker-publish.yml`](./.github/workflows/docker-publish.yml) :

| | Variante `:lite` *(défi DO IT)* | Variante `:latest` *(haute qualité)* |
|---|---|---|
| **Registre public (GHCR)** | `ghcr.io/la-chaine-du-savoir/ndi-2026:lite` | `ghcr.io/la-chaine-du-savoir/ndi-2026:latest` |
| **Registre Hyperfluid** | `la-chaine-du-savoir.rg.ndi.doit-mtp.fr/default/ndi2026/ndi-2026:lite` | `la-chaine-du-savoir.rg.ndi.doit-mtp.fr/default/ndi2026/ndi-2026:latest` |
| **Taille sur disque (couche unique)** | **1,50 Mo** (`1 491 324` octets) | **5,81 Mo** (`5 804 808` octets) |
| **Assets embarqués** | `public/assets-slow/` (~1,3 Mo brut) | `public/assets/` (~5,4 Mo brut) |
| **RAM en exécution (`docker stats`)** | **~6,7 MiB** | — |
| **Dockerfile & serveur** | [`Dockerfile`](./Dockerfile) · [`server/`](./server) | [`Dockerfile`](./Dockerfile) · [`server/`](./server) |

> **Note sur `docker images` :** l’image ne contient qu’une seule couche de **1,50 Mo** (`/server` sur `FROM scratch`). Sur Docker avec le store `containerd` (Docker 29+), la colonne `SIZE` / `DISK USAGE` additionne le blob compressé et la couche décompressée (~3,0 Mo) ; `docker history` confirme la taille réelle du layer unique (**1,50 MB**).

### Lancer et vérifier hors-ligne

L’image est publique sur GHCR (aucune authentification requise) et fonctionne **100 % hors-ligne** :

```bash
# Récupérer et lancer l’image lite (port 8080)
docker run --rm -p 8080:8080 ghcr.io/la-chaine-du-savoir/ndi-2026:lite
# Puis ouvrir http://localhost:8080 (ou curl http://localhost:8080)
```

Pour reconstruire localement l’une ou l’autre variante depuis ce dépôt :

```bash
# Variante lite (défi DO IT)
docker build --build-arg ASSETS_DIR=assets-slow -t ndi-2026:lite .

# Variante full (qualité maximale)
docker build --build-arg ASSETS_DIR=assets -t ndi-2026:latest .
```

### Démarche d’optimisation

1. **Image finale `FROM scratch` (0 o d’OS de base)** : ni Alpine, ni BusyBox, ni Nginx, ni shell, ni libc dynamique. L’image ne contient strictement qu’un unique binaire statique `/server`, exécuté en utilisateur non privilégié (`USER 65534:65534`).
2. **Serveur HTTP Rust zéro dépendance (`server/`)** : écrit uniquement avec la bibliothèque standard Rust ([`server/Cargo.toml`](./server/Cargo.toml)), sans crate externe. [`server/build.rs`](./server/build.rs) embarque l’ensemble du build Angular directement dans l’exécutable via `include_bytes!`. Il gère :
   - le service de la SPA Angular (avec fallback `index.html`, `Content-Encoding: gzip` pré-compressé, `Cache-Control` immutable sur les assets hashés),
   - les signaux POSIX `SIGINT`/`SIGTERM` en PID 1 pour un arrêt instantané,
   - les sondes de santé (`GET`/`HEAD` `/health`, `/healthz`, `/api/health`),
   - et même en bonus l’API `/api/likes` et une version terminal ANSI (`curl http://localhost:8080`).
3. **Compilation orientée taille + compression UPX** :
   - Profil Rust `[profile.release]` : `opt-level = "z"`, `lto = true`, `codegen-units = 1`, `panic = "abort"`, `strip = true`.
   - Liaison statique `musl` (`RUSTFLAGS="-C target-feature=+crt-static -C link-arg=-s"`), suivie d’une passe `upx --best --lzma` (`1,82 Mo → 1,49 Mo` sur `:lite`).
   - Les tests unitaires Rust (`cargo test --release`) sont exécutés pendant le build.
4. **Build Angular multi-étapes & pré-compression sélective** :
   - Stage 1 (`node:24-alpine`) : build production avec `ASSETS_DIR` paramétrable (`assets-slow` pour `:lite`, `assets` pour `:latest`), suppression de l’autre jeu d’assets et de `3rdpartylicenses.txt`.
   - Pré-compression `gzip -9` appliquée uniquement aux formats compressibles (`.html`, `.js`, `.css`, `.svg`, `.json`, `.ico`, `.glb`, …) afin d’éviter toute sur-taille inutile sur les `.webp` et `.jpeg` déjà compressés.
5. **Optimisation dédiée des assets `:lite` (`public/assets-slow/`)** sans dégrader la version `:latest` :
   - `Toine.jpeg` : `1,7 Mo` → `8 Ko` (128×128)
   - 38 cartes TCG (WebP) : `2,0 Mo` → `460 Ko`
   - 27 cadres du musée 3D (WebP) : `728 Ko` → `220 Ko`
   - Modèle 3D `antoine.glb` : textures ré-encodées en WebP (`EXT_texture_webp`) → `962 Ko` → `525 Ko` (`408 Ko` gzippé)
6. **100 % autonome sans Internet** : aucun asset, modèle 3D, image ou script n’est chargé depuis Internet au runtime — tout est servi localement depuis `/server` (seules les polices Google Fonts dans `index.html` basculent proprement sur les polices système si le réseau est coupé).

> **Concernant le bonus `P = NP` :** trivialement vrai pour $N = 1$ ou $P = 0$. Pour le cas général, Antoine a promis de publier sa démonstration en 2046 ; en attendant, on a déjà sauvé la RAM du stagiaire (~6,7 MiB).

---

## Défi Niort Tech — Version Terminal (`curl`)

Objectif : à la **même adresse** que le site web, un navigateur reçoit l’application Angular, tandis que `curl` reçoit une **interface terminal UTF-8 mise en page sur 80 colonnes** (`text/plain; charset=utf-8`), sans aucune balise HTML, partageant les mêmes données et le même état.

### Commande officielle (accueil)

```bash
curl -sL --max-time 10 https://ndi-2026-default-la-chaine-du-savoir.ndi.doit-mtp.fr/
```

### Les 3 commandes conseillées au jury (dans l’ordre)

1. **Explorer la frise du Musée 2046** *(parcours + double lecture officielle / Archives déclassifiées)* :
   ```bash
   curl -sL --max-time 10 "https://ndi-2026-default-la-chaine-du-savoir.ndi.doit-mtp.fr/frise?aile=reliques&lore=1"
   ```
2. **Ajouter un « J’aime » partagé en direct entre le terminal et le site web** *(interaction bidirectionnelle)* :
   ```bash
   curl -sL --max-time 10 -X POST https://ndi-2026-default-la-chaine-du-savoir.ndi.doit-mtp.fr/likes
   ```
   *(L’incrément est immédiatement visible sur le bouton « J’aime » de la barre de navigation Angular via `/api/likes`, ainsi que sur `GET /likes` et `GET /stats`.)*
3. **Lancer le voyage éclair animé `2006 → 2046`** *(panache, streaming HTTP chunked en moins de 3 s)* :
   ```bash
   curl -sLN --max-time 10 https://ndi-2026-default-la-chaine-du-savoir.ndi.doit-mtp.fr/demo
   ```

> **Option sans couleur :** ajoutez `?ansi=0` (ou `?no-color=1`) sur n’importe quelle route pour obtenir un rendu texte brut sans séquences ANSI.

### Tous les écrans disponibles

| Commande | Écran | Description |
|---|---|---|
| `GET /` | Accueil | Logo ASCII `NDI 2026`, présentation du Musée 2046, liste des commandes et compteurs en direct |
| `GET /frise` | Frise chronologique | Les **27 pièces** du musée (`2005 → 2046`) en frise verticale, filtrables par `?aile=reliques\|tech\|ecologie\|spatial` et basculables en mode Archives avec `?lore=1` |
| `GET /frise/:id` | Cartel détaillé | Fiche complète d’une année (ex. `/frise/2006` ou `/frise/2046?lore=1`) avec navigation pièce précédente / suivante |
| `GET /likes` | Compteur partagé | Affiche le nombre de likes synchronisé entre le terminal et le frontend Angular |
| `POST /likes` | Action (+1 like) | Incrémente le compteur partagé (visible immédiatement côté web et côté terminal) |
| `GET /stats` | Statistiques live | Likes, requêtes terminal vs navigateur, et répartition graphique par aile |
| `GET /about` | À propos | Résumé et tableau de l’architecture frugale |
| `GET /demo` | Animation ANSI | Streaming progressif `Transfer-Encoding: chunked` (< 3 s, barres de progression `2006 → 2046`) |

### Réponse aux 4 paliers du barème

| Palier | Mise en œuvre |
|---|---|
| **1. L’accueil** *(éliminatoire)* | `GET /` répond en `text/plain; charset=utf-8` (zéro HTML) avec le nom de l’application, son propos en quelques lignes et la liste complète des commandes prêtes à lancer. |
| **2. Le parcours** | 7 écrans dédiés (`/`, `/frise`, `/frise/:id`, `/likes`, `/stats`, `/about`, `/demo`) nourris par le vrai contenu du Musée 2046 (les 27 événements, 4 ailes, mode officiel et mode Archives `?lore=1`, navigation guidée en bas de chaque écran). |
| **3. L’interaction** | `POST /likes` modifie un état atomique partagé (`AtomicU64`, persisté sur disque si `/data` ou `LIKES_FILE` est configuré). L’effet est visible instantanément côté terminal (`GET /likes`, `GET /stats`, pied de page de `/`) **et** côté web via le bouton « J’aime » de la navbar Angular (`GET`/`POST /api/likes`). |
| **4. Le panache** | Moteur TUI maison ([`server/src/tui.rs`](./server/src/tui.rs)) : logo ASCII, couleurs ANSI, cadres Unicode (`╔═╗`, `╭─╮`), frise verticale connectée avec barres de censure (`▓▓▓▓`) en mode officiel / dossiers déclassifiés en mode `?lore=1`, tableaux alignés, barres de progression et streaming animé `< 3 s` sur `/demo` (avec écran fixe parfaitement lisible en capture statique). |
| **Lien sujet national** | Même application, mêmes 27 pièces du Musée 2046 (`2005 → 2046`) et même mécanique « Lever la censure » que la version navigateur. |

### Démarche technique

- **Un seul serveur, deux interfaces** : plutôt que de monter un second service, le serveur HTTP Rust sans dépendance ([`server/`](./server)) qui embarque la SPA Angular gère aussi la négociation de contenu côté serveur.
- **Détection du client ([`server/src/detect.rs`](./server/src/detect.rs))** : combine `User-Agent` (`curl`, `wget`, `httpie`, `powershell`, `libcurl`, `lynx`, `w3m`, …) et `Accept` (absence de `text/html` / `application/xhtml+xml`), avec surcharge optionnelle `?format=text` / `?format=html` pour tester depuis un navigateur. L’en-tête `Vary: User-Agent, Accept, Accept-Encoding` est posé sur la réponse HTML.
- **Séparation données / affichage** : les 27 événements du musée sont centralisés dans [`server/src/museum.rs`](./server/src/museum.rs) (miroir de `museum.data.ts`), l’état partagé dans [`server/src/state.rs`](./server/src/state.rs), les écrans dans [`server/src/screens.rs`](./server/src/screens.rs) et le rendu 80 colonnes dans [`server/src/tui.rs`](./server/src/tui.rs).
- **Contraintes vérifiées automatiquement à chaque build** : `cargo test --release` (exécuté pendant le build Docker) teste tous les écrans statiques et garantit :
  - `Content-Type: text/plain; charset=utf-8` et UTF-8 valide,
  - **zéro balise HTML** (`<html`, `<!doctype`, `<div`),
  - **largeur visuelle ≤ 80 colonnes** sur chaque ligne (mesurée après retrait des séquences ANSI),
  - aucune authentification et temps de réponse largement inférieur à 10 secondes (y compris l’animation `/demo` qui se termine en ~2 secondes).

---

## Lancer le projet

### Prérequis
- [Node.js](https://nodejs.org/) LTS récent et npm
- [Angular CLI](https://angular.dev/tools/cli) : `npm install -g @angular/cli`, ou utilisez `npx ng`

### Installation
```bash
git clone https://github.com/La-Chaine-Du-Savoir/ndi-2026.git
cd ndi-2026/ndi2026
npm install
```

### Commandes
| Commande | Effet |
|---|---|
| `ng serve` | Serveur de développement sur http://localhost:4200 |
| `ng build` | Build de production dans `dist/` |
| `ng test` | Tests unitaires |

> **Réinitialiser sa progression** : la collection et les jetons sont stockés dans le `localStorage`. Dans la console du navigateur :
> ```js
> localStorage.removeItem('ndi2026_tcg_state_v3'); localStorage.removeItem('ndi2026_chips_v1');
> ```

---

## Architecture

**Stack** : Angular (composants standalone, signals, nouveau control flow), Tailwind CSS v4, Three.js.

```
src/
├── styles.css                  # Thème Tailwind : palette, polices, variante `lore:`
└── app/
    ├── app.routes.ts           # /  ·  /viewer  ·  /tcg
    ├── components/             # navbar, footer, modale d’avertissement, bouton like
    ├── pages/landing/          # Frise chronologique
    ├── features/
    │   ├── viewer/             # Page 3D + construction de la scène
    │   ├── tcg/                # Collection, carte, modale booster, boutique (jetons + probabilités)
    │   └── pingu/              # Mascotte : composant, service (réglages, humeur), cerveau (dialogues)
    ├── core/three/             # Moteur de rendu et caméra (suivi / libre)
    ├── three-objects/          # Musée (salles, piédestaux, cadres) et Antoine (animations)
    ├── services/               # Mode lore, cartes TCG, jetons, likes
    ├── data/                   # Contenu : événements du musée, cartes TCG
    └── utils/                  # Libération mémoire des objets Three.js
public/assets/
├── cards/                      # Illustrations des 38 cartes (001-….webp)
├── canvas/                     # Images des cadres du musée 3D (001.webp … 027.webp)
└── models/                     # antoine.glb, Piedestal.glb, Cadre.glb, Guitare.glb
```

### Choix techniques
- **Deux thèmes, un seul jeu de classes** : `MuseumService` pose l’attribut `data-lore` sur `<html>`. Une variante Tailwind personnalisée (`@custom-variant lore`) permet alors d’écrire `bg-abyss lore:bg-mist` partout, y compris dans les modales.
- **Contenu piloté par les données** : la frise, les salles et piédestaux 3D, les cadres et les questions du quiz sont tous générés à partir de `museum.data.ts`. Ajouter un événement suffit à le faire apparaître partout.
- **Signals** : l’état (mode lore, jetons, collection, réglages de Pingu) est porté par des signals et persisté dans le `localStorage`.
- **Cerveau de Pingu découplé** : `pingu-brain.ts` contient des fonctions pures (texte en entrée, réponse et actions en sortie), sans dépendance à Angular, donc testables et faciles à enrichir.
- **Three.js hors zone Angular** : la boucle de rendu et les contrôles tournent hors de la détection de changements, et les ressources (géométries, textures) sont libérées à la sortie de la page.

---

## Ajouter du contenu

| Je veux… | Où |
|---|---|
| Ajouter un événement à la frise et au musée | `src/app/data/museum.data.ts` |
| Ajouter ou modifier une carte | `src/app/data/tcg-cards.data.ts` + image dans `public/assets/cards/` |
| Changer l’image d’un cadre 3D | `public/assets/canvas/NNN.webp` (NNN = rang chronologique, `001` = 2005) |
| Poser un objet 3D sur un piédestal | `EXHIBIT_MODELS` dans `src/app/features/viewer/main.scene.ts` |
| Changer les taux de rareté ou le prix d’un booster | `RARITY_META` (`tcg-cards.data.ts`) · `BOOSTER_COST` (`chips.service.ts`) |
| Apprendre de nouvelles répliques à Pingu | `src/app/features/pingu/pingu-brain.ts` |
| Modifier les couleurs du site | `@theme` dans `src/styles.css` |

---

## Équipe

**La Chaîne du Savoir** — Polytech Montpellier, Nuit de l’Info 2026.

| Nom | Rôle | LinkedIn |
|---|---|---|
| Antoine ARGAILLOT | Three.js & Lore | [antoine-argaillot](https://www.linkedin.com/in/antoine-argaillot/) |
| Corentin CUENCA | Modélisation 3D | [corentin-cuenca](https://www.linkedin.com/in/corentin-cuenca/) |
| Filippo FERRACUTI | Illustrations, TCG & Lore | [filippo-ferracuti](https://www.linkedin.com/in/filippo-ferracuti/) |
| Norman FRANÇOIS | Minimisation de l’image Docker | [norman-francois](https://www.linkedin.com/in/norman-francois/) |
| Thibaut SCOTO DI SUOCCIO | Front, TCG & Lore | [thibaut-scoto-di-suoccio](https://www.linkedin.com/in/thibaut-scoto-di-suoccio/) |


---

<sub>Toute ressemblance avec des personnes existantes serait purement… An-Toinesque.</sub>
