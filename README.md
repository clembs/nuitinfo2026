# Poumon-Filtre urbain — défi Ctrl+Alt+Lab

Défi Nuit de l'Info 2026 proposé par le myDiL (fablab de l'EPSI Lille) : **donner vie à un objet connecté imaginaire** sur une page web, sans matériel, avec des données simulées (principe du jumeau numérique).

Page du défi : https://www.nuitdelinfo.com/defis/01a21de8-b424-7777-ba0f-f255a4769b1a

## Présentation de l'objet

**Poumon-Filtre urbain** est un arbre artificiel qui capte le CO₂ et filtre les particules fines. Il est exposé dans le Musée des réussites de l'Humanité (2026 → 2046), le thème national de cette édition, comme une réussite : des villes qui respirent.

Il mesure le **CO₂ (ppm)** et les **particules PM2.5 (µg/m³)**. Si **PM2.5 > 50 µg/m³**, les ventilateurs passent **au maximum** et une **alerte** est envoyée.

Le jumeau numérique est une visite 3D du musée (bâtiment classique prolongé d'un dôme futuriste en verre). Le défilement de la page fait avancer la caméra dans le musée jusqu'à l'arbre (un clic sur l'œuvre y mène aussi). Les 4 ventilateurs de l'arbre tournent selon le niveau de particules, et une brume grise autour de l'arbre s'épaissit avec les PM2.5. Des textes 2D en style galerie claire accompagnent la visite : chapitres numérotés, cartel de l'œuvre et panneau de mesures en direct.

## Les 5 exigences du défi

| # | Exigence | Ce que fait la page |
|---|----------|---------------------|
| 1 | Identité de l'objet | Cartel de l'œuvre : nom, mesures, installation, utilité en lien avec le musée |
| 2 | Données simulées crédibles | Cycle lent (trafic), bruit corrélé, pics de pollution qui retombent. CO₂ lié aux particules |
| 3 | Affichage en direct | Mise à jour chaque seconde : valeurs, courbe des 2 dernières minutes, brume et ventilateurs 3D |
| 4 | Réaction au seuil | PM2.5 > 50 : ventilateurs au maximum (rotation rapide, lueur rouge), bandeau d'alerte, journal, retour automatique à l'air sain |
| 5 | Bouton « Simuler un dépassement » | Provoque un pic de particules immédiat, donc la réaction du point 4 |

## Lancer la page

Ouvrir `index.html` dans le navigateur (double-clic). Aucun serveur n'est nécessaire : le musée 3D est intégré dans le fichier. three.js, GSAP et Lenis sont intégrés : marche sans Internet.

## Contenu

- `index.html` : la page complète (HTML, CSS, JavaScript et musée 3D intégré en base64), sans build. C'est le seul fichier utile.
- `musee.glb` : source du musée 3D, modélisé dans Blender (salle, colonnes, dôme en verre, anneau, escalier, socle, arbre, 4 ventilateurs `Ventilo1..4`, brume `Brume`).
- `perso.glb` : personnage animé (Mixamo, marche sur place) du mini-moteur, converti depuis un FBX et allégé.
- `idle.glb` : animation d’attente du personnage (fondu avec la marche à l’arrêt).
- `coeur.glb` : ancien objet (Cardio-Greffe), conservé comme archive.

## Mini-moteur : 3 simulations

Quand on arrive devant l'œuvre, le bouton **« Essayer le Poumon-Filtre urbain → »** (ou « Explorer le terrain » dans la barre du haut) propose trois simulations où l'on joue un personnage :

1. **Très urbain** : marché de rue dense de nuit (inspiré de Sleeping Dogs) : étals aux bâches rayées, néons, scooters, 40 piétons, forte pollution (PM2.5 ≈ 55).
2. **Mi-urbain** : parc de ville ensoleillé (inspiré de Central Park) : chemins, pins, lampadaires, promeneurs et cyclistes, pollution modérée (≈ 24).
3. **Pas urbain** : prairie et collines sous de gros nuages, grange, moutons, vaches, air pur (≈ 10).

