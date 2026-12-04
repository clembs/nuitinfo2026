# Pingu — « Les lettres tombent »

Un jeu qui se greffe sur une page d'article existante. Au clic sur le bouton « Commencer », les lettres de
l'article tombent comme du sable. Le joueur les guide avec des traits de couleur, des éléments à pousser
et des boutons, pour remplir chaque boîte avec des lettres de sa couleur.

JavaScript pur, sans dépendance. Navigateurs récents, sur ordinateur (clavier).

## Fichiers

| Fichier | Rôle |
|---|---|
| `pingu-jeu.js` | le moteur autonome généré, prêt à intégrer à une page |
| `build.js` | assemble les sources avec `node pingu/build.js` |
| `src/` | sources du moteur, séparées par responsabilité |
| `pingu-jeu.css` | les styles du jeu, tous préfixés `pingu-` |
| `exemple.html` + `images/` | un article d'exemple prêt à jouer |
| `article-avant.html` / `article-apres.html` | le même article, avant et après conversion automatique |

Le bundle `pingu-jeu.js` est généré et ignoré par Git. Avant d'essayer le jeu, générez-le depuis
la racine du dépôt avec `node pingu/build.js`, puis ouvrez `pingu/exemple.html` ou servez le dossier
(`python3 -m http.server`).

## Intégration en deux balises

Dans le `<head>` de la page, sans rien modifier d'autre :

```html
<link rel="stylesheet" href="pingu-jeu.css">
<script>
window.PinguNiveaux = [{
  id: 'mon-niveau',
  crayons: { rouge: { traits: 3, longueur: 900 } }
}];
</script>
<script src="pingu-jeu.js" data-niveau="mon-niveau" defer></script>
```

Attributs de la balise `<script>` (tous facultatifs) :

