# Contrat des terrains de simulation (mini-moteur Poumon-Filtre urbain)

Chaque terrain est une fonction JavaScript autonome, écrite dans son fichier `terrains/<nom>.js`.
Le fichier contient UNIQUEMENT la déclaration de la fonction (et d'éventuelles fonctions utilitaires internes), sans `import`, sans `export`.
Il sera copié tel quel dans `index.html` (page unique ouverte en double-clic, three.js 0.170 chargé en module, aucun fichier externe, aucun réseau).

## Signature

```js
function terrainXxx(ctx) {
  const { THREE, mat, boite, alea, fenetres, arbreFiltre, foule } = ctx;
  const s = new THREE.Scene();
  ...
  return { nom, s, obstacles, arbres, mobiles, spawn, rayon, pmBase, tauxPic, fogBase, fogParPm };
}
```

## Ce que fournit `ctx`
- `THREE` : le module three.js.
- `mat(couleurHex, rugosite = 0.8, metal = 0)` : MeshStandardMaterial.
- `boite(w, h, d, materiau, x, y, z, parent)` : crée un Mesh boîte, l'ajoute à `parent`, le renvoie.
- `alea(a, b)` : nombre aléatoire entre a et b.
- `fenetres()` : CanvasTexture de façade d'immeuble (fenêtres) à répéter (`wrapS/T = RepeatWrapping`, `repeat.set(...)`).
- `arbreFiltre(x, z, parent)` : plante le Poumon-Filtre urbain (arbre artificiel de ~3 m, 5 m d'envergure, avec bac rond de rayon 1,6 m) en (x, z) au sol (y = 0) et renvoie son Group. Le terrain doit l'ajouter à `arbres` ET déclarer son obstacle `{ x, z, w: 1.7, d: 1.7 }`.
- `foule(n, zone, parent, options)` : crée n piétons PNJ qui marchent entre des points d'une zone `{ x0, x1, z0, z1 }`, les ajoute à `parent`, renvoie un tableau d'objets mobiles (à concaténer dans `mobiles`). `options` facultatives : `{ vitesse: [min, max], couleurs: [hex, ...], evitePos: [{x,z,r}] }`.

## Ce que le terrain doit renvoyer
| Champ | Type | Sens |
|---|---|---|
| `nom` | string | nom affiché (« Très urbain », « Mi-urbain », « Pas urbain ») |
| `s` | THREE.Scene | scène complète : `background`, `fog` (THREE.FogExp2) et lumières incluses |
| `obstacles` | `{x, z, w, d}[]` | rectangles de collision au sol, centrés sur (x, z), demi-largeur `w` (axe x), demi-profondeur `d` (axe z), en mètres |
| `arbres` | Group[] | les Poumon-Filtre plantés (au moins 1, 2 possibles) |
| `mobiles` | Object3D[] | tout ce qui bouge : chaque élément a `userData.maj(dt, now)` (dt en secondes, now en ms) appelé à chaque image |
| `spawn` | THREE.Vector3 | position de départ du joueur (y = 0) |
| `rayon` | number | demi-taille du terrain jouable (le joueur est limité à [-rayon, rayon] en x et z) |
| `pmBase` | number | PM2.5 ambiant moyen en µg/m³ (très urbain ≈ 55, mi-urbain ≈ 24, pas urbain ≈ 10) |
| `tauxPic` | number | probabilité par seconde d'un pic de pollution (très urbain ≈ 0.025, mi-urbain ≈ 0.008, pas urbain ≈ 0.002) |
| `fogBase`, `fogParPm` | number | densité du brouillard = `fogBase + pm * fogParPm` (ordre de grandeur : 0.004 et 0.0002) |

## Règles
- Unités : mètres, axe y vers le haut, sol à y = 0. Le joueur mesure 1,7 m, marche à 2,4 m/s et court à 5,2 m/s. La caméra le suit à 7 m derrière lui et 3,4 m de haut : prévois des passages d'au moins 6 à 7 m de large (ou des murs bas) pour que la caméra ne traverse pas les murs.
- Aucune ressource externe : géométries three.js, couleurs, textures générées en canvas (512 px max). Pas de `fetch`, pas d'`import`.
- Budget : moins de 250 000 triangles et moins de 400 appels de dessin. Utilise `InstancedMesh` ou fusionne les géométries (`THREE.BufferGeometry` + `mergeGeometries` n'est PAS disponible : fusionne à la main ou utilise `InstancedMesh`) pour les objets répétés (immeubles, lampadaires, arbres, étals).
- Éclairage : `HemisphereLight` + une lumière directionnelle au minimum (pas d'ombres portées : `castShadow` désactivé, trop coûteux). Les lumières émissives (néons, lampadaires) se font avec des matériaux `emissive` et éventuellement quelques `PointLight` (5 maximum).
- Le terrain doit être lisible et beau de loin comme de près, et ressembler aux références visuelles qui te sont données. Le Poumon-Filtre doit être mis en valeur (place, dégagement, repère visuel) mais intégré au décor.
- Les objets du décor sont statiques (pas de `userData.maj` inutile). Seuls piétons, véhicules, enseignes animées, feuillages ou nuages qui bougent doivent être dans `mobiles`.
- Ne touche JAMAIS à `index.html`. Ne crée pas d'autres fichiers que le tien.

## Tester sans navigateur
```
cd "C:\Users\Jonathan\AppData\Local\Temp\claude\s\015042599631\scratchpad\harness"
node harness.mjs "C:\Users\Jonathan\Projets Claude\nuitDeLInfo\nuitinfo2026\terrains\<nom>.js" terrainXxx
```
Le banc de test construit la scène avec de faux `fenetres`, `arbreFiltre` et `foule`, vérifie le contrat, compte les triangles et les appels de dessin, et appelle `userData.maj` de chaque mobile. Il doit afficher `OK`. Tu ne peux pas voir le rendu : décris dans ton rapport ce que tu as construit et ce qui reste à contrôler à l'œil.

## Ajout : `ctx.pm()`
`ctx.pm()` renvoie la valeur actuelle du PM2.5 ambiant (µg/m³, mise à jour chaque seconde, de 3 à ~120). Utilise-la dans les `userData.maj` pour faire varier en direct la pollution visible (fumées, nuages, opacité). Dans le banc de test elle renvoie 55.

## Ajout : `ctx.tex` (textures réalistes)
`ctx.tex` vient de `terrains/textures.js` (textures procédurales canvas 256 px avec carte de relief, mises en cache).
- `tex.pbr(nom, rx, ry, opt)` renvoie un `MeshStandardMaterial` texturé. `nom` parmi : asphalte, herbe, terre, gravier, pave, brique, beton, bois, ecorce, rouille, crepi, tissu, feuillage. `rx`, `ry` : répétitions de la texture (une tuile ≈ 1 répétition ; pour un sol de 120 m avec tuile de 4 m, mets 30). `opt` : `couleur` (teinte multipliée à la texture, 0xffffff = neutre), `rugosite`, `metal`, `relief` (bumpScale), `emissive`, `emissiveIntensity`, `repli` (couleur si pas de DOM).
- `tex.carte(nom, rx, ry)` renvoie la `CanvasTexture` seule (ou null sans DOM).
- Sans DOM (banc de test) : matériau uni de couleur `repli`. Prévois toujours `repli`.
- Pour un plan ou une boîte, les UV sont 0..1 par face : règle `rx`, `ry` selon la taille réelle (par exemple sol 120 × 120 m, tuile de 3 m → 40, 40). Pour des InstancedMesh, ne mets pas de texture à échelle unique si la forme varie beaucoup ; une répétition de 1 convient.

## Ajout : `ctx.ecran(w, h, type)` (écrans du futur)
Renvoie un `THREE.Mesh` plan de `w` × `h` mètres, face vers +z local, dont la texture est un écran vivant redessiné chaque seconde (sans éclairage, lumineux). `type` : `'air'` (qualité de l'air PM2.5 en direct, couleur selon le seuil), `'mesures'` (PM2.5 + CO₂), `'pub'` (slogans futuristes 2046 qui défilent). Pose-le comme enfant de ton groupe, oriente-le (rotation.y) vers le joueur, légèrement devant la façade (décalage 0,05 m) pour éviter le z-fighting. Chaque écran = 1 appel de dessin : compte-les dans ton budget. Les écrans de même `type` ont chacun leur canvas : n'en crée pas plus de ~10. Dans le banc de test c'est un simple plan.

## Ajout : `ctx.voiture(i)` (vraies voitures low poly)
Renvoie un nouvel `Object3D` (copie) d'une voiture réaliste, ou `null` si les modèles ne sont pas encore chargés (prévois alors un repli : tes véhicules actuels en boîtes). `i` choisit le modèle (0 Corvette rouge, 1 Ferrari, 2 Honda Civic, 3 Porsche ; modulo 4). Chaque modèle : environ 4,6 m de long, 2 m de large, 1,4 m de haut, origine au centre au niveau du sol, **avant orienté vers +Z local**, 3 000 à 5 500 triangles, 2 à 3 matériaux (2 à 3 appels de dessin par voiture). Les copies partagent géométrie et matériaux : ne change pas les couleurs des matériaux. Pour rouler vers -z : rotation.y = Math.PI. Dans le banc de test c'est une boîte.

## Grand arbre et relief (2026-12-04)
- `ctx.arbreFiltre(x, z, parent)` pose l'arbre à l'échelle 3,5 (environ 12 m de haut). `ctx.arbreFiltre.rayon` (5,6 m, rayon du bac au sol) et `ctx.arbreFiltre.hauteur` (12,6 m) servent aux obstacles (`w = d = rayon + 0,1`, demi-largeurs) et aux dégagements (rien à moins de `rayon + 2` m). Ne pas écrire ces valeurs en dur.
- Champ optionnel du retour : `hauteur(x, z)` donne la hauteur du sol ; le moteur y pose le joueur et la caméra (relief de la prairie, trottoirs surélevés de la ville).
