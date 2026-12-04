/* ============================================================================
   PINGU — fichier de niveaux
   Chaque niveau est un objet de données ajouté à window.PinguNiveaux.
   Le jeu charge ce fichier grâce à l'attribut data-niveaux de sa balise
   <script>. Un niveau peut aussi être écrit en JSON (même structure).

   Positions des objets créés par le jeu (boîtes, solides, portées) :
     ancre   : sélecteur CSS d'un élément de la page, ou « @id » d'un objet du
               niveau (boîte, solide). Sans ancre : la page entière.
     fx, fy  : point de l'ancre visé, en fraction (0 = gauche/haut, 1 = droite/bas)
     dx, dy  : décalage en pixels depuis ce point
     origine : point de l'objet posé là ([0,0] = coin haut-gauche par défaut,
               [0.5,1] = milieu du bas…)
     largeur, hauteur : en px, ou en % de l'ancre ("100%")
   ============================================================================ */
(window.PinguNiveaux = window.PinguNiveaux || []).push({

  id: 'crayon-1',
  nom: 'Chambre de test 01',

  // Où Pingu apparaît (ici : à gauche du bouton « Commencer »).
  depart: { ancre: '.bouton-commencer', fx: 0, fy: 0.5, dx: -60 },

  // Nombre maximal de lettres physiques (performances). 0 = sans limite.
  plafondLettres: 1000,

  // Option : donner des couleurs au hasard aux éléments .tomber qui n'en ont pas.
  //   couleursAleatoires: { couleurs: ['rouge', 'bleu'], cible: 'racines' | 'enfants' | 'mots' },
  couleursAleatoires: false,

  // Classes posées par le niveau sur des éléments du site (pas besoin de toucher au HTML).
  // Ici, le bouton « S'abonner » de l'en-tête devient un élément poussable.
  elements: [
    { selecteur: '.btn-abonner', classes: 'poussable' }
  ],

  // Un crayon par couleur : nombre de traits et longueur totale d'encre (px).
  crayons: {
    rouge: { traits: 3, longueur: 1100 },
    bleu:  { traits: 3, longueur: 1100 }
  },

  // Boîtes : une couleur, une taille, et le niveau de remplissage visé (min / max),
  // en px depuis le fond intérieur (ou en %). intrusMax : lettres d'une autre couleur tolérées.
  boites: [
    { type: 'trigger', id: 'boite-rouge', couleur: 'rouge', ancre: '#article', fx: 1, fy: 1, dx: -170, dy: -250,
      largeur: 190, hauteur: 230, min: 100, max: 200, intrusMax: 15, trapdoorId: 'trappe-bleue' },
    { type: 'trapdoor', id: 'boite-bleue', couleur: 'bleu', ancre: '#article', fx: 1, fy: 1, dx: 120, dy: -250,
      largeur: 190, hauteur: 200, min: 50, max: 130, intrusMax: 10, trapdoorId: 'trappe-bleue' }
  ],

  trappes: [
    { id: 'trappe-bleue', apparence: 'trappe', etiquette: 'Trappe', closed: true,
      ancre: '@boite-bleue', fx: 0.5, fy: 0, origine: [0.5, 1], dy: -12,
      largeur: '100%', hauteur: 14 }
  ],

  // Effets des éléments .interactif, reliés par leur attribut data-effet.
  effets: {
    // <input type="range" data-effet="vent"> : vent latéral de -1500 à +1500 px/s² (gravité : 1500).
    vent: { action: 'vent', min: -1500, max: 1500, libelle: "Flux d'air" }
  },

  // Réglages des boutons .bouton-peinture (sinon : attributs data-portee / data-utilisations).
  boutonsPeinture: [
    { selecteur: '#btn-surligner', utilisations: 1,
      libelle: 'Peindre toutes les lettres en bleu',
      portee: 'toutes' }
  ],

  // Étoiles en plus de celle de la victoire : part de l'encre totale utilisée et nombre de traits.
  notation: {
    deuxEtoiles:  { encreMax: 0.75, traitsMax: 3 },
    troisEtoiles: { encreMax: 0.6, traitsMax: 2 }
  },

  // Niveau proposé après la victoire (bouton « Niveau suivant »).
  suivant: 'crayon-2'
});


/* ----------------------------------------------------------------------------
   Niveau 2 : même laboratoire, nouvelles règles.
   - les couleurs des mots sont tirées au hasard (option couleursAleatoires) ;
   - les deux boîtes demandent un tri différent ;
   - le curseur règle le vent latéral.
   ---------------------------------------------------------------------------- */
(window.PinguNiveaux = window.PinguNiveaux || []).push({
  id: 'crayon-2',
  nom: 'Chambre de test 02',
  depart: { ancre: '.bouton-commencer', fx: 0, fy: 0.5, dx: -60 },
  plafondLettres: 900,
  couleursAleatoires: { couleurs: ['rouge', 'bleu'], cible: 'mots' },
  crayons: {
    rouge: { traits: 2, longueur: 1000 },
    bleu:  { traits: 2, longueur: 1000 }
  },
  boites: [
    { id: 'boite-rouge', couleur: 'rouge', ancre: '#article', fx: 1, fy: 1, dx: -170, dy: -250,
      largeur: 190, hauteur: 230, min: 60, max: 180, intrusMax: 20 },
    { id: 'boite-bleue', couleur: 'bleu', ancre: '#article', fx: 1, fy: 1, dx: 120, dy: -250,
      largeur: 190, hauteur: 230, min: 60, max: 180, intrusMax: 20 }
  ],
  effets: {
    vent: { action: 'vent', min: -1500, max: 1500, libelle: "Flux d'air" }
  },
  boutonsPeinture: [
    { selecteur: '#btn-surligner', portee: 'toutes', utilisations: 1, libelle: 'Tout peindre en bleu' }
  ],
  notation: {
    deuxEtoiles:  { encreMax: 0.8, traitsMax: 3 },
    troisEtoiles: { encreMax: 0.6, traitsMax: 2 }
  }
});