Commandes : ZQSD / WASD pour marcher, Maj pour courir, caméra verrouillée derrière le personnage, Retour arrière ou Échap pour revenir au musée. Le déplacement suit le principe de Roblox : accélération, rotation lissée, animation de marche réglée sur la vitesse réelle, animation d'attente à l'arrêt. Un panneau compare l'air respiré près de l'arbre, l'air sans arbre, la pollution ambiante et la distance au Poumon-Filtre. Les ventilateurs de l'arbre (anneau et 5 pales) viennent du dernier commit de l'équipe.

Réalisme : textures procédurales avec relief (`terrains/textures.js`), ombres douces autour du joueur, smog et fumées pilotés par le PM2.5 en direct. Dans la ville du futur (2046), des écrans affichent la qualité de l'air et des slogans ; l'arbre porte trois écrans qui montrent ses mesures en direct.

Autres ajouts : musée plus réaliste (marbre, dôme en verre et acier, tableaux, bancs), bouton rouge sur le socle qui s'enfonce quand on simule un dépassement (clic sur le bouton 3D ou sur celui de l'interface), caméra orbitale à la souris dans les simulations (clic gauche + glisser), personnages Mixamo animés en PNJ, vraies voitures, et une vue « Fonctionnement interne » (coupe animée des 10 composants et du circuit de recyclage de l'air, source dans `src/html/interne.html`, `src/css/interne.css` et `src/js/12-interne.js`).

Le code des terrains est dans `terrains/` (un fichier par terrain, `CONTRAT.md` décrit l'interface) puis copié dans `index.html`.

## Fonctionnement de la simulation

- PM2.5 : `28 + 7·sin(t/50) + pic + bruit`, avec un bruit corrélé qui évite les sauts brusques.
- Pics : chantier ou heure de pointe, aléatoires, qui retombent lentement.
- Alerte : au-dessus de 50 µg/m³, les ventilateurs passent au maximum et les pics retombent beaucoup plus vite. Retour à la normale 15 µg/m³ sous le seuil, après 15 s minimum.
- CO₂ : `430 + cycle + 1,1·PM2.5 + bruit`, un peu réduit pendant l'alerte.
- Ventilateurs : vitesse automatique selon les particules, maximum en alerte.

## Technologies

three.js (rendu 3D), GSAP (animations et trajet de caméra), Lenis (défilement fluide), Blender (modélisation).

## Autres objets envisagés

Idées étudiées avant le choix du Poumon-Filtre urbain, toutes liées au musée. La première version de la page était la Cardio-Greffe (cœur artificiel).

Première série :
1. **Sismo-Socle** : vibrations sous une statue. Réaction : verrouillage de la vitrine.
2. **Compteur de foule « Salle des Inventeurs »** : affluence et CO₂. Réaction : redirection des visiteurs et aération.
3. **Luxmètre de manuscrit** : lumière sur un document ancien. Réaction : fermeture d'un volet.
4. **Cœur de réacteur à fusion (maquette)** : température du plasma. Réaction : trappe de sécurité.
5. **Ruche-Témoin** : activité et température d'une ruche connectée.
6. **Audioguide-Santé** : batterie, bruit, rythme de marche. Réaction : proposition d'un banc.
7. **Capsule Temporelle 2046** : étanchéité, pression, température.

Deuxième série (réussites 2026 → 2046) :
1. **Station Récif** : pH et température d'un bac de corail restauré. Réaction : ajout d'un tampon.
2. **Batterie-Vitrine** : charge et température d'une batterie solide. Réaction : déconnexion et refroidissement.
3. **Pouls-de-Ville** : pollution (PM2.5) et trafic d'une maquette de ville. Réaction : limitation de la circulation.
4. **Arbre-Sentinelle** : humidité du sol et sève. Réaction : arrosage goutte à goutte.
5. **Cardio-Greffe** : cœur artificiel, rythme cardiaque. Première version de la page, remplacée ensuite.
6. **Réservoir-Mémoire** : température d'un serveur d'archives. Réaction : bascule du refroidissement et copie des données.
7. **Fauteuil-Guide** : inclinaison et vitesse d'un fauteuil autonome. Réaction : freinage.

Une première version de la page, **HygroVitrine 2046** (humidité d'une vitrine de musée, seuil 65 %), puis la **Cardio-Greffe**, ont servi de base avant le choix final : le **Poumon-Filtre urbain**.

## Pistes d'amélioration

- Régler à l'œil le trajet de caméra (`keyframes` du trajet) et la vitesse des ventilateurs.
- Ajouter de petites particules 3D autour de l'arbre en plus de la brume.
- Rendre la page 100 % hors ligne en copiant three.js, GSAP et Lenis dans le fichier.

## Brancher sur le site général du musée

Le projet est publié sur npm : [`poumon-filtre-urbain`](https://www.npmjs.com/package/poumon-filtre-urbain). Il apporte la vignette 3D (fixe en haut à droite de chaque page) et l'expérience complète (un seul HTML, tout inclus, marche sans Internet).

Dans le projet principal (SvelteKit, https://github.com/clembs/nuitinfo2026, branche `poumon-filtre`, déjà branché) :

1. `npm install -D poumon-filtre-urbain`
2. `src/routes/poumon-filtre/+server.ts` sert l'expérience : `import experience from 'poumon-filtre-urbain/experience/index.html?raw'` puis `new Response(experience, { headers: { 'content-type': 'text/html; charset=utf-8' } })`.
3. `src/routes/+layout.svelte` affiche la vignette : `afterNavigate(() => { void monterVignette({ href: resolve('/poumon-filtre') }); })` et `onDestroy(demonterVignette)`.

Code complet, et usage avec React, Vue ou du HTML simple : [`paquet/README.md`](paquet/README.md).

Le bouton « ← Site du musée » de l'expérience renvoie vers `?retour=` (ajouté par `monterVignette`), sinon vers la page précédente.

## Organisation du code

Le livrable reste un seul `index.html` qui s'ouvre en double-clic : Chrome bloque les modules JS chargés depuis un fichier local (`file://`), donc les sources sont rassemblées par un petit script.

- `src/index.html` : gabarit de la page (HTML) avec des directives `@inclure`.
- `src/css/` : styles par zone (barre du haut, cartel, mesures, chapitres, finitions, mini-jeu, vue interne, son).
- `src/html/interne.html` : la vue « Fonctionnement interne ».
- `src/js/` : le code, dans l'ordre d'exécution (`01-base` → `13-lien-retour` : scène, écrans vivants, visite au scroll, simulation de l'air, moteur et personnage, PNJ, voitures, mondes jouables, boucle de rendu, sons, vue interne).
- `terrains/` : les trois terrains, la foule et les textures (contrat dans `terrains/CONTRAT.md`).
- Modèles : `musee.glb`, `perso.glb`, `idle.glb`, `npc/`, `vehicules/`, inclus en base64 par `@glb(...)` / `@glbs(...)`.

Après toute modification : `node build.js` (régénère `index.html` et `vignette/poumon-vignette.js`, vérifie la syntaxe). Ne pas modifier `index.html` à la main.

## Paquet npm (`paquet/`)

`node build.js` remplit aussi `paquet/` : `vignette.js` (la vignette) et `experience/index.html` (la page complète). Comment le brancher au projet principal (SvelteKit) : voir `paquet/README.md`, section « Brancher au projet principal » (`monterVignette()` pose la vignette fixe en haut à droite, 15 % de la hauteur de l’écran). Publié sur npm : https://www.npmjs.com/package/poumon-filtre-urbain. Nouvelle version : monter `version` dans `paquet/package.json`, `node build.js`, puis `cd paquet && npm publish` (compte npm avec 2FA, depuis un terminal Windows normal), ou sans publier : `npm pack` puis `npm install ./poumon-filtre-urbain-1.0.2.tgz` dans le projet principal.

Avant le premier build : `npm install` (esbuild, three, gsap, lenis : ils sont intégrés aux fichiers livrés, qui marchent ensuite sans Internet).
