# Cardio-Greffe 2046 — défi Ctrl+Alt+Lab

Défi Nuit de l'Info 2026 proposé par le myDiL (fablab de l'EPSI Lille) : **donner vie à un objet connecté imaginaire** sur une page web, sans matériel, avec des données simulées (principe du jumeau numérique).

Page du défi : https://www.nuitdelinfo.com/defis/01a21de8-b424-7777-ba0f-f255a4769b1a

## Présentation de l'objet

**Cardio-Greffe 2046** est un cœur artificiel autonome, exposé en fonctionnement dans la salle « Médecine du futur » du Musée des réussites de l'Humanité (2026 → 2046), le thème national de cette édition.

Il illustre une réussite médicale : un cœur qui adapte son rythme à l'effort. Ses capteurs mesurent la fréquence cardiaque (bpm) et la pression artérielle (mmHg). Si la fréquence dépasse le seuil de sécurité, le cœur passe seul en mode protégé et prévient l'équipe médicale.

Le jumeau numérique est une visite 3D du musée (bâtiment classique prolongé d'un dôme futuriste en verre). On voit d'abord le musée en entier, puis **le défilement** de la page fait avancer la caméra dans le musée jusqu'au cœur (un clic sur l'œuvre y mène aussi), qui bat au rythme simulé. Des textes 2D aux couleurs du musée accompagnent la visite : plaque d'entrée, cartel de l'œuvre (style étiquette de musée) et panneau de mesures en direct. Échap ou « Vue d'ensemble » ramène à la vue globale.

## Les 5 exigences du défi

| # | Exigence | Ce que fait la page |
|---|----------|---------------------|
| 1 | Identité de l'objet | Fiche en haut de page : nom, mesures, installation, utilité en lien avec le musée |
| 2 | Données simulées crédibles | Cycle lent d'activité, bruit corrélé, pics d'effort qui retombent. Pas de valeurs aléatoires brutes |
| 3 | Affichage en direct | Mise à jour chaque seconde : valeurs, panneau accroché sur le cœur 3D, courbe des 2 dernières minutes |
| 4 | Réaction au seuil | Au-dessus de 130 bpm : cœur rouge vif, bandeau d'alerte, mode sécurité (les pics sont amortis), entrée au journal, retour automatique à la normale |
| 5 | Bouton « Simuler un dépassement » | Provoque un pic d'effort immédiat et donc la réaction du point 4 |

## Barème (sur 20) et choix faits

- **Pertinence du thème (5)** : objet exposé dans le musée, réussite de la période 2026 → 2046.
- **Crédibilité de la simulation (4)** : cycle + bruit AR(1) + pics, pression liée à la fréquence.
- **Affichage en direct, lisibilité (4)** : grandes valeurs, courbe avec ligne de seuil, couleurs vert/rouge doublées d'un texte.
- **Réaction au seuil (4)** : changement visuel, message, action automatique, journal.
- **Originalité, interaction, finition (3)** : cœur 3D modélisé sous Blender, battement « lub-dub », rotation à la souris, panneau de données sur l'objet.

Accessibilité : le statut est annoncé par `aria-live`, la courbe a un texte alternatif, l'animation d'alerte s'arrête avec `prefers-reduced-motion`.

## Lancer la page

Ouvrir `index.html` dans le navigateur (double-clic). Aucun serveur n'est nécessaire : le modèle 3D est intégré dans le fichier. Une connexion internet est nécessaire, car `<model-viewer>` est chargé depuis un CDN Google.

## Contenu

- `index.html` : la page complète (HTML, CSS, JavaScript, three.js, GSAP et Lenis via CDN, et musée 3D intégré en base64), sans build. C'est le seul fichier utile.
- `musee.glb` : source du musée 3D (508 Ko), modélisé dans Blender : salle, colonnes, panneaux bleu-vert, dôme en verre, anneau suspendu, escalier, socle et cœur.
- `coeur.glb` : source du cœur seul (149 Ko). Le cœur est recoloré et animé en JavaScript selon l'état. Ces deux `.glb` ne sont plus chargés par la page.

## Fonctionnement de la simulation

- Fréquence : `72 + 8·sin(t/45) + effort + bruit`, avec un bruit corrélé qui évite les sauts brusques.
- Effort : des pics aléatoires (escalier, émotion) qui retombent lentement.
- Mode sécurité : au-dessus du seuil, les pics retombent beaucoup plus vite. Le retour à la normale se fait 20 bpm sous le seuil, après un minimum de 15 s.
- Battement 3D : deux bosses par cycle, à la fréquence simulée.

## Autres objets envisagés

Idées étudiées, toutes liées au musée.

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
5. **Cardio-Greffe** : **choisie**, rythme cardiaque très lisible et animation 3D simple.
6. **Réservoir-Mémoire** : température d'un serveur d'archives. Réaction : bascule du refroidissement et copie des données.
7. **Fauteuil-Guide** : inclinaison et vitesse d'un fauteuil autonome. Réaction : freinage.

Une première version de la page, **HygroVitrine 2046** (humidité d'une vitrine de musée, seuil 65 %), a servi de base avant le passage à Cardio-Greffe.

## Pistes d'amélioration

- Régler à l'œil la taille du battement (7 %) et la position du panneau sur le cœur (`data-position`).
- Ajouter un second capteur affiché sur le cœur 3D.
- Rendre la page 100 % hors ligne en copiant `<model-viewer>` dans le fichier.
