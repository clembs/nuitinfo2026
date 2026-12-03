# Poumon-Filtre 2046 — défi Ctrl+Alt+Lab

Défi Nuit de l'Info 2026 proposé par le myDiL (fablab de l'EPSI Lille) : **donner vie à un objet connecté imaginaire** sur une page web, sans matériel, avec des données simulées (principe du jumeau numérique).

Page du défi : https://www.nuitdelinfo.com/defis/01a21de8-b424-7777-ba0f-f255a4769b1a

## Présentation de l'objet

**Poumon-Filtre 2046** est un arbre artificiel dépolluant, exposé en fonctionnement dans la salle « Villes qui respirent » du Musée des réussites de l'Humanité (2026 → 2046), le thème national de cette édition.

Il illustre une réussite écologique : un arbre planté sur les places et carrefours, qui aspire les particules fines et capte le CO₂ là où les vrais arbres ne poussent pas. Ses capteurs mesurent les particules fines PM2.5 (µg/m³) et le CO₂ capté (g/h). Si la pollution dépasse le seuil d'alerte, ses ventilateurs passent seuls en mode turbo et il prévient les services de la ville.

Le jumeau numérique est une visite 3D du musée (bâtiment classique prolongé d'un dôme futuriste en verre). On voit d'abord le musée en entier, puis **le défilement** de la page fait avancer la caméra jusqu'à l'arbre (un clic sur l'œuvre y mène aussi). Les particules de pollution tourbillonnent autour de lui et sont aspirées par son feuillage. Leur nombre suit la mesure en direct. Des textes 2D aux couleurs du musée accompagnent la visite : plaque d'entrée, cartel de l'œuvre (style étiquette de musée) et panneau de mesures en direct. Échap ou « Vue d'ensemble » ramène à la vue globale.

## Les 5 exigences du défi

| # | Exigence | Ce que fait la page |
|---|----------|---------------------|
| 1 | Identité de l'objet | Cartel de l'œuvre : nom, mesures, installation, utilité en lien avec le musée |
| 2 | Données simulées crédibles | Cycle du trafic, bruit corrélé, épisodes de pollution (bouchon, chantier) qui retombent. Pas de valeurs aléatoires brutes |
| 3 | Affichage en direct | Mise à jour chaque seconde : valeurs, repère au-dessus de l'arbre 3D, particules 3D, courbe des 2 dernières minutes |
| 4 | Réaction au seuil | Au-dessus de 50 µg/m³ : feuillage rouge, ventilateur et « respiration » accélérés, bandeau d'alerte, mode turbo (la pollution retombe plus vite, le CO₂ capté double), entrée au journal, retour automatique à la normale |
| 5 | Bouton « Simuler un dépassement » | Provoque un épisode de pollution immédiat et donc la réaction du point 4 |

## Barème (sur 20) et choix faits

- **Pertinence du thème (5)** : objet exposé dans le musée, réussite de la période 2026 → 2046 (des villes plus saines).
- **Crédibilité de la simulation (4)** : cycle + bruit AR(1) + épisodes, CO₂ capté lié à la pollution et au mode.
- **Affichage en direct, lisibilité (4)** : grandes valeurs, courbe avec ligne de seuil, couleurs vert/rouge doublées d'un texte.
- **Réaction au seuil (4)** : changement visuel, message, action automatique, journal.
- **Originalité, interaction, finition (3)** : arbre 3D animé (feuillage qui respire, ventilateur, particules aspirées en spirale), visite du musée au défilement.

Accessibilité : le statut est annoncé par `aria-live`, la courbe a un texte alternatif, les animations sont réduites avec `prefers-reduced-motion`.

## Lancer la page

Ouvrir `index.html` dans le navigateur (double-clic). Aucun serveur n'est nécessaire : le musée 3D est intégré dans le fichier. Une connexion internet est nécessaire, car three.js, GSAP et Lenis sont chargés depuis un CDN.

## Contenu

- `index.html` : la page complète (HTML, CSS, JavaScript, three.js, GSAP et Lenis via CDN, et musée 3D intégré en base64), sans build. C'est le seul fichier utile.
- `musee.glb` : source du musée 3D, modélisé dans Blender : salle, colonnes, panneaux bleu-vert, dôme en verre, anneau suspendu, escalier, socle (et l'ancien cœur, masqué par la page).
- `coeur.glb` : source du cœur de la version précédente, plus utilisé.

L'arbre n'est pas un fichier 3D : il est construit en three.js dans `index.html` (bac, tronc, 6 branches, modules filtrants, ventilateur, nuage de particules) et posé à la place de l'ancien cœur sur le socle.

## Fonctionnement de la simulation

- PM2.5 : `18 + 7·sin(t/45) + épisode + bruit`, avec un bruit corrélé qui évite les sauts brusques.
- Épisodes : des pics aléatoires (bouchon, chantier, chaleur) qui retombent lentement.
- CO₂ capté : `240 + 6·PM2.5` g/h, multiplié par 2,2 en mode turbo.
- Mode turbo : au-dessus du seuil, la pollution retombe beaucoup plus vite. Le retour à la normale se fait 15 µg/m³ sous le seuil, après un minimum de 15 s.
- 3D : le nombre de particules visibles suit la mesure, leur vitesse d'aspiration et celle du ventilateur augmentent en turbo.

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
5. **Cardio-Greffe** : cœur artificiel, première version complète de la page (remplacée par le Poumon-Filtre).
6. **Réservoir-Mémoire** : température d'un serveur d'archives. Réaction : bascule du refroidissement et copie des données.
7. **Fauteuil-Guide** : inclinaison et vitesse d'un fauteuil autonome. Réaction : freinage.

Une première version de la page, **HygroVitrine 2046** (humidité d'une vitrine de musée, seuil 65 %), a servi de base avant le passage à Cardio-Greffe.
La page a ensuite été construite autour de **Cardio-Greffe 2046** (cœur artificiel, seuil 130 bpm), puis l'équipe a choisi le **Poumon-Filtre 2046**.

## Pistes d'amélioration

- Modéliser l'arbre sous Blender pour un rendu plus détaillé.
- Ajouter dans la salle une frise 2026 → 2046 et une maquette de rue polluée.
- Rendre la page 100 % hors ligne en copiant three.js, GSAP et Lenis dans le fichier.