| Attribut | Rôle | Défaut |
|---|---|---|
| `data-niveaux` | fichier de niveaux, `.js` ou `.json`, chemin relatif à la page | aucun |
| `data-bouton` | sélecteur CSS d'un bouton « commencer » existant | `.bouton-commencer` |
| `data-niveau` | identifiant du niveau à lancer, ou `auto` pour créer un niveau simple depuis les récipients HTML (aussi : `?pingu-niveau=…` dans l'URL) | premier niveau déclaré, sinon auto si des récipients existent |
| `data-touche-interaction` | touche d'interaction | `k` |
| `data-mode-crayon` | `bascule` (J pose / J lève) ou `maintien` (crayon posé tant que J est enfoncé) | `bascule` |
| `data-hud` | coin du tableau de bord : `bas-gauche`, `bas-droite`, `haut-gauche`, `haut-droite` | `bas-gauche` |
| `data-auto` | `non` pour lancer le jeu soi-même avec `PinguJeu.lancer()` | lancement automatique |

Un fichier `.json` ne se charge que si la page est servie en http(s). Un fichier `.js` marche aussi en local (`file://`).

Pour aller plus loin, définissez `window.PinguJeuConfig = { … }` avant le script. Il surcharge
l'objet `CONFIG` en tête de `pingu-jeu.js` : touches, palette, vitesse, physique, plafond de lettres, etc.
Un niveau peut aussi définir `limiteChute: '#zone-jeu'` pour retirer les lettres qui sortent par le bas
de cette zone et terminer le bilan sans attendre qu'elles atteignent le bas de toute la page.
La configuration `interactionsPingu: false` désactive l'activation des éléments interactifs par Pingu,
tout en laissant le site libre de les gérer au clic. Le bouton « Commencer » est toujours déclenché par
un clic souris, jamais par contact avec Pingu.

Ajoutez la classe `trappe` à un élément HTML qui possède un `id` pour créer automatiquement une trappe
de la même largeur juste au-dessus. Son identifiant de jeu est `trappe-<id-de-l-élément>` et il est
également écrit dans `data-pingu-trappe-id`. Pour l'ouvrir/fermer depuis un élément `.interactif`,
déclarez par exemple `effets: { porte: { action: 'basculer', cibles: '@trappe-plateforme' } }` et
utilisez `data-effet="porte"`. La trappe suit l'élément quand sa position ou sa taille change.

Ajoutez `recipient` et exactement une classe de couleur de la palette (`rouge`, `bleu`, etc.) au même
élément pour créer un récipient à ses dimensions et à sa position. Ajouter aussi `trappe` crée un
couvercle lié à ce récipient :

```html
<div id="bac-bleu" class="recipient bleu trappe"></div>
```

Le récipient est référencé par `@bac-bleu` et sa trappe par `@trappe-bac-bleu`. Le jeu inscrit aussi
les identifiants dans `data-pingu-recipient-id` et `data-pingu-trappe-id`. Les attributs facultatifs
`data-min`, `data-max`, `data-intrus-max` et `data-epaisseur` règlent le seuil de remplissage, les
intrus tolérés et l'épaisseur des parois. Les récipients suivent les changements de taille ou de
position de leur élément HTML.
L'attribut `onfull="maFonction()"` appelle une fonction globale portant ce nom, une seule fois
lorsque le récipient atteint son objectif de remplissage. L'expression doit être un nom de fonction
sans argument. La fonction peut ouvrir une trappe avec `PinguJeu.outils.ouvrirTrappe(id)` ou la fermer
avec `PinguJeu.outils.fermerTrappe(id)` ; ces méthodes acceptent l'identifiant de trappe, avec ou
sans `@`.

### Convertir un article sans fichier de niveau

Ajoutez les classes de couleur aux textes et aux récipients, puis les ressources du moteur. Si aucun
niveau n'est déclaré, Pingu déduit un niveau simple des récipients. Chaque récipient doit avoir un `id`
unique et une seule classe couleur. Le moteur génère aussi le bouton « Commencer » s'il n'en trouve pas :
il reste fixé en bas à droite et démarre uniquement au clic. Par défaut, chaque couleur de récipient reçoit
un crayon de 3 traits et 700 px d'encre, avec les paliers d'étoiles de base. Ces valeurs peuvent être
remplacées au niveau de la page par un niveau déclaré dans un `<script>` :

```html
<script>
window.PinguNiveaux = [{
  id: 'mon-niveau',
  crayons: {
    vert: { traits: 5, longueur: 900 },
    orange: { traits: 3, longueur: 600 }
  },
  notation: {
    deuxEtoiles: { encreMax: 0.75, traitsMax: 4 },
    troisEtoiles: { encreMax: 0.5, traitsMax: 2 }
  }
}];
</script>
<script src="pingu-jeu.js" data-niveau="mon-niveau" defer></script>
```

Les couleurs de récipients ou de boîtes sans entrée dans `crayons`, ainsi que les propriétés de crayon
oubliées, gardent les valeurs par défaut. Si `notation` est absente, les paliers par défaut sont utilisés.
Les seuils de remplissage restent réglables avec `data-min`, `data-max` et `data-intrus-max`.
La feuille commune donne aussi une taille et un style visuel par défaut aux récipients, ainsi que le
style fixe du bouton. Le site peut les personnaliser dans sa propre feuille CSS si nécessaire.

```html
<link rel="stylesheet" href="pingu-jeu.css">
<script src="pingu-jeu.js" defer></script>

<p class="tomber tomber--vert">Le texte vert tombe lettre par lettre.</p>
<p class="tomber tomber--orange">Le texte orange forme un deuxième tas.</p>
<div id="bac-vert" class="recipient vert"></div>
<div id="bac-orange" class="recipient orange"></div>
```

Le dossier contient [l'article avant conversion](./pingu/article-avant.html) et [l'article jouable après
conversion](./pingu/article-apres.html). Ce mode automatique est volontairement limité aux crayons,
récipients et étoiles par défaut ; pour des règles, effets ou dispositions personnalisés, déclarez un
niveau dans un `<script>` de la page, comme dans `pingu/exemple.html`.

## Modifier le moteur

Le fichier intégré `pingu-jeu.js` est généré : ne le modifiez pas directement. Les sources sont
dans `src/`, regroupées ainsi : configuration et utilitaires, physique, lettres et niveaux,
effets et pingouin, rendu et interface, règles et victoire, commandes et cycle de vie.
Après une modification, reconstruisez le fichier autonome depuis la racine du dépôt :

```sh
node pingu/build.js
```

Le script ne nécessite aucune dépendance. Il conserve l'intégration en une seule balise `<script>`.

## Classes à poser sur le site

| Classe(s) | Effet |
|---|---|
| `tomber` | chaque lettre du texte de l'élément (et de ses enfants) devient un grain qui tombe |
| `tomber--rouge` (ou `--bleu`…) | couleur des lettres de l'élément. Sans classe de couleur, la lettre est **neutre** : elle traverse tous les traits jusqu'à ce qu'on la repeigne |
| `solide` | les lettres s'y posent et s'y empilent (bloc, citation, image…) |
| `poussable` | Pingu pousse l'élément en marchant contre lui. L'élément reste où on le laisse et est solide pour les lettres |
| `zone-peinture` + `zone-peinture--bleu` | les lettres qui traversent l'élément deviennent bleues. La zone ne bloque pas les lettres |
| `bouton-peinture` + `bouton-peinture--bleu` | activé par Pingu, peint en bleu les lettres en jeu. Réglages possibles sur l'élément : `data-portee="toutes"` ou un sélecteur, `data-utilisations="1"`, `data-libelle="…"` |
| `interactif` + `data-effet="nom"` | élément de gameplay. Son effet est décrit dans le niveau sous `effets.nom` |
| `pingu-ignorer` ou `data-pingu-ignorer` | ce texte ne tombe jamais |

Les éléments interactifs reconnus :

- `<button>` : action ponctuelle, chaque activation bascule l'effet (ouvrir / fermer une trappe…) ;
- `<input type="range">` : Pingu s'approche, appuie sur K, puis règle la valeur avec ← → (K pour finir) ;
- `<details>` : s'ouvre ou se ferme, ce qui libère ou bloque un passage.

Le texte des boutons, curseurs et éléments de jeu ne tombe pas. Le bouton configuré pour commencer,
qu'il soit fourni par le site ou généré, est fixé en bas à droite et démarre la partie au clic de la souris ;
Pingu ne peut pas le déclencher en le touchant. Pendant la partie, les autres éléments ne réagissent pas à
la souris : seul Pingu les active (option `sourisSurElements: true` pour l'autoriser).

Couleurs disponibles par défaut : `rouge`, `bleu`, `vert`, `jaune`, `violet`, `orange`. Un niveau peut
en ajouter (`couleurs: { rose: '#e83e8c' }`).

## Commandes

| Touche | Action |
|---|---|
| Z Q S D ou W A S D | déplacer Pingu (la page défile pour le suivre) |
| J | poser / lever le crayon |
| 1, 2, 3… ou C | choisir la couleur du crayon |
| K | activer l'élément le plus proche |
| ← → | régler un curseur (après K) |
| R (deux fois) | recommencer le niveau : tout est replacé |
| H | aide (met le jeu en pause) |
| N | niveau suivant (après une victoire) |
| Échap | fermer un panneau, terminer un réglage, passer l'animation |

Les touches ne sont pas captées quand on tape dans un champ du site, ni avec Ctrl, Alt ou Cmd.

## Règles

- **Préparation.** Avant de cliquer sur « Commencer », on peut déjà tracer, pousser et activer des éléments.
- **Couleurs et traits.** Les lettres de couleurs différentes se traversent ; celles de même couleur
  se poussent. Une lettre ne s'appuie que sur les traits de sa couleur. Chaque crayon a un nombre de
  traits et une longueur d'encre limités par niveau ; le tableau de bord affiche ce qui reste.
- **Remplissage d'une boîte.** La boîte est découpée en colonnes. Dans chaque colonne, on prend le haut
  de la lettre la plus haute, et le niveau est la moyenne de ces hauteurs, en px depuis le fond.
  Les lettres d'une autre couleur dans la boîte sont des intrus, tolérés jusqu'à `intrusMax`.
- **Victoire.** Les lettres ne bougent plus (au plus 1 % d'entre elles dépassent 25 px/s pendant 2,5 s)
  et chaque boîte a un niveau entre son minimum et son maximum. Pingu saute alors hors de la page, la
  gravité change, il atterrit sur le bord inférieur de la fenêtre et entre dans un château.
- **Défaite.** Les lettres ne bougent plus mais une boîte n'est pas au bon niveau : un bandeau propose de
  recommencer. On peut aussi continuer, par exemple pour ouvrir une trappe. Le bandeau disparaît dès que
  les lettres repartent.
- **Étoiles.** 1 étoile pour la victoire, puis 2 et 3 selon les paliers du niveau (part de l'encre
  utilisée et nombre de traits). Le meilleur score est gardé dans `localStorage`.

## Format d'un niveau

Un niveau est un objet déclaré dans `window.PinguNiveaux` avant le script du moteur. Exemple :

```js
window.PinguNiveaux = [{
  id: 'mon-niveau', nom: 'Titre affiché',
  depart: { ancre: '.bouton-commencer', fx: 0, fy: 0.5, dx: -60 },  // position de départ de Pingu
  plafondLettres: 1000,                       // lettres physiques au maximum (performances)
  couleursAleatoires: false,                  // ou { couleurs: ['rouge','bleu'], cible: 'racines' | 'enfants' | 'mots' }
  elements: [{ selecteur: '.btn', classes: 'poussable', attributs: { 'data-effet': 'vent' } }], // classes posées par le niveau
  crayons: { rouge: { traits: 3, longueur: 900 } },   // par couleur : nombre de traits, encre en px
  boites: [
    { type: 'trigger', id: 'b1', couleur: 'rouge', trapdoorId: 'trappe-1', ancre: '#article', fx: 0, fy: 1,
      dx: -230, dy: 300, largeur: 190, hauteur: 220, min: 60, max: 160, intrusMax: 10 },
    { type: 'trapdoor', id: 'b2', couleur: 'bleu', trapdoorId: 'trappe-1', ancre: '@b1', fx: 1, fy: 0,
      dx: 220, dy: 0, largeur: 190, hauteur: 220, min: 60, max: 160, intrusMax: 10 }
  ],
  trappes: [{ id: 'trappe-1', apparence: 'trappe', ancre: '@b2', fy: 0, origine: [0.5, 1], largeur: '100%', hauteur: 14, closed: true }],
  solides: [{ id: 'bloc', apparence: 'bloc', ancre: '#article', fy: 1, largeur: '100%', hauteur: 14, actif: true }],
  effets: {                                   // reliés aux éléments par data-effet
    trappe: { action: 'basculer', cibles: ['trappe'] },   // aussi 'ouvrir', 'fermer'
    vent:   { action: 'vent', min: -1500, max: 1500 },    // px/s² ; zone: '#selecteur' pour le limiter
    lent:   { action: 'gravite', valeur: 0.4 }           // multiplicateur de gravité
  },
  boutonsPeinture: [{ selecteur: '#btn', portee: 'toutes', utilisations: 1 }],  // portée : 'toutes', sélecteur, '@id' ou zone
  notation: { deuxEtoiles: { encreMax: 0.75, traitsMax: 3 }, troisEtoiles: { encreMax: 0.6, traitsMax: 2 } },
  suivant: 'niveau-2'                         // proposé après la victoire
}];
```

**Positions.** `ancre` est un sélecteur CSS, ou `@id` d'un objet du niveau (une boîte, un solide).
`fx` et `fy` désignent un point de l'ancre (0 = gauche ou haut, 1 = droite ou bas) ; `dx` et `dy`
décalent ce point en px. `origine` indique quel point de l'objet s'y place : `[0, 0]` (coin haut-gauche,
par défaut), `[0.5, 1]` (milieu du bas)… `largeur` et `hauteur` sont en px ou en `%` de l'ancre.
Ancrer les objets sur des éléments de l'article garde le niveau juste si la mise en page change.

**Trappes et conteneurs spécialisés.** Déclare une trappe dans `trappes`, puis relie-la à un conteneur via `trapdoorId`. `type: 'trigger'` ouvre la trappe dès que le bac atteint `min` sans dépasser `intrusMax`; `type: 'trapdoor'` désigne le bac qui reçoit les lettres après l'ouverture. Chaque conteneur récepteur doit avoir le même `trapdoorId` que sa trappe.

**Cibles des effets.** Ce sont les `id` des solides du niveau, ou des sélecteurs d'éléments `.solide` du site.

`basculer` : quand l'élément est activé (bouton enfoncé, `<details>` ouvert), les cibles passent à
l'inverse de leur état initial.

**Lettres « en jeu ».** Un bouton de peinture ne repeint pas les lettres déjà rangées dans une boîte,
sauf avec `memeDansBoites: true`.

## API JavaScript

```js
PinguJeu.lancer('crayon-2');   // lance un niveau (ou relance)
PinguJeu.recommencer();
PinguJeu.arreter();            // retire le jeu (le texte tombé ne revient qu'au rechargement)
PinguJeu.etat();               // phase, niveaux des boîtes, encre… utile pour régler un niveau
PinguJeu.ajouterNiveau({...});
// Outils de conception, à taper dans la console :
PinguJeu.outils.tracer('rouge', [[x1, y1], [x2, y2]]);  // trace un trait (coordonnées de la page)
PinguJeu.outils.activer('#btn-partager');               // active un élément comme Pingu
PinguJeu.outils.regler('#curseur-souffle', 6);
PinguJeu.outils.commencer();                            // fait tomber les lettres
```

## Bon à savoir

- **Mise en page.** Le texte qui tombe devient transparent mais garde sa place. La page ne bouge donc
  pas pendant la chute. Si la fenêtre est redimensionnée pendant la chute, les lettres déjà tombées
  ne suivent pas.
- **`<details>`.** Un `<details>` qui s'ouvre peut décaler la page. Préférez un contenu affiché
  par-dessus (`position: absolute`), comme dans l'exemple.
- **Poussables.** Ils sont déplacés avec la propriété CSS `translate`, qui s'ajoute à un éventuel
  `transform` du site. Un élément `inline` passe en `inline-block`. Un parent en `overflow: hidden`
  coupera l'élément s'il sort de ce parent.
- **Performances.** Environ 900 lettres tournent à 60 images/s sur un ordinateur récent. Le plafond
  `plafondLettres` garde des lettres réparties dans tout le texte ; les autres s'évaporent.
- **Isolation.** Le jeu ajoute un calque fixe (`.pingu-scene`) transparent aux clics, et une feuille
  `#pingu-styles-couleurs` qui colore les textes `.tomber--<couleur>`. Toutes ses classes commencent
  par `pingu-` et ne s'appliquent que pendant la partie. En cas d'erreur, le jeu s'arrête sans
  casser la page et l'écrit dans la console.
