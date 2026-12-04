  /** @file Configuration du jeu, état partagé et fonctions utilitaires communes. */
  /* ==========================================================================
     ==== 1. CONFIGURATION PAR DÉFAUT
     Tout est surchargeable : attributs data-* de la balise <script>, objet
     window.PinguJeuConfig défini avant le script, ou données du niveau.
     ========================================================================== */
  var CONFIG = {
    // Sélecteur CSS du bouton « commencer » fourni par le site (data-bouton).
    boutonCommencer: '.bouton-commencer',
    // Fichier de niveaux à charger, .js ou .json (data-niveaux). Chemin relatif à la page.
    fichierNiveaux: null,
    // Identifiant du niveau à lancer (data-niveau ou ?pingu-niveau=… dans l'URL). Défaut : le premier.
    niveau: null,
    // Lancer le jeu au chargement de la page (data-auto="non" pour appeler PinguJeu.lancer() soi-même).
    auto: true,
    // Afficher l'aide la première fois (mémorisé dans localStorage).
    aideAuDemarrage: true,
    // Autoriser Pingu à activer les éléments de jeu.
    interactionsPingu: true,
    // Coin du tableau de bord : 'bas-gauche', 'bas-droite', 'haut-gauche', 'haut-droite'.
    positionHud: 'bas-gauche',

    // Touches : valeurs de KeyboardEvent.key en minuscules. WASD et ZQSD sont reconnus ensemble.
    // Les crayons se choisissent aussi avec les touches 1 à 9 (rangée du haut ou pavé numérique).
    touches: {
      haut: ['w', 'z'], bas: ['s'], gauche: ['a', 'q'], droite: ['d'],
      crayon: ['j'],
      interaction: ['k'],          // data-touche-interaction="e" pour la changer
      couleurSuivante: ['c'],
      recommencer: ['r'],
      aide: ['h'],
      niveauSuivant: ['n'],
      reglageMoins: ['arrowleft'], reglagePlus: ['arrowright'], // réglage d'un <input type="range">
      echap: ['escape']
    },
    // 'bascule' : J pose le crayon, J le relève. 'maintien' : posé tant que J est enfoncé.
    modeCrayon: 'bascule',

    // Palette : nom → couleur CSS. Les classes tomber--<nom>, zone-peinture--<nom>,
    // bouton-peinture--<nom> utilisent ces noms. Un niveau peut en ajouter (clé « couleurs »).
    couleurs: {
      rouge: '#e03e3e', bleu: '#2f6fdf', vert: '#1f9d55', jaune: '#d99a00',
      violet: '#8b4fd8', orange: '#ef7a1a'
    },
    // Couleur des lettres sans classe de couleur (null = couleur d'origine du texte).
    // Ces lettres « neutres » traversent tous les traits, jusqu'à ce qu'on les repeigne.
    couleurNeutre: null,

    pingouin: {
      vitesse: 240,            // px/s
      taille: 54,              // taille affichée (px)
      collision: 30,           // côté du carré de collision pour pousser / toucher (px)
      porteeInteraction: 42,   // distance max au bord d'un élément pour l'activer (px)
      suivreDefilement: true   // la page défile pour garder Pingu visible
    },

    physique: {
      gravite: 1500,            // px/s²
      sousPas: 3,               // sous-pas par image (stabilité)
      iterations: 2,            // passes de résolution des contacts par sous-pas
      frottementSol: 0.01,      // faible frottement : les lettres glissent sur les surfaces
      frottementTrait: 0,       // pas de frottement contre les traits
      frottementLettres: 0.01,  // les lettres se déplacent plus librement en tas
      amortissement: 0.9999,    // faible freinage de l'air (par sous-pas)
      vitesseMax: 720,          // px/s : borne qui empêche de traverser les traits fins
      vitesseSeparation: 40,    // px/s : vitesse max créée en séparant deux corps (évite les « explosions »)
      seuilSommeil: 16,         // px/s : en dessous, une lettre finit par s'endormir (figée)
      dureeSommeil: 0.25,       // s passées sous ce seuil avant de s'endormir
      seuilReveil: 70           // px/s : une lettre plus rapide réveille ses voisines
    },

    lettres: {
      plafond: 1200,   // nombre max de lettres physiques (0 = sans limite). Surchargé par le niveau.
      rayonMin: 0.2,   // rayon de collision, en proportion de la taille de police
      rayonMax: 0.42,
      // Textes jamais transformés en lettres (en plus des éléments de jeu et du bouton commencer).
      ignorer: 'script, style, noscript, textarea, select, option, button, input, svg, canvas, iframe, .pingu-ignorer, [data-pingu-ignorer]'
    },
    traits: { epaisseur: 6, pas: 6 },  // épaisseur affichée et pas d'échantillonnage (px)
    boites: { epaisseurParoi: 8, intrusMax: 5, largeurColonne: 12 },
    niveauDefaut: {
      crayon: { traits: 3, longueur: 700 },
      notation: {
        deuxEtoiles: { encreMax: 0.75, traitsMax: 3 },
        troisEtoiles: { encreMax: 0.6, traitsMax: 2 }
      }
    },

    repos: {
      seuilVitesse: 25,  // px/s : une lettre plus lente est considérée immobile
      tolerance: 0.01,   // part des lettres qui peuvent encore frémir (1 %, au moins 2)
      duree: 2.5,        // s pendant lesquelles le calme doit tenir
      delaiMin: 1.5      // s après le départ avant de pouvoir conclure
    },

    memoriserScore: true,       // meilleur score par niveau dans localStorage
    sourisSurElements: false,   // false : seuls les gestes de Pingu activent les éléments de jeu
    zIndex: 2147483000
  };

  /* ==========================================================================
     ==== 2. UTILITAIRES
     ========================================================================== */
  function avert(msg) { if (window.console) console.warn('[Pingu] ' + msg); }

  function $$(sel, racine) {
    if (!sel) return [];
    try { return Array.prototype.slice.call((racine || document).querySelectorAll(sel)); }
    catch (e) { avert('sélecteur invalide : ' + sel); return []; }
  }
  function $1(sel) { return $$(sel)[0] || null; }
  function correspond(el, sel) { try { return el.matches(sel); } catch (e) { return false; } }

  function creer(tag, classe, parent, html) {
    var el = document.createElement(tag);
    if (classe) el.className = classe;
    if (html != null) el.innerHTML = html;
    if (parent) parent.appendChild(el);
    return el;
  }

  function borner(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function nombre(v, defaut) { var n = parseFloat(v); return isFinite(n) ? n : defaut; }
  // Taille en px, ou en % d'une longueur de référence ("50%").
  function taille(v, ref, defaut) {
    if (v == null) return defaut;
    if (typeof v === 'string' && v.trim().slice(-1) === '%') return parseFloat(v) / 100 * ref;
    return nombre(v, defaut);
  }
  function echapperHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // Fusion profonde (les tableaux sont remplacés, pas fusionnés).
  function fusion(cible, source) {
    if (!source) return cible;
    Object.keys(source).forEach(function (k) {
      var v = source[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && cible[k] && typeof cible[k] === 'object' && !Array.isArray(cible[k])) fusion(cible[k], v);
      else cible[k] = v;
    });
    return cible;
  }

  // Rectangle d'un élément en coordonnées document.
  function rectDoc(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height };
  }
  function chevauche(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  // Chevauchement de plus de m px (ignore les contacts au sous-pixel près).
  function chevaucheDe(a, b, m) { return a.x < b.x + b.w - m && a.x + a.w > b.x + m && a.y < b.y + b.h - m && a.y + a.h > b.y + m; }
  function dansRect(r, x, y) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function distanceRect(r, x, y) {
    var dx = Math.max(r.x - x, 0, x - (r.x + r.w)), dy = Math.max(r.y - y, 0, y - (r.y + r.h));
    return Math.sqrt(dx * dx + dy * dy);
  }
  function docLargeur() { var d = document.documentElement; return Math.max(d.scrollWidth, d.clientWidth); }
  function docHauteur() {
    var d = document.documentElement;
    return Math.max(d.scrollHeight, document.body ? document.body.scrollHeight : 0, window.innerHeight);
  }

  // Un champ où l'on tape du texte : le jeu ne capture alors pas le clavier.
  function estEditable(el) {
    if (!el || !el.tagName) return false;
    if (el.isContentEditable) return true;
    var t = el.tagName;
    if (t === 'TEXTAREA' || t === 'SELECT') return true;
    if (t === 'INPUT') {
      var ty = (el.type || 'text').toLowerCase();
      return ['range', 'checkbox', 'radio', 'button', 'submit', 'reset', 'color', 'file', 'image'].indexOf(ty) < 0;
    }
    return false;
  }

  function stockageLire(cle) { try { return JSON.parse(localStorage.getItem('pingu-jeu:' + cle)); } catch (e) { return null; } }
  function stockageEcrire(cle, v) { try { localStorage.setItem('pingu-jeu:' + cle, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }

  /* ---- Palette de couleurs du niveau ---- */
  var PAL = { noms: [], valeurs: [], index: {} };

  function construirePalette(extra) {
    var c = fusion(fusion({}, CONFIG.couleurs), extra || {});
    PAL.noms = Object.keys(c).slice(0, 120);
    PAL.valeurs = PAL.noms.map(function (n) { return c[n]; });
    PAL.index = {};
    PAL.noms.forEach(function (n, i) { PAL.index[n] = i; });
  }
  // Cherche une classe « <prefixe><nom de couleur> » sur l'élément. Renvoie l'indice ou -1.
  function couleurClasse(el, prefixe) {
    if (!el || !el.classList) return -1;
    for (var k = 0; k < el.classList.length; k++) {
      var c = el.classList[k];
      if (c.indexOf(prefixe) === 0) {
        var nom = c.slice(prefixe.length);
        if (Object.prototype.hasOwnProperty.call(PAL.index, nom)) return PAL.index[nom];
      }
    }
    return -1;
  }
  function nomCouleur(i) { return i >= 0 ? PAL.noms[i] : 'neutre'; }
  function valeurCouleur(i) { return i >= 0 ? PAL.valeurs[i] : '#777'; }

  // Colore le texte des éléments .tomber--<nom> (aperçu avant la chute). Feuille générée car la
  // palette est configurable ; toutes les règles sont limitées à html.pingu-actif.
  function injecterStylesCouleurs() {
    var st = document.getElementById('pingu-styles-couleurs');
    if (!st) { st = document.createElement('style'); st.id = 'pingu-styles-couleurs'; document.head.appendChild(st); }
    var css = '';
    PAL.noms.forEach(function (n, i) { css += 'html.pingu-actif .tomber--' + n + ' *{color:' + PAL.valeurs[i] + '}\n'; });
    PAL.noms.forEach(function (n, i) { css += 'html.pingu-actif .tomber--' + n + '{color:' + PAL.valeurs[i] + '}\n'; });
    st.textContent = css;
  }

  /* ---- État global ---- */
  var J = {
    phase: 'inactif',     // 'preparation' | 'chute' | 'victoire' | 'termine'
    touches: {}, monde: { w: 0, h: 0 }, frame: 0, tPrec: 0, accu: 0,
    tChute: 0, tCalme: 0, evaluationArmee: false, pause: false,
    cible: null, cibleEl: null, reglage: null, reglageAttente: 0,
    boutonCommencer: null, rectCommencer: null,
    anim: null, score: null, meilleur: null, panneau: null, defaiteAffichee: false,
    effets: [], evap: [], confirmeR: 0, hudSale: true, raf: 0, ecouteurs: [],
    dernierMsg: '', tDernierMsg: 0, tBloque: 0
  };
  var N = null;     // niveau en cours (données + objets créés)
  var UI = {};      // éléments d'interface
  var R = { canvas: null, ctx: null, dpr: 1, vw: 0, vh: 0 };
