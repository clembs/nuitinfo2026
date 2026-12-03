/*!
 * ============================================================================
 *  PINGU — « Les lettres tombent »
 *  Module de jeu autonome à greffer sur une page web existante.
 *  Version 1.0 — JavaScript pur, aucune dépendance.
 *
 *  Intégration (voir README.md) :
 *    <link rel="stylesheet" href="pingu-jeu.css">
 *    <script src="pingu-jeu.js" data-niveaux="pingu-niveaux.js"
 *            data-bouton=".bouton-commencer" defer></script>
 *
 *  Plan du fichier (chercher « ==== ») :
 *     1. Configuration par défaut
 *     2. Utilitaires
 *     3. Moteur physique des lettres (grains de sable)
 *     4. Lettres : extraction du texte de la page
 *     5. Niveau : préparation des objets (boîtes, solides, poussables, zones…)
 *     6. Effets : éléments interactifs et boutons de peinture
 *     7. Pingouin : déplacement, poussée, crayon, interaction
 *     8. Rendu sur le canvas
 *     9. Interface : HUD, bulle, messages, panneaux
 *    10. Règles : repos des lettres, victoire, défaite, notation
 *    11. Animation de victoire
 *    12. Clavier et souris
 *    13. Cycle de vie, boucle principale et API publique (window.PinguJeu)
 *
 *  Conventions : coordonnées « document » (origine en haut à gauche de la
 *  page, en pixels CSS), y vers le bas. Tout ce qui est ajouté à la page
 *  porte le préfixe « pingu- ».
 * ============================================================================
 */
(function () {
  'use strict';

  if (window.PinguJeu) return; // déjà chargé

  var SCRIPT = document.currentScript;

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
      frottementSol: 0.45,      // frottement de Coulomb contre murs, boîtes, solides
      frottementTrait: 0.12,    // contre les traits : faible, les lettres glissent
      frottementLettres: 0.35,  // entre lettres : donne des tas « de sable »
      amortissement: 0.9995,    // freinage de l'air (par sous-pas)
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

  /* ==========================================================================
     ==== 3. MOTEUR PHYSIQUE DES LETTRES
     Chaque lettre est un disque. Intégration de Verlet + projection des
     contacts (méthode « position-based »), en plusieurs sous-pas.
     - lettres ↔ lettres : grille spatiale (tri par comptage) ;
     - lettres ↔ décor : rectangles (boîtes, solides, poussables, trappes)
       et segments (traits, filtrés par couleur, rangés dans une grille) ;
     - frottement de Coulomb : glissement freiné au plus de μ × pénétration ;
     - sommeil : une lettre immobile est figée (stabilité et performances).
     Stockage en tableaux typés (une case par lettre).
     ========================================================================== */
  var Phys = {
    n: 0, x: null, y: null, px: null, py: null, r: null, ang: null,
    coul: null, actif: null, dort: null, calme: null,
    rMax: 4, largeur: 1000, hauteur: 1000,
    gravite: 1500, echelleGravite: 1, vent: 0, ventZone: null,
    murs: [],                       // rectangles actifs {x,y,w,h}
    zones: [],                      // zones de repeinture {x,y,w,h,c}
    segs: [], grilleSegs: new Map(), T: 32, margeSegs: 24,
    gc: 16, gnx: 1, gny: 1, gDebut: null, gCurseur: null, gItems: null, gCellule: null,
    vitesseMax: 0
  };

  function physAllouer(n) {
    var P = Phys;
    P.n = n;
    P.x = new Float32Array(n); P.y = new Float32Array(n);
    P.px = new Float32Array(n); P.py = new Float32Array(n);
    P.r = new Float32Array(n); P.ang = new Float32Array(n);
    P.ax = new Float32Array(n); P.ay = new Float32Array(n);   // points de repère pour le sommeil
    P.coul = new Int8Array(n); P.actif = new Uint8Array(n);
    P.dort = new Uint8Array(n); P.calme = new Uint16Array(n);
    P.gItems = new Int32Array(n); P.gCellule = new Int32Array(n);
  }

  function physDimensionner(w, h) {
    var P = Phys;
    P.largeur = w; P.hauteur = h;
    P.gc = Math.max(8, Math.ceil(P.rMax * 2));
    P.gnx = Math.ceil(w / P.gc) + 1;
    P.gny = Math.ceil(h / P.gc) + 1;
    var nc = P.gnx * P.gny;
    if (!P.gDebut || P.gDebut.length !== nc + 1) { P.gDebut = new Int32Array(nc + 1); P.gCurseur = new Int32Array(nc); }
  }

  // Range les lettres actives dans la grille (tri par comptage).
  function physGrille() {
    var P = Phys, n = P.n, gc = P.gc, gnx = P.gnx, gny = P.gny, nc = gnx * gny;
    var deb = P.gDebut, cur = P.gCurseur, cel = P.gCellule, it = P.gItems, x = P.x, y = P.y, act = P.actif;
    deb.fill(0);
    for (var i = 0; i < n; i++) {
      if (!act[i]) { cel[i] = -1; continue; }
      var cx = (x[i] / gc) | 0, cy = (y[i] / gc) | 0;
      if (cx < 0) cx = 0; else if (cx >= gnx) cx = gnx - 1;
      if (cy < 0) cy = 0; else if (cy >= gny) cy = gny - 1;
      var c = cy * gnx + cx;
      cel[i] = c; deb[c + 1]++;
    }
    for (var k = 0; k < nc; k++) deb[k + 1] += deb[k];
    cur.set(deb.subarray(0, nc));
    for (i = 0; i < n; i++) if (cel[i] >= 0) it[cur[cel[i]]++] = i;
  }

  // Contacts entre lettres (+ réveil des lettres endormies heurtées).
  function physContactsLettres(reveil2, sepMax) {
    var P = Phys, n = P.n, x = P.x, y = P.y, px = P.px, py = P.py, r = P.r, dort = P.dort, calme = P.calme;
    var gnx = P.gnx, gny = P.gny, deb = P.gDebut, it = P.gItems, cel = P.gCellule;
    var mu = CONFIG.physique.frottementLettres;
    for (var i = 0; i < n; i++) {
      var ci = cel[i];
      if (ci < 0) continue;
      var cx = ci % gnx, cy = (ci / gnx) | 0;
      for (var yy = cy - 1; yy <= cy + 1; yy++) {
        if (yy < 0 || yy >= gny) continue;
        for (var xx = cx - 1; xx <= cx + 1; xx++) {
          if (xx < 0 || xx >= gnx) continue;
          var c = yy * gnx + xx, fin = deb[c + 1];
          for (var k = deb[c]; k < fin; k++) {
            var j = it[k];
            if (j <= i) continue;
            var di = dort[i], dj = dort[j];
            if (di && dj) continue;
            var dx = x[j] - x[i], dy = y[j] - y[i], rr = r[i] + r[j], d2 = dx * dx + dy * dy, lim = rr + 1.5;
            if (d2 >= lim * lim) continue;
            // Une lettre rapide qui passe près d'une lettre endormie la réveille.
            if (di) {
              var vjx = x[j] - px[j], vjy = y[j] - py[j];
              if (vjx * vjx + vjy * vjy > reveil2) { dort[i] = 0; calme[i] = 0; P.ax[i] = x[i]; P.ay[i] = y[i]; di = 0; }
            } else if (dj) {
              var vix = x[i] - px[i], viy = y[i] - py[i];
              if (vix * vix + viy * viy > reveil2) { dort[j] = 0; calme[j] = 0; P.ax[j] = x[j]; P.ay[j] = y[j]; dj = 0; }
            }
            if (d2 >= rr * rr) continue;
            var d = Math.sqrt(d2), nx, ny;
            if (d > 1e-5) { nx = dx / d; ny = dy / d; } else { nx = 0; ny = 1; }
            var pen = rr - d;
            // Une lettre endormie se comporte comme un obstacle fixe. Sinon, la lettre du dessus
            // encaisse l'essentiel de la correction : les tas sont plus stables (moins de tassement).
            var wi, wj;
            if (di) { wi = 0; wj = 1; } else if (dj) { wi = 1; wj = 0; } else { wi = 0.5 + 0.3 * ny; wj = 1 - wi; }
            x[i] -= nx * pen * wi; y[i] -= ny * pen * wi;
            x[j] += nx * pen * wj; y[j] += ny * pen * wj;
            // Choc inélastique : la correction de position ne doit pas créer de vitesse de séparation
            // (sinon un tas qui tombe d'un coup « explose »). On retire l'excédent via px/py.
            var sep = ((x[j] - px[j]) - (x[i] - px[i])) * nx + ((y[j] - py[j]) - (y[i] - py[i])) * ny;
            if (sep > sepMax) {
              var ex = sep - sepMax;
              px[i] -= nx * ex * wi; py[i] -= ny * ex * wi;
              px[j] += nx * ex * wj; py[j] += ny * ex * wj;
            }
            if (mu > 0) {
              var rvx = (x[j] - px[j]) - (x[i] - px[i]), rvy = (y[j] - py[j]) - (y[i] - py[i]);
              var vn = rvx * nx + rvy * ny, tx = rvx - vn * nx, ty = rvy - vn * ny;
              var tl = Math.sqrt(tx * tx + ty * ty);
              if (tl > 1e-6) {
                var f = Math.min(1, mu * pen / tl);
                tx *= f; ty *= f;
                x[i] += tx * wi; y[i] += ty * wi;
                x[j] -= tx * wj; y[j] -= ty * wj;
              }
            }
          }
        }
      }
    }
  }

  // Contacts avec le décor : rectangles, traits de même couleur, bords de la page.
  function physContactsDecor(sepMax) {
    var P = Phys, n = P.n, x = P.x, y = P.y, px = P.px, py = P.py, r = P.r, dort = P.dort, act = P.actif, coul = P.coul;
    var murs = P.murs, nm = murs.length, grille = P.grilleSegs, T = P.T, W = P.largeur, H = P.hauteur;
    var muM = CONFIG.physique.frottementSol, muT = CONFIG.physique.frottementTrait;

    function contact(i, nx, ny, pen, mu) {
      x[i] += nx * pen; y[i] += ny * pen;
      var vx = x[i] - px[i], vy = y[i] - py[i], vn = vx * nx + vy * ny;
      // Pas de rebond créé par la correction (choc inélastique).
      if (vn > sepMax) { px[i] += nx * (vn - sepMax); py[i] += ny * (vn - sepMax); vx = x[i] - px[i]; vy = y[i] - py[i]; vn = sepMax; }
      if (mu > 0) {
        var tx = vx - vn * nx, ty = vy - vn * ny, tl = Math.sqrt(tx * tx + ty * ty);
        if (tl > 1e-6) { var f = Math.min(1, mu * pen / tl); x[i] -= tx * f; y[i] -= ty * f; }
      }
    }

    for (var i = 0; i < n; i++) {
      if (!act[i] || dort[i]) continue;
      var ri = r[i];
      // Rectangles
      for (var m = 0; m < nm; m++) {
        var M = murs[m], xi = x[i], yi = y[i];
        if (xi + ri <= M.x || xi - ri >= M.x + M.w || yi + ri <= M.y || yi - ri >= M.y + M.h) continue;
        var qx = xi < M.x ? M.x : (xi > M.x + M.w ? M.x + M.w : xi);
        var qy = yi < M.y ? M.y : (yi > M.y + M.h ? M.y + M.h : yi);
        var dx = xi - qx, dy = yi - qy, d2 = dx * dx + dy * dy;
        if (d2 > 1e-8) {
          if (d2 >= ri * ri) continue;
          var d = Math.sqrt(d2);
          contact(i, dx / d, dy / d, ri - d, muM);
        } else {
          // Centre à l'intérieur : on sort par le côté le plus proche.
          var g = xi - M.x, dr = M.x + M.w - xi, hh = yi - M.y, b = M.y + M.h - yi, mn = Math.min(g, dr, hh, b);
          if (mn === hh) contact(i, 0, -1, hh + ri, muM);
          else if (mn === g) contact(i, -1, 0, g + ri, muM);
          else if (mn === dr) contact(i, 1, 0, dr + ri, muM);
          else contact(i, 0, 1, b + ri, muM);
        }
      }
      // Traits (uniquement ceux de la couleur de la lettre)
      var liste = grille.get(((x[i] / T) | 0) + ((y[i] / T) | 0) * 65536);
      if (liste) {
        var cl = coul[i];
        for (var s = 0; s < liste.length; s++) {
          var S = liste[s];
          if (S.c !== cl) continue;
          var xs = x[i], ys = y[i];
          var t = ((xs - S.x1) * S.ex + (ys - S.y1) * S.ey) / S.l2;
          t = t < 0 ? 0 : (t > 1 ? 1 : t);
          var dxs = xs - (S.x1 + S.ex * t), dys = ys - (S.y1 + S.ey * t), rr = ri + S.r, dd = dxs * dxs + dys * dys;
          if (dd >= rr * rr) continue;
          var d3 = Math.sqrt(dd);
          if (d3 > 1e-5) contact(i, dxs / d3, dys / d3, rr - d3, muT);
          else contact(i, S.nx, S.ny, rr, muT);
        }
      }
      // Bords de la page : murs gauche/droit, sol en bas. Pas de plafond.
      if (x[i] < ri) contact(i, 1, 0, ri - x[i], muM);
      else if (x[i] > W - ri) contact(i, -1, 0, x[i] - (W - ri), muM);
      if (y[i] > H - ri) contact(i, 0, -1, y[i] - (H - ri), muM);
    }
  }

  // Un pas de simulation de durée dt (découpé en sous-pas).
  function physPas(dt) {
    var P = Phys, C = CONFIG.physique, S = Math.max(1, C.sousPas | 0), h = dt / S, h2 = h * h;
    var n = P.n, x = P.x, y = P.y, px = P.px, py = P.py, act = P.actif, dort = P.dort, calme = P.calme, coul = P.coul;
    var amort = C.amortissement, g = P.gravite * P.echelleGravite * h2, vent = P.vent * h2, vz = P.ventZone;
    var vmax = C.vitesseMax * h, vmax2 = vmax * vmax;
    var s2 = C.seuilSommeil * C.dureeSommeil; s2 *= s2;   // distance max parcourue pendant la durée de sommeil
    var ax = P.ax, ay = P.ay;
    var reveil2 = C.seuilReveil * h; reveil2 *= reveil2;
    var pasSommeil = Math.max(1, Math.round(C.dureeSommeil / h));
    var sepMax = C.vitesseSeparation * h;
    var zones = P.zones, nz = zones.length, i;

    for (var s = 0; s < S; s++) {
      // 1. Intégration de Verlet (gravité, vent, vitesse bornée)
      for (i = 0; i < n; i++) {
        if (!act[i] || dort[i]) continue;
        var vx = (x[i] - px[i]) * amort, vy = (y[i] - py[i]) * amort;
        px[i] = x[i]; py[i] = y[i];
        vy += g;
        if (vent !== 0 && (!vz || (x[i] >= vz.x && x[i] <= vz.x + vz.w && y[i] >= vz.y && y[i] <= vz.y + vz.h))) vx += vent;
        var v2 = vx * vx + vy * vy;
        if (v2 > vmax2) { var k = vmax / Math.sqrt(v2); vx *= k; vy *= k; }
        x[i] += vx; y[i] += vy;
      }
      // 2. Contacts
      physGrille();
      for (var it = 0; it < C.iterations; it++) { physContactsLettres(reveil2, sepMax); physContactsDecor(sepMax); }
      // 3. Zones de repeinture, puis sommeil
      for (i = 0; i < n; i++) {
        if (!act[i] || dort[i]) continue;
        for (var z = 0; z < nz; z++) {
          var Z = zones[z];
          if (coul[i] !== Z.c && x[i] >= Z.x && x[i] <= Z.x + Z.w && y[i] >= Z.y && y[i] <= Z.y + Z.h) coul[i] = Z.c;
        }
        // Sommeil : si la lettre s'est peu éloignée de son point de repère pendant la durée
        // de sommeil, elle s'endort (même si elle tremble sur place).
        if (++calme[i] >= pasSommeil) {
          var dx = x[i] - ax[i], dy = y[i] - ay[i];
          if (dx * dx + dy * dy < s2) { dort[i] = 1; px[i] = x[i]; py[i] = y[i]; }
          ax[i] = x[i]; ay[i] = y[i]; calme[i] = 0;
        }
      }
    }
    // Vitesse de la lettre la plus rapide (px/s) + rotation décorative des lettres qui roulent.
    var m2 = 0, iMax = -1, rapides = 0, sr = CONFIG.repos.seuilVitesse * h;
    sr *= sr;
    for (i = 0; i < n; i++) {
      if (!act[i] || dort[i]) continue;
      var ddx = x[i] - px[i], ddy = y[i] - py[i], d2 = ddx * ddx + ddy * ddy;
      if (d2 > m2) { m2 = d2; iMax = i; }
      if (d2 > sr) rapides++;
      P.ang[i] += ddx * S / P.r[i] * 0.6;
    }
    P.vitesseMax = Math.sqrt(m2) / h;
    P.iMax = iMax;
    P.nbRapides = rapides;   // lettres encore en mouvement (pour la détection du repos)
  }

  function physReveillerTout() {
    var P = Phys;
    for (var i = 0; i < P.n; i++) if (P.actif[i]) { P.dort[i] = 0; P.calme[i] = 0; P.ax[i] = P.x[i]; P.ay[i] = P.y[i]; }
  }
  function physReveillerRect(rx, ry, rw, rh) {
    var P = Phys;
    for (var i = 0; i < P.n; i++) {
      if (P.actif[i] && P.dort[i] && P.x[i] >= rx && P.x[i] <= rx + rw && P.y[i] >= ry && P.y[i] <= ry + rh) { P.dort[i] = 0; P.calme[i] = 0; P.ax[i] = P.x[i]; P.ay[i] = P.y[i]; }
    }
  }

  // Ajoute un segment de trait {x1,y1,x2,y2,r,c} à la grille des traits.
  function physAjouterSegment(S) {
    var P = Phys, T = P.T;
    S.ex = S.x2 - S.x1; S.ey = S.y2 - S.y1;
    S.l2 = Math.max(1e-6, S.ex * S.ex + S.ey * S.ey);
    var l = Math.sqrt(S.l2);
    S.nx = S.ey / l; S.ny = -S.ex / l;
    if (S.ny > 0) { S.nx = -S.nx; S.ny = -S.ny; } // normale de secours tournée vers le haut
    P.segs.push(S);
    indexerSegment(S);
  }
  function indexerSegment(S) {
    var P = Phys, T = P.T, m = S.r + P.margeSegs + 2;
    var x0 = Math.max(0, Math.floor((Math.min(S.x1, S.x2) - m) / T)), x1 = Math.floor((Math.max(S.x1, S.x2) + m) / T);
    var y0 = Math.max(0, Math.floor((Math.min(S.y1, S.y2) - m) / T)), y1 = Math.floor((Math.max(S.y1, S.y2) + m) / T);
    for (var cy = y0; cy <= y1; cy++) {
      for (var cx = x0; cx <= x1; cx++) {
        var cle = cx + cy * 65536, l = P.grilleSegs.get(cle);
        if (!l) P.grilleSegs.set(cle, (l = []));
        l.push(S);
      }
    }
  }
  function physViderSegments() { Phys.segs = []; Phys.grilleSegs.clear(); }
  function physReindexerSegments() { Phys.grilleSegs.clear(); Phys.segs.forEach(indexerSegment); }

  /* ==========================================================================
     ==== 4. LETTRES : EXTRACTION DU TEXTE DE LA PAGE
     Chaque caractère visible (hors espaces) du texte des éléments .tomber
     devient une lettre : on mesure sa position avec un Range, on mémorise sa
     police, puis on rend le texte d'origine transparent (la mise en page ne
     bouge pas). Le texte ne revient qu'au rechargement de la page.
     ========================================================================== */
  var L = {
    n: 0, extraites: false,
    car: [], police: [], couleurTexte: [], el: [],
    decal: null, x0: null, y0: null, coul0: null, visible: null, ordre: null
  };

  function selecteurIgnorer() {
    var parts = [CONFIG.lettres.ignorer, '.interactif', '.bouton-peinture', '.poussable', '.pingu-scene'];
    if (CONFIG.boutonCommencer) parts.push(CONFIG.boutonCommencer);
    var sel = parts.filter(Boolean).join(', ');
    try { document.querySelector(sel); return sel; }
    catch (e) { avert('liste « lettres.ignorer » invalide, valeur par défaut utilisée'); return 'script, style, button, input, .interactif, .bouton-peinture, .poussable, .pingu-scene'; }
  }

  // Police et décalage vertical (centre de la boîte de texte → ligne de base) d'un élément.
  function styleLettre(el, ctx) {
    var cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') return null;
    var t = parseFloat(cs.fontSize) || 16;
    var police = cs.fontStyle + ' ' + cs.fontWeight + ' ' + t + 'px ' + cs.fontFamily;
    ctx.font = police;
    var m = ctx.measureText('Hg'), decal;
    if (m.fontBoundingBoxAscent != null && m.fontBoundingBoxDescent != null) decal = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
    else decal = t * 0.32;
    return { police: police, taille: t, couleur: cs.color, transf: cs.textTransform, decal: decal };
  }

  // Couleur d'une lettre : classe tomber--<couleur> la plus proche, jusqu'à l'élément .tomber.
  function couleurDeLettre(el) {
    for (var e = el; e && e !== document.documentElement; e = e.parentElement) {
      var c = couleurClasse(e, 'tomber--');
      if (c >= 0) return c;
      if (e.classList.contains('tomber')) break;
    }
    return -1;
  }
  function couleurAffichage(ci, couleurTexte) {
    return ci >= 0 ? PAL.valeurs[ci] : (CONFIG.couleurNeutre || couleurTexte || '#333');
  }

  function extraireLettres() {
    var ignorer = selecteurIgnorer(), sx = window.scrollX, sy = window.scrollY;
    var range = document.createRange(), styles = new Map(), brut = [], parents = [];
    $$('.tomber').forEach(function (racine) {
      if (racine.closest('.pingu-scene')) return;
      var marcheur = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, null), noeud;
      while ((noeud = marcheur.nextNode())) {
        var parent = noeud.parentElement, data = noeud.data;
        if (!parent || !/\S/.test(data) || parent.closest(ignorer)) continue;
        var st = styles.get(parent);
        if (st === undefined) { st = styleLettre(parent, R.ctx); styles.set(parent, st); }
        if (!st) continue;
        var i = 0, debutMot = true;
        while (i < data.length) {
          var code = data.charCodeAt(i), lg = (code >= 0xD800 && code <= 0xDBFF && i + 1 < data.length) ? 2 : 1;
          var c = data.substr(i, lg);
          if (/\s/.test(c)) { debutMot = true; i += lg; continue; }
          range.setStart(noeud, i); range.setEnd(noeud, i + lg);
          var rs = range.getClientRects(), rr = null;
          for (var k = 0; k < rs.length; k++) if (rs[k].width > 0.5 && rs[k].height > 0.5) { rr = rs[k]; break; }
          if (rr) {
            if (st.transf === 'uppercase' || (st.transf === 'capitalize' && debutMot)) c = c.toUpperCase();
            else if (st.transf === 'lowercase') c = c.toLowerCase();
            brut.push({ car: c, st: st, el: parent, x: rr.left + rr.width / 2 + sx, y: rr.top + rr.height / 2 + sy, w: rr.width });
          }
          debutMot = false; i += lg;
        }
        if (parents.indexOf(parent) < 0) parents.push(parent);
      }
    });

    // Plafond : on garde des lettres réparties régulièrement, les autres s'évaporent.
    var plafond = nombre(N.def.plafondLettres, CONFIG.lettres.plafond), garder = brut, evap = [];
    if (plafond > 0 && brut.length > plafond) {
      var choisi = new Uint8Array(brut.length);
      for (var q = 0; q < plafond; q++) choisi[Math.floor(q * brut.length / plafond)] = 1;
      garder = [];
      brut.forEach(function (b, k) { (choisi[k] ? garder : evap).push(b); });
    }

    var n = garder.length, C = CONFIG.lettres, rMax = 4;
    physAllouer(n);
    L.n = n;
    L.car = new Array(n); L.police = new Array(n); L.couleurTexte = new Array(n); L.el = new Array(n);
    L.decal = new Float32Array(n); L.x0 = new Float32Array(n); L.y0 = new Float32Array(n);
    L.coul0 = new Int8Array(n); L.visible = new Uint8Array(n);
    var cache = new Map();
    garder.forEach(function (b, i) {
      L.car[i] = b.car; L.police[i] = b.st.police; L.couleurTexte[i] = b.st.couleur;
      L.decal[i] = b.st.decal; L.el[i] = b.el;
      L.x0[i] = b.x; L.y0[i] = b.y; L.visible[i] = 1;
      var r = borner(b.w * 0.48, b.st.taille * C.rayonMin, b.st.taille * C.rayonMax);
      Phys.r[i] = r; if (r > rMax) rMax = r;
      Phys.x[i] = Phys.px[i] = b.x; Phys.y[i] = Phys.py[i] = b.y;
      if (!cache.has(b.el)) cache.set(b.el, couleurDeLettre(b.el));
      L.coul0[i] = Phys.coul[i] = cache.get(b.el);
    });
    Phys.rMax = rMax;

    // Ordre d'affichage regroupé par police (moins de changements d'état du canvas).
    var ordre = [];
    for (var o = 0; o < n; o++) ordre.push(o);
    ordre.sort(function (a, b) { return L.police[a] < L.police[b] ? -1 : (L.police[a] > L.police[b] ? 1 : 0); });
    L.ordre = Int32Array.from(ordre);

    // Le texte d'origine devient transparent (il garde sa place dans la page).
    parents.forEach(function (el) { el.classList.add('pingu-texte-cache'); });

    J.evap = evap.map(function (b) {
      return { car: b.car, police: b.st.police, decal: b.st.decal, couleur: couleurAffichage(couleurDeLettre(b.el), b.st.couleur), x: b.x, y: b.y, t: 0 };
    });

    L.extraites = true;
    physDimensionner(J.monde.w, J.monde.h);
    if (rMax + 2 > Phys.margeSegs) { Phys.margeSegs = Math.ceil(rMax + 2); physReindexerSegments(); }
  }

  // Remet les lettres à leur place d'origine, figées (avant la chute).
  function replacerLettres() {
    if (!L.extraites) return;
    var P = Phys;
    for (var i = 0; i < L.n; i++) {
      P.x[i] = P.px[i] = L.x0[i]; P.y[i] = P.py[i] = L.y0[i];
      P.ang[i] = 0; P.coul[i] = L.coul0[i]; P.actif[i] = 0; P.dort[i] = 0; P.calme[i] = 0;
    }
  }

  /* ==========================================================================
     ==== 5. NIVEAU : PRÉPARATION DES OBJETS
     Objets du jeu (créés depuis les données) : boîtes, solides de jeu
     (trappes, barrières, blocs). Éléments du site (détectés par classe) :
     .solide, .poussable, .zone-peinture, .bouton-peinture, .interactif.
     Toute modification de la page est notée dans N.modifs pour être annulée.
     ========================================================================== */
  function listeNiveaux() {
    if (!Array.isArray(window.PinguNiveaux)) window.PinguNiveaux = [];
    return window.PinguNiveaux;
  }
  function trouverNiveau(id) {
    var l = listeNiveaux();
    if (id != null) {
      for (var k = 0; k < l.length; k++) if (l[k].id === id) return l[k];
      avert('niveau « ' + id + ' » introuvable, premier niveau utilisé');
    }
    return l[0] || null;
  }

  // Ajoute une classe à un élément du site, en notant comment l'enlever.
  function marquer(el, classe) {
    if (el.classList.contains(classe)) return;
    el.classList.add(classe);
    N.modifs.push(function () { el.classList.remove(classe); });
  }
  function definirAttribut(el, nom, valeur) {
    var ancien = el.getAttribute(nom);
    el.setAttribute(nom, valeur);
    N.modifs.push(function () { if (ancien == null) el.removeAttribute(nom); else el.setAttribute(nom, ancien); });
  }

  // Rectangle de référence d'une ancre : sélecteur CSS, « @id » d'un objet du jeu, ou la page.
  function rectAncre(ancre) {
    if (!ancre) return { x: 0, y: 0, w: J.monde.w, h: J.monde.h };
    if (ancre.charAt(0) === '@') {
      var o = N.objets[ancre.slice(1)];
      if (o) return { x: o.x, y: o.y, w: o.w, h: o.h };
      avert('ancre inconnue : ' + ancre);
    } else {
      var el = $1(ancre);
      if (el) return rectDoc(el);
      avert('ancre introuvable : ' + ancre);
    }
    return { x: 0, y: 0, w: J.monde.w, h: J.monde.h };
  }
  /* Position d'un objet dans les données :
       { ancre: '#article', fx: 0.5, fy: 1, dx: 0, dy: 30, origine: [0.5, 0], largeur: 160, hauteur: '50%' }
     fx, fy : point de l'ancre (0 = gauche/haut, 1 = droite/bas) ; dx, dy : décalage en px ;
     origine : point de l'objet placé à cet endroit ([0,0] = coin haut-gauche, [0.5,1] = milieu du bas) ;
     largeur, hauteur : en px ou en % de l'ancre. */
  function resoudreRect(d, wDef, hDef) {
    var a = rectAncre(d.ancre);
    var w = taille(d.largeur, a.w, wDef), h = taille(d.hauteur, a.h, hDef), o = d.origine || [0, 0];
    return {
      x: a.x + nombre(d.fx, 0) * a.w + nombre(d.dx, 0) - nombre(o[0], 0) * w,
      y: a.y + nombre(d.fy, 0) * a.h + nombre(d.dy, 0) - nombre(o[1], 0) * h,
      w: w, h: h
    };
  }
  // Hauteur de remplissage : px depuis le fond intérieur de la boîte, ou "40%".
  function hauteurNiveau(v, ih, defaut) {
    if (v == null) return defaut;
    if (typeof v === 'string' && v.trim().slice(-1) === '%') return parseFloat(v) / 100 * ih;
    return nombre(v, defaut);
  }

  function preparerNiveau(def) {
    construirePalette(def.couleurs);
    injecterStylesCouleurs();
    N = {
      def: def, id: def.id || 'niveau', nom: def.nom || def.id || 'Niveau',
      boites: [], solides: [], poussables: [], zones: [], boutonsPeinture: [], interactifs: [],
      objets: {}, traits: [], modifs: [], encre: {}, couleursCrayons: [], ventZone: null
    };
    J.monde = { w: docLargeur(), h: docHauteur() };

    // a) Classes / attributs posés par le niveau sur des éléments du site.
    (def.elements || []).forEach(function (m) {
      $$(m.selecteur).forEach(function (el) {
        String(m.classes || '').split(/\s+/).filter(Boolean).forEach(function (c) { marquer(el, c); });
        if (m.attributs) Object.keys(m.attributs).forEach(function (a) { definirAttribut(el, a, m.attributs[a]); });
      });
    });
    // b) Couleurs aléatoires (option).
    appliquerCouleursAleatoires(def.couleursAleatoires);

    // c) Crayons et encre, par couleur.
    Object.keys(def.crayons || {}).forEach(function (nom) {
      var ci = PAL.index[nom];
      if (ci == null) { avert('crayon de couleur inconnue : ' + nom); return; }
      var c = def.crayons[nom] || {};
      N.encre[ci] = { traitsMax: nombre(c.traits, 3), longueurMax: nombre(c.longueur, 500), traits: 0, longueur: 0 };
      N.couleursCrayons.push(ci);
    });

    // d) Objets du jeu : boîtes puis solides (un solide peut s'ancrer sur une boîte : « @id »).
    (def.boites || []).forEach(function (d, k) {
      var ci = PAL.index[d.couleur];
      if (ci == null) { avert('boîte de couleur inconnue : ' + d.couleur); return; }
      var b = {
        type: 'boite', id: d.id || ('boite-' + (k + 1)), def: d, couleur: ci,
        e: nombre(d.epaisseur, CONFIG.boites.epaisseurParoi),
        intrusMax: nombre(d.intrusMax, CONFIG.boites.intrusMax),
        niveau: 0, nb: 0, intrus: 0, ok: false, cols: null, murs: [{}, {}, {}]
      };
      N.boites.push(b); N.objets[b.id] = b;
      placerBoite(b);
    });
    (def.solides || []).forEach(function (d, k) {
      var s = { type: 'jeu', id: d.id || ('solide-' + (k + 1)), def: d, apparence: d.apparence || 'bloc', actifInitial: d.actif !== false };
      s.actif = s.actifInitial;
      N.solides.push(s); N.objets[s.id] = s;
      placerSolideJeu(s);
    });

    // e) Éléments du site.
    detecterElementsSite();
  }

  function placerBoite(b) {
    var r = resoudreRect(b.def, 160, 200), e = b.e;
    b.x = r.x; b.y = r.y; b.w = r.w; b.h = r.h;
    b.murs[0] = { x: r.x, y: r.y, w: e, h: r.h };                 // paroi gauche
    b.murs[1] = { x: r.x + r.w - e, y: r.y, w: e, h: r.h };       // paroi droite
    b.murs[2] = { x: r.x, y: r.y + r.h - e, w: r.w, h: e };       // fond
    b.ix = r.x + e; b.iw = r.w - 2 * e; b.iy = r.y; b.ih = r.h - e; b.fond = r.y + r.h - e;
    b.min = hauteurNiveau(b.def.min, b.ih, b.ih * 0.3);
    b.max = hauteurNiveau(b.def.max, b.ih, b.ih * 0.8);
  }
  function placerSolideJeu(s) {
    var r = resoudreRect(s.def, 120, 14);
    s.x = r.x; s.y = r.y; s.w = r.w; s.h = r.h;
  }
  // Recalcule la place des objets du jeu (images chargées, fenêtre redimensionnée…).
  function replacerObjetsJeu() {
    J.monde = { w: docLargeur(), h: docHauteur() };
    N.boites.forEach(placerBoite);
    N.solides.forEach(function (s) { if (s.type === 'jeu') placerSolideJeu(s); });
  }

  function detecterElementsSite() {
    var def = N.def;
    // Solides du site
    $$('.solide').forEach(function (el) {
      if (el.closest('.pingu-scene')) return;
      var s = { type: 'site', el: el, id: el.id || null, actifInitial: true, actif: true };
      fusion(s, rectDoc(el));
      N.solides.push(s);
      if (el.id && !N.objets[el.id]) N.objets[el.id] = s;
      marquer(el, 'pingu-solide');
    });
    // Poussables
    $$('.poussable').forEach(function (el) {
      var p = { el: el, translateOrigine: el.style.translate || '', ox: 0, oy: 0, tPousse: 0 };
      fusion(p, rectDoc(el));
      if (getComputedStyle(el).display === 'inline') marquer(el, 'pingu-transformable');
      marquer(el, 'pingu-poussable');
      N.poussables.push(p);
    });
    // Zones de repeinture
    $$('.zone-peinture').forEach(function (el) {
      var c = couleurClasse(el, 'zone-peinture--');
      if (c < 0) { avert('zone-peinture sans couleur connue (ajoutez zone-peinture--<couleur>)'); return; }
      var z = { el: el, couleur: c };
      fusion(z, rectDoc(el));
      N.zones.push(z);
      marquer(el, 'pingu-zone');
    });
    // Boutons de peinture : réglages dans le niveau > attributs data-* > défauts.
    $$('.bouton-peinture').forEach(function (el) {
      var c = couleurClasse(el, 'bouton-peinture--');
      if (c < 0) { avert('bouton-peinture sans couleur connue (ajoutez bouton-peinture--<couleur>)'); return; }
      var reg = {};
      (def.boutonsPeinture || []).forEach(function (bp) { if (bp.selecteur && correspond(el, bp.selecteur)) fusion(reg, bp); });
      var portee = reg.portee != null ? reg.portee : (el.getAttribute('data-portee') || 'toutes');
      var u = reg.utilisations != null ? reg.utilisations : el.getAttribute('data-utilisations');
      u = (u == null || u === '' || u === 'infini' || u === Infinity) ? Infinity : nombre(u, Infinity);
      var bp = {
        genre: 'peinture', el: el, couleur: c, portee: portee, utilisations: u, restantes: u,
        memeDansBoites: !!reg.memeDansBoites, libelle: reg.libelle || el.getAttribute('data-libelle') || null
      };
      fusion(bp, rectDoc(el));
      N.boutonsPeinture.push(bp);
      marquer(el, 'pingu-bouton-peinture');
      var avant = el.style.getPropertyValue('--pingu-couleur');
      el.style.setProperty('--pingu-couleur', PAL.valeurs[c]);
      N.modifs.push(function () { if (avant) el.style.setProperty('--pingu-couleur', avant); else el.style.removeProperty('--pingu-couleur'); });
    });
    // Éléments interactifs : le type dépend de la balise, l'effet est décrit dans le niveau.
    $$('.interactif').forEach(function (el) {
      var nom = el.getAttribute('data-effet');
      var d = (def.effets || {})[nom] || null;
      if (!nom) avert('élément .interactif sans attribut data-effet');
      else if (!d) avert('effet « ' + nom + ' » non décrit dans le niveau (clé « effets »)');
      var type = el.tagName === 'DETAILS' ? 'details' : ((el.tagName === 'INPUT' && el.type === 'range') ? 'reglage' : 'bouton');
      var it = { genre: 'interactif', el: el, nom: nom, def: d, type: type, etat: false };
      if (type === 'details') {
        it.ouvertInitial = el.open;
        var h = function () { if (!N || it.etat === el.open) return; it.etat = el.open; appliquerEffet(it); };
        el.addEventListener('toggle', h);
        N.modifs.push(function () { el.removeEventListener('toggle', h); el.open = it.ouvertInitial; });
      }
      if (type === 'reglage') {
        it.valeurInitiale = el.value; it.valeurJeu = el.value;
        N.modifs.push(function () { el.value = it.valeurInitiale; });
      }
      fusion(it, rectDoc(el));
      N.interactifs.push(it);
      marquer(el, 'pingu-interactif');
    });
    // Bouton « commencer »
    J.boutonCommencer = $1(CONFIG.boutonCommencer);
    if (J.boutonCommencer) { marquer(J.boutonCommencer, 'pingu-commencer'); J.rectCommencer = rectDoc(J.boutonCommencer); }
    else avert('bouton « commencer » introuvable (' + CONFIG.boutonCommencer + ')');
  }

  /* Couleurs aléatoires (option du niveau) :
       couleursAleatoires: { couleurs: ['rouge', 'bleu'], cible: 'racines' | 'enfants' | 'mots', remplacer: false }
     'racines' : chaque élément .tomber ; 'enfants' : chaque enfant direct ; 'mots' : chaque mot.
     Les éléments qui ont déjà une classe tomber--… la gardent, sauf si remplacer: true. */
  function appliquerCouleursAleatoires(opt) {
    if (!opt) return;
    if (opt === true) opt = {};
    var noms = (opt.couleurs || Object.keys(N.def.crayons || {})).filter(function (n) { return n in PAL.index; });
    if (!noms.length) noms = PAL.noms.slice();
    var cible = opt.cible || 'racines';
    var tirer = function () { return noms[Math.floor(Math.random() * noms.length)]; };
    var colorer = function (el) { if (opt.remplacer || couleurClasse(el, 'tomber--') < 0) marquer(el, 'tomber--' + tirer()); };
    var ignorer = selecteurIgnorer();
    $$('.tomber').forEach(function (racine) {
      if (cible === 'enfants') {
        var enfants = Array.prototype.slice.call(racine.children);
        if (enfants.length) enfants.forEach(colorer); else colorer(racine);
      } else if (cible === 'mots') {
        var noeuds = [], w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, null), t;
        while ((t = w.nextNode())) if (/\S/.test(t.data) && t.parentElement && !t.parentElement.closest(ignorer)) noeuds.push(t);
        noeuds.forEach(function (t) {
          var frag = document.createDocumentFragment(), spans = [], parent = t.parentNode;
          t.data.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var s = document.createElement('span');
            s.className = 'pingu-mot tomber--' + tirer();
            s.textContent = p;
            frag.appendChild(s); spans.push(s);
          });
          parent.replaceChild(frag, t);
          N.modifs.push(function () {
            spans.forEach(function (s) { if (s.parentNode) s.parentNode.replaceChild(document.createTextNode(s.textContent), s); });
            parent.normalize();
          });
        });
      } else colorer(racine);
    });
  }

  // Mesure, à chaque image, les éléments du site (la page peut bouger : images, <details>…).
  function mesurerSite() {
    var changeSolide = false;
    N.solides.forEach(function (s) { if (s.type === 'site' && majRect(s, rectDoc(s.el))) changeSolide = true; });
    N.poussables.forEach(function (p) { majRect(p, rectDoc(p.el)); });
    N.zones.forEach(function (z) { majRect(z, rectDoc(z.el)); });
    N.boutonsPeinture.forEach(function (b) { majRect(b, rectDoc(b.el)); });
    N.interactifs.forEach(function (it) { majRect(it, rectDoc(it.el)); });
    if (J.boutonCommencer) J.rectCommencer = rectDoc(J.boutonCommencer);
    if (changeSolide && J.phase !== 'preparation') physReveillerTout();
    // Rectangles qui arrêtent les lettres
    var m = [];
    N.boites.forEach(function (b) { m.push(b.murs[0], b.murs[1], b.murs[2]); });
    N.solides.forEach(function (s) { if (s.actif && s.w > 0 && s.h > 0) m.push(s); });
    N.poussables.forEach(function (p) { if (p.w > 0 && p.h > 0) m.push(p); });
    Phys.murs = m;
    Phys.zones = N.zones.map(function (z) { return { x: z.x, y: z.y, w: z.w, h: z.h, c: z.couleur }; });
    if (N.ventZone) Phys.ventZone = rectPortee(N.ventZone);
  }
  function majRect(o, r) {
    var change = Math.abs((o.x || 0) - r.x) > 0.5 || Math.abs((o.y || 0) - r.y) > 0.5 || Math.abs((o.w || 0) - r.w) > 0.5 || Math.abs((o.h || 0) - r.h) > 0.5;
    o.x = r.x; o.y = r.y; o.w = r.w; o.h = r.h;
    return change;
  }

  /* ==========================================================================
     ==== 6. EFFETS : ÉLÉMENTS INTERACTIFS ET BOUTONS DE PEINTURE
     Les effets sont décrits dans les données du niveau (clé « effets »), et
     reliés aux éléments par l'attribut data-effet. Actions disponibles :
       basculer : quand l'élément est activé (bouton enfoncé, details ouvert),
                  les solides cibles passent à l'inverse de leur état initial
                  (une trappe fermée s'ouvre, une barrière disparaît…) ;
       ouvrir / fermer : variantes explicites (activé → cibles retirées / présentes) ;
       vent :     force horizontale sur les lettres (px/s²), de min à max ;
       gravite :  multiplicateur de gravité, de min à max.
     Un <input type="range"> fait varier la valeur entre min et max ;
     un bouton ou un <details> passe de « repos » (0) à « valeur » (max).
     ========================================================================== */
  function ciblesSolides(liste) {
    var res = [];
    (Array.isArray(liste) ? liste : [liste]).forEach(function (c) {
      if (!c) return;
      var id = c.charAt(0) === '@' ? c.slice(1) : c;
      var o = N.objets[id];
      if (o && o.actifInitial != null) { res.push(o); return; }
      var els = $$(c), trouve = false;
      N.solides.forEach(function (s) { if (s.el && els.indexOf(s.el) >= 0) { res.push(s); trouve = true; } });
      if (!trouve) avert('cible introuvable : ' + c + ' (id d\'un solide du niveau, ou sélecteur d\'un élément .solide)');
    });
    return res;
  }

  function valeurEffet(it, d, mn, mx, repos) {
    if (it.type === 'reglage') {
      var el = it.el, a = nombre(el.min, 0), b = nombre(el.max, 100);
      var t = b > a ? (nombre(el.value, a) - a) / (b - a) : 0;
      return mn + borner(t, 0, 1) * (mx - mn);
    }
    return it.etat ? nombre(d.valeur, mx) : nombre(d.repos, repos);
  }

  function appliquerEffet(it) {
    var d = it.def;
    if (!d || !N) return;
    var action = d.action || 'basculer';
    if (action === 'basculer' || action === 'ouvrir' || action === 'fermer') {
      var actif = it.type === 'reglage' ? (nombre(it.el.value, 0) > nombre(it.el.min, 0)) : !!it.etat;
      ciblesSolides(d.cibles).forEach(function (s) {
        var v = action === 'basculer' ? (actif ? !s.actifInitial : s.actifInitial)
          : action === 'ouvrir' ? (actif ? false : s.actifInitial)
            : (actif ? true : s.actifInitial);
        if (s.actif !== v) { s.actif = v; if (s.el) s.el.classList.toggle('pingu-inactif', !v); }
      });
      physReveillerTout();
    } else if (action === 'vent') {
      Phys.vent = valeurEffet(it, d, nombre(d.min, -900), nombre(d.max, 900), 0);
      N.ventZone = d.zone || null;
      Phys.ventZone = N.ventZone ? rectPortee(N.ventZone) : null;
      physReveillerTout();
    } else if (action === 'gravite') {
      Phys.echelleGravite = valeurEffet(it, d, nombre(d.min, 0.2), nombre(d.max, 2), 1);
      physReveillerTout();
    } else avert('action inconnue : ' + action);
    J.hudSale = true;
  }

  // Portée d'un bouton de peinture ou zone de vent : null (toutes), sélecteur, « @id » ou rectangle.
  function rectPortee(p) {
    if (!p || p === 'toutes') return null;
    if (typeof p === 'string') {
      if (p.charAt(0) === '@') { var o = N.objets[p.slice(1)]; return o ? { x: o.x, y: o.y, w: o.w, h: o.h } : null; }
      var el = $1(p);
      return el ? rectDoc(el) : null;
    }
    return resoudreRect(p, 200, 200);
  }

  function dansUneBoite(i) {
    var x = Phys.x[i], y = Phys.y[i];
    for (var k = 0; k < N.boites.length; k++) {
      var b = N.boites[k];
      if (x >= b.ix && x <= b.ix + b.iw && y >= b.iy && y <= b.fond) return true;
    }
    return false;
  }

  function activerBoutonPeinture(bp) {
    if (J.phase !== 'chute') { message('Les lettres ne sont pas encore en jeu.'); return; }
    if (bp.restantes <= 0) { message('Ce bouton est épuisé.', 'alerte'); return; }
    bp.restantes--;
    var zone = rectPortee(bp.portee), n = 0, P = Phys;
    for (var i = 0; i < P.n; i++) {
      if (!P.actif[i]) continue;
      if (zone && !dansRect(zone, P.x[i], P.y[i])) continue;
      if (!bp.memeDansBoites && dansUneBoite(i)) continue; // les lettres déjà rangées ne sont plus « en jeu »
      if (P.coul[i] !== bp.couleur) { P.coul[i] = bp.couleur; P.dort[i] = 0; P.calme[i] = 0; P.ax[i] = P.x[i]; P.ay[i] = P.y[i]; n++; }
    }
    var col = PAL.valeurs[bp.couleur];
    J.effets.push({ type: 'onde', x: bp.x + bp.w / 2, y: bp.y + bp.h / 2, c: col, t: 0, duree: 0.8, rayon: 160 });
    if (zone) J.effets.push({ type: 'zone', r: zone, c: col, t: 0, duree: 0.8 });
    if (bp.restantes <= 0) bp.el.classList.add('pingu-epuise');
    message(n + ' lettre' + (n > 1 ? 's' : '') + ' repeinte' + (n > 1 ? 's' : '') + ' en ' + PAL.noms[bp.couleur] + '.');
    J.hudSale = true;
  }

  /* ==========================================================================
     ==== 7. PINGOUIN
     Vu de dessus pendant le jeu. Il marche sur la page (coordonnées document),
     pousse les .poussable, dessine avec son crayon et active les éléments.
     ========================================================================== */
  var PG = {
    x: 0, y: 0, angle: 0, angleCible: 0, enMarche: false,
    crayon: false, trait: null, couleur: -1,
    ecran: false, ex: 0, ey: 0,   // coordonnées écran (animation de victoire)
    vue: 'dessus', sens: 1, echelle: 1, opacite: 1,
    el: null, corps: null
  };

  function rectPingouin() {
    var c = CONFIG.pingouin.collision;
    return { x: PG.x - c / 2, y: PG.y - c / 2, w: c, h: c };
  }

  function placerPingouinDepart() {
    var d = N.def.depart, x, y;
    if (d) { var r = resoudreRect(d, 0, 0); x = r.x; y = r.y; }
    else if (J.rectCommencer) { x = J.rectCommencer.x - 50; y = J.rectCommencer.y + J.rectCommencer.h / 2; }
    else { x = window.scrollX + 120; y = window.scrollY + window.innerHeight / 2; }
    var c = CONFIG.pingouin.collision / 2;
    PG.x = borner(x, c, J.monde.w - c); PG.y = borner(y, c, J.monde.h - c);
  }

  function majPingouin(dt) {
    if (J.phase === 'victoire' || J.panneau === 'victoire') { PG.enMarche = false; return; }
    if (J.reglage) { majReglage(dt); PG.enMarche = false; J.cible = J.reglage; return; }
    var T = J.touches;
    var ix = (T.droite ? 1 : 0) - (T.gauche ? 1 : 0), iy = (T.bas ? 1 : 0) - (T.haut ? 1 : 0);
    if (ix || iy) {
      var k = CONFIG.pingouin.vitesse * dt / Math.sqrt(ix * ix + iy * iy);
      deplacerAxe(ix * k, 0);
      deplacerAxe(0, iy * k);
      PG.angleCible = Math.atan2(ix, -iy); // 0 = bec vers le haut
      PG.enMarche = true;
    } else PG.enMarche = false;
    var da = PG.angleCible - PG.angle;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    PG.angle += da * Math.min(1, dt * 14);

    majCrayon();
    if (J.phase === 'preparation' && J.rectCommencer && chevauche(rectPingouin(), J.rectCommencer)) demarrerPartie();
    J.cible = chercherCible();
    if (CONFIG.pingouin.suivreDefilement && PG.enMarche) suivreCamera();
  }

  /* Déplacement sur un axe, avec poussée des .poussable. On ne fait que pousser
     (jamais tirer) et pas de poussée en chaîne : si l'élément poussé heurterait
     un autre poussable, un solide, une paroi de boîte ou le bord de la page,
     le déplacement est refusé. */
  function deplacerAxe(dx, dy) {
    var c = CONFIG.pingouin.collision, demi = c / 2;
    var PG_x_apres_mouvement = borner(PG.x + dx, demi, J.monde.w - demi);
    var PG_y_apres_mouvement = borner(PG.y + dy, demi, J.monde.h - demi);
    dx = PG_x_apres_mouvement - PG.x;
    dy = PG_y_apres_mouvement - PG.y;
    if (!dx && !dy) return;
    var avant = rectPingouin()
    var apres = {
      x: PG_x_apres_mouvement - demi,
      y: PG_y_apres_mouvement - demi,
      w: c, h: c
    };
    for (var k = 0; k < N.poussables.length; k++) {
      var objet = N.poussables[k];
      // On ne pousse que ce qu'on vient de toucher (un élément déjà sous Pingu, on en sort librement).
      if (!chevauche(apres, objet) || chevaucheDe(avant, objet, 1)) continue;
      var dx_objet = 0, dy_objet = 0;

      if (dx > 0 && avant.x + demi < objet.x)
        dx_objet = apres.x + apres.w - objet.x;
      else if (dx < 0 && avant.x + demi > objet.x + objet.w)
        dx_objet = apres.x - (objet.x + objet.w);

      if (dy > 0 && avant.y + demi < objet.y)
        dy_objet = apres.y + apres.h - objet.y;
      else if (dy < 0 && avant.y + demi > objet.y + objet.h)
        dy_objet = apres.y - (objet.y + objet.h);

      var cand = { x: objet.x + dx_objet, y: objet.y + dy_objet, w: objet.w, h: objet.h };
      if (poussableBloque(cand, objet)) {
        // Refus : Pingu s'arrête au contact de l'élément.
        if (dx > 0)
          PG_x_apres_mouvement = objet.x - demi;
        else if (dx < 0)
          PG_x_apres_mouvement = objet.x + objet.w + demi;

        if (dy > 0)
          PG_y_apres_mouvement = objet.y - demi;
        else if (dy < 0)
          PG_y_apres_mouvement = objet.y + objet.h + demi;

        signalerBlocage(objet);
        break;
      }
      deplacerPoussable(objet, dx_objet, dy_objet);
    }
    PG.x = PG_x_apres_mouvement; PG.y = PG_y_apres_mouvement;
  }

  function poussableBloque(r, soi) {
    if (r.x < 0 || r.y < 0 || r.x + r.w > J.monde.w || r.y + r.h > J.monde.h) return true;
    var obstacles = [];
    N.boites.forEach(function (b) { obstacles.push(b.murs[0], b.murs[1], b.murs[2]); });
    N.solides.forEach(function (s) { if (s.actif) obstacles.push(s); });
    N.poussables.forEach(function (q) { if (q !== soi) obstacles.push(q); });
    for (var k = 0; k < obstacles.length; k++) {
      var o = obstacles[k];
      // Un chevauchement déjà présent au départ (mise en page du site) ne bloque pas.
      if (chevaucheDe(r, o, 0.5) && !chevaucheDe(soi, o, 0.5)) return true;
    }
    return false;
  }

  /**
   * Déplace un objet poussable et réveille la physique des zones concernées.
   * @param {object} p Objet poussable à déplacer.
   * @param {number} dx Déplacement horizontal en pixels.
   * @param {number} dy Déplacement vertical en pixels.
   */
  function deplacerPoussable(p, dx, dy) {
    p.ox += dx; p.oy += dy; p.x += dx; p.y += dy;
    p.el.style.translate = p.ox.toFixed(2) + 'px ' + p.oy.toFixed(2) + 'px';
    p.tPousse = performance.now();
    if (L.extraites) physReveillerRect(p.x - 40, p.y - 40, p.w + 80, p.h + 80);
  }

  function signalerBlocage(p) {
    var t = performance.now();
    if (t - J.tBloque < 900) return;
    J.tBloque = t;
    p.el.classList.remove('pingu-bloque');
    void p.el.offsetWidth; // relance l'animation CSS
    p.el.classList.add('pingu-bloque');
    message('Bloqué : on ne peut pas pousser deux éléments à la fois, ni contre un mur.', 'alerte');
  }

  /* ---- Crayon ---- */
  function poserCrayon() {
    if (PG.crayon || J.phase === 'victoire' || J.reglage) return;
    var ci = PG.couleur, e = N.encre[ci];
    if (!e) { message('Aucun crayon dans ce niveau.', 'alerte'); return; }
    if (e.traits >= e.traitsMax) { message('Plus de trait ' + PAL.noms[ci] + ' disponible.', 'alerte'); return; }
    if (e.longueur >= e.longueurMax - 0.5) { message('Plus d\'encre ' + PAL.noms[ci] + '.', 'alerte'); return; }
    PG.crayon = true;
    PG.trait = { c: ci, pts: [{ x: PG.x, y: PG.y }], longueur: 0, compte: false };
    N.traits.push(PG.trait);
    animerTape();
    J.hudSale = true;
  }
  function leverCrayon() {
    if (!PG.crayon) return;
    PG.crayon = false;
    if (PG.trait && !PG.trait.compte) N.traits.splice(N.traits.indexOf(PG.trait), 1); // trait vide
    PG.trait = null;
    animerTape();
    J.hudSale = true;
  }
  function animerTape() {
    if (!PG.el) return;
    PG.el.classList.remove('pingu-pingouin--tape');
    void PG.el.offsetWidth;
    PG.el.classList.add('pingu-pingouin--tape');
  }
  // Le crayon dépose un point tous les « pas » px ; chaque segment devient un obstacle de sa couleur.
  function majCrayon() {
    if (!PG.crayon || !PG.trait) return;
    var t = PG.trait, e = N.encre[t.c], der = t.pts[t.pts.length - 1];
    var dx = PG.x - der.x, dy = PG.y - der.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < CONFIG.traits.pas) return;
    var reste = e.longueurMax - e.longueur, fin = false;
    if (d >= reste) { var k = reste / d; dx *= k; dy *= k; d = reste; fin = true; }
    if (!t.compte) { e.traits++; t.compte = true; }
    var p = { x: der.x + dx, y: der.y + dy };
    t.pts.push(p); t.longueur += d; e.longueur += d;
    physAjouterSegment({ x1: der.x, y1: der.y, x2: p.x, y2: p.y, r: CONFIG.traits.epaisseur / 2, c: t.c });
    if (L.extraites) physReveillerRect(Math.min(der.x, p.x) - 30, Math.min(der.y, p.y) - 30, Math.abs(dx) + 60, Math.abs(dy) + 60);
    J.hudSale = true;
    if (fin) { leverCrayon(); message('Encre ' + PAL.noms[t.c] + ' épuisée.', 'alerte'); }
  }

  function choisirCouleur(rang) {
    var ci = N.couleursCrayons[rang];
    if (ci == null || ci === PG.couleur) return;
    if (PG.crayon) leverCrayon();
    PG.couleur = ci;
    message('Crayon ' + PAL.noms[ci]);
    J.hudSale = true;
  }
  function couleurSuivante() {
    var l = N.couleursCrayons;
    if (!l.length) return;
    choisirCouleur((l.indexOf(PG.couleur) + 1) % l.length);
  }

  /* ---- Interaction (touche K) ---- */
  function chercherCible() {
    var best = null, bd = CONFIG.pingouin.porteeInteraction;
    N.interactifs.concat(N.boutonsPeinture).forEach(function (o) {
      if (!o.w && !o.h) return;
      var d = distanceRect(o, PG.x, PG.y);
      if (d <= bd) { bd = d; best = o; }
    });
    return best;
  }

  function interagir() {
    if (J.reglage) { finirReglage(); return; }
    var c = J.cible;
    if (!c) { message('Rien à activer ici : approche-toi d\'un bouton, d\'un curseur ou d\'un menu dépliant.'); return; }
    if (c.genre === 'peinture') { activerBoutonPeinture(c); return; }
    if (c.type === 'bouton') {
      c.etat = !c.etat;
      c.el.classList.toggle('pingu-enfonce', c.etat);
      appliquerEffet(c);
      J.effets.push({ type: 'onde', x: c.x + c.w / 2, y: c.y + c.h / 2, c: '#f2b600', t: 0, duree: 0.5, rayon: 60 });
    } else if (c.type === 'details') {
      c.el.open = !c.el.open;
      c.etat = c.el.open;
      appliquerEffet(c);
    } else if (c.type === 'reglage') {
      J.reglage = c;
      c.el.classList.add('pingu-en-reglage');
      J.reglageAttente = 0.3;
      message('← → pour régler, ' + toucheAffichee('interaction') + ' pour terminer.');
    }
    J.hudSale = true;
  }

  // Touche maintenue : un cran tout de suite (au keydown), puis répétition après 0,3 s.
  function majReglage(dt) {
    var T = J.touches, dir = (T.reglagePlus ? 1 : 0) - (T.reglageMoins ? 1 : 0);
    if (!dir) return;
    J.reglageAttente -= dt;
    if (J.reglageAttente > 0) return;
    J.reglageAttente = 0.07;
    pasReglage(dir);
  }
  function pasReglage(dir) {
    var it = J.reglage;
    if (!it) return;
    var el = it.el, mn = nombre(el.min, 0), mx = nombre(el.max, 100), pas = parseFloat(el.step);
    if (!(pas > 0)) pas = (mx - mn) / 100;
    var pasJeu = Math.max(pas, Math.round((mx - mn) / 20 / pas) * pas);
    el.value = borner(nombre(el.value, mn) + dir * pasJeu, mn, mx);
    it.valeurJeu = el.value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    appliquerEffet(it);
  }
  function finirReglage() {
    if (!J.reglage) return;
    J.reglage.el.classList.remove('pingu-en-reglage');
    J.reglage = null;
    J.hudSale = true;
  }

  // La page défile pour garder Pingu à l'écran.
  function suivreCamera() {
    var vh = window.innerHeight, vw = document.documentElement.clientWidth;
    var sx = window.scrollX, sy = window.scrollY;
    var mY = Math.min(170, vh * 0.25), mX = Math.min(120, vw * 0.15);
    var cy = sy, cx = sx;
    if (PG.y - sy < mY) cy = PG.y - mY; else if (PG.y - sy > vh - mY) cy = PG.y - (vh - mY);
    if (PG.x - sx < mX) cx = PG.x - mX; else if (PG.x - sx > vw - mX) cx = PG.x - (vw - mX);
    if (Math.abs(cy - sy) > 0.5 || Math.abs(cx - sx) > 0.5) {
      try { window.scrollTo({ left: sx + (cx - sx) * 0.3, top: sy + (cy - sy) * 0.3, behavior: 'instant' }); }
      catch (e) { window.scrollTo(sx + (cx - sx) * 0.3, sy + (cy - sy) * 0.3); }
    }
  }

  /* ---- Apparence (SVG) ---- */
  var SVG_PINGOUIN =
    '<div class="pingu-pingouin__dessus">' +
    '<svg class="pingu-svg" viewBox="-50 -50 100 100" aria-hidden="true">' +
    '<ellipse class="pingu-ombre" cx="3" cy="7" rx="31" ry="34"/>' +
    '<g class="pingu-pied pingu-pied--g"><ellipse cx="-11" cy="-27" rx="7" ry="10"/></g>' +
    '<g class="pingu-pied pingu-pied--d"><ellipse cx="11" cy="-27" rx="7" ry="10"/></g>' +
    '<g class="pingu-crayon-svg">' +
    '<g class="pingu-crayon-ombre"><rect x="-4.5" y="2" width="9" height="46" rx="2"/></g>' +
    '<g class="pingu-crayon-corps">' +
    '<rect class="pingu-crayon-bois" x="-4.5" y="7" width="9" height="36" rx="1"/>' +
    '<rect class="pingu-crayon-gomme" x="-4.5" y="42" width="9" height="6" rx="2"/>' +
    '<polygon class="pingu-crayon-taille" points="-4.5,7 4.5,7 0,-3"/>' +
    '<polygon class="pingu-crayon-mine" points="-1.7,1.5 1.7,1.5 0,-3"/>' +
    '</g>' +
    '</g>' +
    '<ellipse class="pingu-aile pingu-aile--g" cx="-26" cy="6" rx="7.5" ry="17"/>' +
    '<ellipse class="pingu-aile pingu-aile--d" cx="26" cy="6" rx="7.5" ry="17"/>' +
    '<ellipse class="pingu-dos" cx="0" cy="8" rx="25" ry="29"/>' +
    '<ellipse class="pingu-queue" cx="0" cy="35" rx="8" ry="5"/>' +
    '<circle class="pingu-tete" cx="0" cy="-8" r="20"/>' +
    '<path class="pingu-masque" d="M-15 -13 Q0 -6 15 -13 Q14 -27 0 -28 Q-14 -27 -15 -13Z"/>' +
    '<circle class="pingu-oeil" cx="-7" cy="-18" r="3.3"/><circle class="pingu-oeil" cx="7" cy="-18" r="3.3"/>' +
    '<circle class="pingu-pupille" cx="-7" cy="-19" r="1.8"/><circle class="pingu-pupille" cx="7" cy="-19" r="1.8"/>' +
    '<path class="pingu-bec" d="M-5 -25 Q0 -41 5 -25Z"/>' +
    '<ellipse class="pingu-reflet" cx="-7" cy="-1" rx="7" ry="4"/>' +
    '</svg>' +
    '</div>' +
    '<div class="pingu-pingouin__profil">' +
    '<svg class="pingu-svg" viewBox="-40 -50 80 100" aria-hidden="true">' +
    '<ellipse class="pingu-pied" cx="-3" cy="44" rx="10" ry="4.5"/>' +
    '<ellipse class="pingu-pied pingu-pied--avant" cx="11" cy="44" rx="10" ry="4.5"/>' +
    '<path class="pingu-dos" d="M-2 -46C22 -46 26 -20 24 2C22 30 14 42 0 42C-18 42-26 28-26 4C-26-24-20-46-2-46Z"/>' +
    '<path class="pingu-ventre" d="M6 -24C18 -22 20 -4 18 14C16 32 8 38 0 38C-8 38-10 26-8 8C-6 -12-4 -24 6 -24Z"/>' +
    '<circle class="pingu-oeil" cx="9" cy="-31" r="4.6"/><circle class="pingu-pupille" cx="11" cy="-31" r="2.3"/>' +
    '<path class="pingu-bec" d="M20 -32L35 -27L20 -22Z"/>' +
    '<g transform="translate(-13 16) rotate(-32)"><rect class="pingu-crayon-bois" x="-3" y="-6" width="6" height="26" rx="1"/>' +
    '<polygon class="pingu-crayon-taille" points="-3,20 3,20 0,27"/></g>' +
    '<ellipse class="pingu-aile" cx="-13" cy="2" rx="7" ry="19" transform="rotate(14 -13 2)"/>' +
    '</svg>' +
    '</div>';

  var SVG_TETE = '<svg class="pingu-hud__icone" viewBox="-24 -28 48 52" aria-hidden="true"><circle r="20" fill="#2b3447"/>' +
    '<path d="M-14 0Q0 10 14 0Q13 -14 0 -16Q-13 -14 -14 0Z" fill="#fff"/><circle cx="-6" cy="-5" r="2.6"/><circle cx="6" cy="-5" r="2.6"/>' +
    '<path d="M-4 1L0 8L4 1Z" fill="#f5a623"/></svg>';

  function afficherPingouin() {
    var el = PG.el;
    if (!el) return;
    var vx = PG.ecran ? PG.ex : PG.x - window.scrollX, vy = PG.ecran ? PG.ey : PG.y - window.scrollY;
    el.style.transform = 'translate3d(' + vx.toFixed(1) + 'px,' + vy.toFixed(1) + 'px,0) scale(' + PG.echelle.toFixed(3) + ')';
    el.style.opacity = PG.opacite;
    PG.corps.style.transform = 'rotate(' + PG.angle.toFixed(3) + 'rad)';
    el.style.setProperty('--pingu-couleur-crayon', PG.couleur >= 0 ? PAL.valeurs[PG.couleur] : '#888');
    el.classList.toggle('pingu-pingouin--marche', PG.enMarche);
    el.classList.toggle('pingu-pingouin--crayon-pose', PG.crayon);
    el.classList.toggle('pingu-pingouin--profil', PG.vue === 'profil');
    el.classList.toggle('pingu-pingouin--gauche', PG.sens < 0);
  }

  /* ==========================================================================
     ==== 8. RENDU SUR LE CANVAS
     Un canvas fixe couvre la fenêtre ; on y dessine en coordonnées document
     (décalées du défilement). Le pingouin et l'interface sont en HTML.
     ========================================================================== */
  function redimensionnerCanvas() {
    R.dpr = Math.min(2, window.devicePixelRatio || 1);
    R.vw = document.documentElement.clientWidth;
    R.vh = window.innerHeight;
    R.canvas.width = Math.round(R.vw * R.dpr);
    R.canvas.height = Math.round(R.vh * R.dpr);
    R.canvas.style.width = R.vw + 'px';
    R.canvas.style.height = R.vh + 'px';
  }

  function arrondi(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  var POLICE_UI = '600 11px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  function etiquette(ctx, x, y, texte, fond, centre) {
    ctx.save();
    ctx.font = POLICE_UI;
    var w = ctx.measureText(texte).width + 14, h = 18;
    if (centre) x -= w / 2;
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = fond; arrondi(ctx, x, y, w, h, 9); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(texte, x + 7, y + h / 2 + 0.5);
    ctx.restore();
  }

  function dessiner(dt) {
    var ctx = R.ctx, d = R.dpr, sx = window.scrollX, sy = window.scrollY;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, R.canvas.width, R.canvas.height);
    if (!N) return;
    ctx.setTransform(d, 0, 0, d, -sx * d, -sy * d);
    var vue = { x: sx - 60, y: sy - 60, w: R.vw + 120, h: R.vh + 120 };
    dessinerZones(ctx, vue);
    dessinerSolides(ctx, vue);
    dessinerBoitesFond(ctx);
    dessinerTraits(ctx);
    dessinerLettres(ctx, vue, sx, sy);
    ctx.setTransform(d, 0, 0, d, -sx * d, -sy * d);
    dessinerBoitesAvant(ctx);
    dessinerEvaporation(ctx, dt);
    dessinerEffets(ctx, dt);
    dessinerPortee(ctx);
  }

  function dessinerZones(ctx, vue) {
    N.zones.forEach(function (z) {
      if (!chevauche(z, vue) || !z.w) return;
      var col = PAL.valeurs[z.couleur];
      ctx.save();
      ctx.globalAlpha = 0.13; ctx.fillStyle = col; ctx.fillRect(z.x, z.y, z.w, z.h);
      ctx.beginPath(); ctx.rect(z.x, z.y, z.w, z.h); ctx.clip();
      ctx.globalAlpha = 0.25; ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath();
      for (var k = -z.h; k < z.w; k += 12) { ctx.moveTo(z.x + k, z.y + z.h); ctx.lineTo(z.x + k + z.h, z.y); }
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.strokeRect(z.x + 1, z.y + 1, z.w - 2, z.h - 2);
      ctx.restore();
      etiquette(ctx, z.x, z.y - 20, 'repeint en ' + PAL.noms[z.couleur], col, false);
    });
  }

  function dessinerSolides(ctx, vue) {
    N.solides.forEach(function (s) {
      if (!s.w || !chevauche(s, vue)) return;
      ctx.save();
      if (s.type === 'site') {
        ctx.strokeStyle = s.actif ? 'rgba(29,36,51,.6)' : 'rgba(29,36,51,.22)';
        ctx.lineWidth = 2;
        if (!s.actif) ctx.setLineDash([4, 4]);
        ctx.strokeRect(s.x - 1, s.y - 1, s.w + 2, s.h + 2);
        if (s.actif) {
          ctx.lineWidth = 1.5; ctx.beginPath();
          for (var k = s.x; k < s.x + s.w - 3; k += 9) { ctx.moveTo(k, s.y - 1); ctx.lineTo(k + 5, s.y - 7); }
          ctx.stroke();
        }
      } else if (!s.actif) {
        // Solide retiré : silhouette en pointillés (+ battants ouverts pour une trappe).
        ctx.strokeStyle = 'rgba(29,36,51,.35)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.5;
        ctx.strokeRect(s.x, s.y, s.w, s.h);
        if (s.apparence === 'trappe') {
          ctx.setLineDash([]); ctx.fillStyle = '#8a5a2e';
          var lb = Math.min(46, s.w / 2);
          ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(1.25); ctx.fillRect(0, -s.h / 2, lb, s.h); ctx.restore();
          ctx.save(); ctx.translate(s.x + s.w, s.y); ctx.rotate(-1.25); ctx.fillRect(-lb, -s.h / 2, lb, s.h); ctx.restore();
        }
      } else if (s.apparence === 'trappe') {
        ctx.fillStyle = '#a0703f'; arrondi(ctx, s.x, s.y, s.w, s.h, 3); ctx.fill();
        ctx.strokeStyle = '#6b4523'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.beginPath();
        for (var p = s.x + 40; p < s.x + s.w; p += 40) { ctx.moveTo(p, s.y + 2); ctx.lineTo(p, s.y + s.h - 2); }
        ctx.stroke();
        ctx.fillStyle = '#3d2a17';
        [s.x + 8, s.x + s.w - 8].forEach(function (cx) { ctx.beginPath(); ctx.arc(cx, s.y + s.h / 2, 2, 0, 7); ctx.fill(); });
      } else if (s.apparence === 'barriere') {
        ctx.beginPath(); ctx.rect(s.x, s.y, s.w, s.h); ctx.clip();
        ctx.fillStyle = '#f2c230'; ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.strokeStyle = '#1d2433'; ctx.lineWidth = 6; ctx.beginPath();
        for (var q = -s.h; q < s.w + s.h; q += 16) { ctx.moveTo(s.x + q, s.y + s.h); ctx.lineTo(s.x + q + s.h, s.y); }
        ctx.stroke();
        ctx.restore(); ctx.save();
        ctx.strokeStyle = '#1d2433'; ctx.lineWidth = 1.5; ctx.strokeRect(s.x, s.y, s.w, s.h);
      } else {
        ctx.fillStyle = '#5d6b82'; arrondi(ctx, s.x, s.y, s.w, s.h, 3); ctx.fill();
        ctx.strokeStyle = '#3c475a'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.restore();
      if (s.def && s.def.etiquette) etiquette(ctx, s.x + s.w / 2, s.y + s.h + 6, s.def.etiquette + (s.actif ? '' : ' ouverte'), '#1d2433', true);
    });
  }

  function dessinerBoitesFond(ctx) {
    N.boites.forEach(function (b) {
      var col = PAL.valeurs[b.couleur], yMin = b.fond - b.min, yMax = b.fond - b.max;
      ctx.save();
      ctx.globalAlpha = 0.07; ctx.fillStyle = col; ctx.fillRect(b.ix, b.iy, b.iw, b.ih);
      ctx.globalAlpha = b.ok ? 0.3 : 0.14; ctx.fillStyle = b.ok ? '#1f9d55' : col;
      ctx.fillRect(b.ix, yMax, b.iw, yMin - yMax);
      ctx.globalAlpha = 0.95; ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(b.ix, yMin); ctx.lineTo(b.ix + b.iw, yMin); ctx.moveTo(b.ix, yMax); ctx.lineTo(b.ix + b.iw, yMax); ctx.stroke();
      ctx.restore();
    });
  }

  function dessinerBoitesAvant(ctx) {
    N.boites.forEach(function (b) {
      var col = PAL.valeurs[b.couleur];
      ctx.save();
      ctx.fillStyle = col;
      b.murs.forEach(function (m) { arrondi(ctx, m.x, m.y, m.w, m.h, 3); ctx.fill(); });
      // Niveau de remplissage actuel
      if (b.niveau > 0.5) {
        var yN = b.fond - Math.min(b.niveau, b.ih);
        ctx.strokeStyle = '#1d2433'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(b.ix + 2, yN); ctx.lineTo(b.ix + b.iw - 2, yN); ctx.stroke();
        ctx.fillStyle = '#1d2433'; ctx.beginPath(); ctx.moveTo(b.ix - b.e - 8, yN - 5); ctx.lineTo(b.ix - b.e - 1, yN); ctx.lineTo(b.ix - b.e - 8, yN + 5); ctx.fill();
      }
      ctx.font = POLICE_UI; ctx.fillStyle = col; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillText('max', b.x + b.w + 5, b.fond - b.max);
      ctx.fillText('min', b.x + b.w + 5, b.fond - b.min);
      ctx.restore();
      etiquette(ctx, b.x + b.w / 2, b.y - 24, 'Boîte ' + PAL.noms[b.couleur] + (b.ok ? '  ✓' : ''), b.ok ? '#1f9d55' : col, true);
      if (b.intrus > b.intrusMax) etiquette(ctx, b.x + b.w / 2, b.y + b.h + 6, b.intrus + ' lettres d\'une autre couleur', '#b3261e', true);
    });
  }

  function dessinerTraits(ctx) {
    var e = CONFIG.traits.epaisseur;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    N.traits.forEach(function (t) {
      if (t.pts.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(t.pts[0].x, t.pts[0].y);
      for (var k = 1; k < t.pts.length; k++) ctx.lineTo(t.pts[k].x, t.pts[k].y);
      ctx.strokeStyle = PAL.valeurs[t.c];
      ctx.globalAlpha = 0.22; ctx.lineWidth = e + 6; ctx.stroke();
      ctx.globalAlpha = 1; ctx.lineWidth = e; ctx.stroke();
    });
    ctx.restore();
  }

  function dessinerLettres(ctx, vue, sx, sy) {
    if (!L.extraites || !L.n) return;
    var P = Phys, d = R.dpr, ordre = L.ordre, police = null, coul = null;
    var x1 = vue.x, y1 = vue.y, x2 = vue.x + vue.w, y2 = vue.y + vue.h;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    for (var k = 0; k < ordre.length; k++) {
      var i = ordre[k];
      if (!L.visible[i]) continue;
      var x = P.x[i], y = P.y[i];
      if (x < x1 || x > x2 || y < y1 || y > y2) continue;
      if (L.police[i] !== police) { police = L.police[i]; ctx.font = police; }
      var c = P.coul[i] >= 0 ? PAL.valeurs[P.coul[i]] : (CONFIG.couleurNeutre || L.couleurTexte[i]);
      if (c !== coul) { coul = c; ctx.fillStyle = c; }
      var a = P.ang[i], tx = (x - sx) * d, ty = (y - sy) * d;
      if (a) { var co = Math.cos(a) * d, si = Math.sin(a) * d; ctx.setTransform(co, si, -si, co, tx, ty); }
      else ctx.setTransform(d, 0, 0, d, tx, ty);
      ctx.fillText(L.car[i], 0, L.decal[i]);
    }
  }

  function dessinerEvaporation(ctx, dt) {
    if (!J.evap.length) return;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    J.evap = J.evap.filter(function (e) {
      e.t += dt;
      var a = 1 - e.t / 0.9;
      if (a <= 0) return false;
      ctx.globalAlpha = a; ctx.font = e.police; ctx.fillStyle = e.couleur;
      ctx.fillText(e.car, e.x, e.y + e.decal - e.t * 30);
      return true;
    });
    ctx.restore();
  }

  function dessinerEffets(ctx, dt) {
    J.effets = J.effets.filter(function (f) {
      f.t += dt;
      var k = f.t / f.duree;
      if (k >= 1) return false;
      ctx.save();
      if (f.type === 'onde') {
        ctx.globalAlpha = 1 - k; ctx.strokeStyle = f.c; ctx.lineWidth = 4 * (1 - k) + 1;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.rayon * (1 - Math.pow(1 - k, 3)), 0, 7); ctx.stroke();
      } else if (f.type === 'zone') {
        ctx.globalAlpha = 0.35 * (1 - k); ctx.fillStyle = f.c; ctx.fillRect(f.r.x, f.r.y, f.r.w, f.r.h);
      }
      ctx.restore();
      return true;
    });
  }

  // Aperçu de la portée quand Pingu vise un bouton de peinture (ou un réglage de vent localisé).
  function dessinerPortee(ctx) {
    var c = J.cible;
    if (!c || J.phase === 'victoire') return;
    var r = null, col = '#1d2433', txt = '';
    if (c.genre === 'peinture') { r = rectPortee(c.portee); col = PAL.valeurs[c.couleur]; txt = 'portée du bouton'; }
    else if (c.def && c.def.action === 'vent' && c.def.zone) { r = rectPortee(c.def.zone); txt = 'zone du vent'; }
    if (!r) return;
    ctx.save();
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.globalAlpha = 0.9;
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.globalAlpha = 0.08; ctx.fillStyle = col; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.restore();
    etiquette(ctx, r.x + 4, r.y + 4, txt, col, false);
  }

  /* ==========================================================================
     ==== 9. INTERFACE : HUD, BULLE, MESSAGES, PANNEAUX
     ========================================================================== */
  function toucheAffichee(action) {
    var t = (CONFIG.touches[action] || [''])[0];
    return t.length === 1 ? t.toUpperCase() : t;
  }

  function construireScene() {
    if (UI.scene) return;
    var s = creer('div', 'pingu-scene', document.body);
    s.style.zIndex = CONFIG.zIndex;
    s.style.setProperty('--pingu-taille', CONFIG.pingouin.taille + 'px');
    UI.scene = s;
    R.canvas = creer('canvas', 'pingu-canvas', s);
    R.ctx = R.canvas.getContext('2d');
    UI.voile = creer('div', 'pingu-voile', s);
    UI.sol = creer('div', 'pingu-sol', s);
    UI.chateau = creer('div', 'pingu-chateau', s,
      '<div class="pingu-chateau__drapeau"></div><div class="pingu-chateau__porte"><div class="pingu-chateau__battant"></div></div>');
    PG.el = creer('div', 'pingu-pingouin', s, SVG_PINGOUIN);
    PG.corps = PG.el.querySelector('.pingu-pingouin__dessus');
    UI.bulle = creer('div', 'pingu-bulle', s);
    UI.hud = creer('div', 'pingu-hud pingu-hud--' + CONFIG.positionHud, s);
    UI.defaite = creer('div', 'pingu-defaite', s);
    UI.messages = creer('div', 'pingu-messages', s);
    UI.panneau = creer('div', 'pingu-panneau', s);
    [UI.hud, UI.defaite, UI.panneau].forEach(function (el) { el.addEventListener('click', surClicInterface); });
    redimensionnerCanvas();
    document.documentElement.classList.add('pingu-actif');
  }

  function surClicInterface(e) {
    var b = e.target.closest('[data-action]');
    if (!b) return;
    e.preventDefault();
    if (b.blur) b.blur();
    var a = b.getAttribute('data-action');
    if (a === 'aide') basculerAide();
    else if (a === 'recommencer' || a === 'rejouer') recommencer();
    else if (a === 'suivant') niveauSuivant();
    else if (a === 'fermer') fermerPanneau();
    else if (a === 'continuer') masquerDefaite();
    else if (a === 'replier') UI.hud.classList.toggle('pingu-hud--replie');
    else if (a === 'crayon') choisirCouleur(+b.getAttribute('data-rang'));
  }

  function construireHud() {
    var h = UI.hud;
    h.innerHTML =
      '<div class="pingu-hud__entete">' + SVG_TETE +
      '<span class="pingu-hud__titre"><b>Pingu</b> · <span class="pingu-hud__niveau"></span></span>' +
      '<button type="button" class="pingu-hud__replier" data-action="replier" title="Replier / déplier">–</button>' +
      '</div>' +
      '<div class="pingu-hud__corps">' +
      '<p class="pingu-hud__consigne"></p>' +
      '<div class="pingu-hud__section">Crayons</div>' +
      '<div class="pingu-hud__crayons"></div>' +
      '<div class="pingu-hud__section">Boîtes</div>' +
      '<div class="pingu-hud__boites"></div>' +
      '<div class="pingu-hud__actions">' +
      '<button type="button" class="pingu-btn" data-action="aide">Aide <kbd>' + toucheAffichee('aide') + '</kbd></button>' +
      '<button type="button" class="pingu-btn" data-action="recommencer">Recommencer <kbd>' + toucheAffichee('recommencer') + '</kbd></button>' +
      '</div>' +
      '</div>';
    h.querySelector('.pingu-hud__niveau').textContent = N.nom;
    var cr = h.querySelector('.pingu-hud__crayons');
    UI.crayons = N.couleursCrayons.map(function (ci, k) {
      var l = creer('button', 'pingu-crayon', cr);
      l.type = 'button';
      l.setAttribute('data-action', 'crayon'); l.setAttribute('data-rang', k);
      l.style.setProperty('--pingu-c', PAL.valeurs[ci]);
      l.innerHTML = '<kbd>' + (k + 1) + '</kbd><span class="pingu-crayon__pastille"></span>' +
        '<span class="pingu-crayon__nom">' + echapperHtml(PAL.noms[ci]) + '</span>' +
        '<span class="pingu-crayon__traits"></span>' +
        '<span class="pingu-crayon__jauge"><span class="pingu-crayon__encre"></span></span>';
      return { ci: ci, el: l, traits: l.querySelector('.pingu-crayon__traits'), encre: l.querySelector('.pingu-crayon__encre') };
    });
    if (!UI.crayons.length) cr.innerHTML = '<p class="pingu-hud__vide">Aucun crayon dans ce niveau.</p>';
    var bx = h.querySelector('.pingu-hud__boites');
    UI.boites = N.boites.map(function (b) {
      var l = creer('div', 'pingu-boite', bx);
      l.style.setProperty('--pingu-c', PAL.valeurs[b.couleur]);
      l.innerHTML = '<span class="pingu-crayon__pastille"></span><span class="pingu-boite__nom">' + echapperHtml(PAL.noms[b.couleur]) + '</span><span class="pingu-boite__valeur"></span>';
      return { b: b, el: l, val: l.querySelector('.pingu-boite__valeur') };
    });
    UI.consigne = h.querySelector('.pingu-hud__consigne');
    J.hudSale = true;
  }

  function majHud() {
    J.hudSale = false;
    var c;
    if (J.reglage) c = '← → pour régler ce curseur, ' + toucheAffichee('interaction') + ' pour terminer.';
    else if (J.phase === 'preparation') c = 'Prépare le terrain (traits, éléments à pousser…), puis fais toucher le bouton « Commencer » à Pingu.';
    else if (J.phase === 'chute') c = 'Guide les lettres vers les boîtes de leur couleur, entre les lignes min et max.';
    else c = 'Niveau terminé. ' + toucheAffichee('recommencer') + ' pour rejouer.';
    if (UI.consigne.textContent !== c) UI.consigne.textContent = c;
    UI.crayons.forEach(function (l) {
      var e = N.encre[l.ci], restant = Math.max(0, e.longueurMax - e.longueur);
      l.el.classList.toggle('pingu-crayon--choisi', l.ci === PG.couleur);
      l.el.classList.toggle('pingu-crayon--pose', l.ci === PG.couleur && PG.crayon);
      var dispo = Math.max(0, e.traitsMax - e.traits);
      l.traits.textContent = e.traitsMax <= 8 ? new Array(dispo + 1).join('●') + new Array(e.traitsMax - dispo + 1).join('○') : dispo + '/' + e.traitsMax;
      l.encre.style.width = (e.longueurMax > 0 ? 100 * restant / e.longueurMax : 0).toFixed(1) + '%';
      l.el.title = 'Traits restants : ' + dispo + ' / ' + e.traitsMax + ' — encre : ' + Math.round(restant) + ' / ' + Math.round(e.longueurMax) + ' px';
    });
    UI.boites.forEach(function (l) {
      var b = l.b;
      l.val.textContent = Math.round(b.niveau) + ' px (cible ' + Math.round(b.min) + '–' + Math.round(b.max) + ')' + (b.intrus > b.intrusMax ? ' · ' + b.intrus + ' intrus' : '');
      l.el.classList.toggle('pingu-boite--ok', b.ok);
    });
  }

  // Le HUD s'efface quand Pingu passe dessous.
  function majDiscretionHud() {
    if (!UI.hud || PG.ecran) return;
    var r = UI.hud.getBoundingClientRect(), x = PG.x - window.scrollX, y = PG.y - window.scrollY, m = 30;
    UI.hud.classList.toggle('pingu-hud--discret', x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m);
  }

  function majBulle() {
    var c = J.reglage || J.cible, b = UI.bulle;
    if (J.cibleEl && (!c || J.cibleEl !== c.el)) { J.cibleEl.classList.remove('pingu-cible'); J.cibleEl = null; }
    if (!c || J.phase === 'victoire' || J.panneau) { b.classList.remove('pingu-bulle--visible'); return; }
    if (J.cibleEl !== c.el) { c.el.classList.add('pingu-cible'); J.cibleEl = c.el; }
    var txt;
    if (c.genre === 'peinture') {
      txt = c.libelle || ('Peindre en ' + PAL.noms[c.couleur]);
      if (isFinite(c.utilisations)) txt += c.restantes > 0 ? ' (' + c.restantes + ' restant' + (c.restantes > 1 ? 's' : '') + ')' : ' (épuisé)';
    } else if (J.reglage) txt = (c.def && c.def.libelle ? c.def.libelle + ' : ' : '') + c.el.value;
    else txt = (c.def && c.def.libelle) || (c.type === 'details' ? (c.el.open ? 'Fermer' : 'Ouvrir') : (c.type === 'reglage' ? 'Régler' : 'Activer'));
    var touche = J.reglage ? '← →' : toucheAffichee('interaction');
    var html = '<kbd>' + echapperHtml(touche) + '</kbd> ' + echapperHtml(txt);
    if (b.innerHTML !== html) { b.innerHTML = html; J.largeurBulle = b.offsetWidth; }
    // Centrée au-dessus de l'élément, sans sortir de la fenêtre.
    var w = J.largeurBulle || 0, bx = borner(c.x + c.w / 2 - window.scrollX - w / 2, 6, R.vw - w - 6);
    var by = c.y - window.scrollY - 10;
    b.style.transform = 'translate(' + bx.toFixed(0) + 'px,' + by.toFixed(0) + 'px) translate(0,-100%)';
    b.style.setProperty('--pingu-fleche', (c.x + c.w / 2 - window.scrollX - bx).toFixed(0) + 'px');
    b.classList.add('pingu-bulle--visible');
  }

  function message(txt, genre) {
    if (!UI.messages) return;
    var t = performance.now();
    if (txt === J.dernierMsg && t - J.tDernierMsg < 1500) return;
    J.dernierMsg = txt; J.tDernierMsg = t;
    var m = creer('div', 'pingu-message' + (genre ? ' pingu-message--' + genre : ''), UI.messages);
    m.textContent = txt;
    setTimeout(function () { m.classList.add('pingu-message--sortie'); }, 2400);
    setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 2800);
    while (UI.messages.children.length > 3) UI.messages.removeChild(UI.messages.firstChild);
  }

  function ouvrirPanneau(type, html) {
    UI.panneau.className = 'pingu-panneau pingu-panneau--' + type + ' pingu-panneau--ouvert';
    UI.panneau.innerHTML = html;
    J.panneau = type;
    J.pause = (type === 'aide');
    J.touches = {};
  }
  function fermerPanneau() {
    var etait = J.panneau;
    UI.panneau.className = 'pingu-panneau';
    UI.panneau.innerHTML = '';
    J.panneau = null; J.pause = false;
    if (etait === 'victoire') revenirApresVictoire();
  }

  function basculerAide() {
    if (J.panneau === 'aide') { fermerPanneau(); return; }
    if (J.panneau) return;
    var lg = function (touches, texte) {
      return '<tr><td>' + touches.map(function (t) { return '<kbd>' + t + '</kbd>'; }).join(' ') + '</td><td>' + texte + '</td></tr>';
    };
    var ti = toucheAffichee('interaction');
    ouvrirPanneau('aide',
      '<div class="pingu-carte">' +
      '<h2>Comment jouer</h2>' +
      '<p>Quand Pingu touche le bouton <b>Commencer</b>, les lettres de l\'article tombent comme du sable. ' +
      'Remplis chaque boîte avec des lettres de <b>sa couleur</b>, jusqu\'à un niveau compris entre ses lignes <i>min</i> et <i>max</i>.</p>' +
      '<table class="pingu-touches">' +
      lg(['Z', 'Q', 'S', 'D'], 'Se déplacer (ou W A S D)') +
      lg([toucheAffichee('crayon')], CONFIG.modeCrayon === 'maintien' ? 'Maintenir pour dessiner un trait' : 'Poser / lever le crayon') +
      lg(['1', '2', '3', '…'], 'Choisir la couleur du crayon (ou ' + toucheAffichee('couleurSuivante') + ')') +
      lg([ti], 'Activer un élément proche : bouton, curseur, menu dépliant') +
      lg(['←', '→'], 'Régler un curseur (après ' + ti + ')') +
      lg([toucheAffichee('recommencer')], 'Recommencer le niveau (tout est replacé)') +
      lg([toucheAffichee('aide')], 'Afficher / masquer l\'aide (pause)') +
      '</table>' +
      '<ul class="pingu-legende">' +
      '<li>Une lettre ne s\'appuie que sur les traits <b>de sa couleur</b> ; elle traverse les autres.</li>' +
      '<li>Les éléments entourés de tirets se <b>poussent</b> en marchant contre eux.</li>' +
      '<li>Les zones hachurées <b>repeignent</b> les lettres qui les traversent.</li>' +
      '<li>Chaque crayon a un nombre de traits et une quantité d\'encre limités. En économiser rapporte des étoiles.</li>' +
      '</ul>' +
      '<div class="pingu-carte__actions"><button type="button" class="pingu-btn pingu-btn--principal" data-action="fermer">Jouer <kbd>Échap</kbd></button></div>' +
      '</div>');
  }

  function etoilesHtml(n, anime) {
    var h = '';
    for (var k = 1; k <= 3; k++) h += '<span class="pingu-etoile' + (k <= n ? ' pingu-etoile--pleine' : '') + '"' + (anime ? ' style="animation-delay:' + (0.15 + k * 0.25) + 's"' : '') + '>★</span>';
    return h;
  }

  function afficherVictoire() {
    var s = J.score, m = J.meilleur, suivant = N.def.suivant && trouverNiveauExact(N.def.suivant);
    ouvrirPanneau('victoire',
      '<div class="pingu-carte">' +
      '<h2>Niveau réussi !</h2>' +
      '<div class="pingu-etoiles">' + etoilesHtml(s.etoiles, true) + '</div>' +
      '<ul class="pingu-stats">' +
      '<li><span>Encre utilisée</span><b>' + Math.round(s.ratio * 100) + ' %</b></li>' +
      '<li><span>Traits</span><b>' + s.traits + '</b></li>' +
      (m ? '<li><span>Meilleur score</span><b class="pingu-stats__etoiles">' + etoilesHtml(m.etoiles, false) + '</b></li>' : '') +
      '</ul>' +
      (s.conseil ? '<p class="pingu-carte__note">' + echapperHtml(s.conseil) + '</p>' : '') +
      '<div class="pingu-carte__actions">' +
      '<button type="button" class="pingu-btn" data-action="rejouer">Rejouer <kbd>' + toucheAffichee('recommencer') + '</kbd></button>' +
      (suivant ? '<button type="button" class="pingu-btn pingu-btn--principal" data-action="suivant">Niveau suivant <kbd>' + toucheAffichee('niveauSuivant') + '</kbd></button>' : '') +
      '<button type="button" class="pingu-btn" data-action="fermer">Fermer <kbd>Échap</kbd></button>' +
      '</div>' +
      '</div>');
  }

  function proposerDefaite() {
    var ko = N.boites.filter(function (b) { return !b.ok; }).map(function (b) {
      if (b.intrus > b.intrusMax) return 'boîte ' + PAL.noms[b.couleur] + ' : trop de lettres d\'une autre couleur (' + b.intrus + ')';
      return 'boîte ' + PAL.noms[b.couleur] + ' : ' + Math.round(b.niveau) + ' px au lieu de ' + Math.round(b.min) + '–' + Math.round(b.max);
    });
    UI.defaite.innerHTML =
      '<div><b>Les lettres ne bougent plus…</b> ' + echapperHtml(ko.join(' ; ') || 'aucune boîte dans ce niveau') + '.</div>' +
      '<div class="pingu-defaite__actions">' +
      '<button type="button" class="pingu-btn pingu-btn--principal" data-action="recommencer">Recommencer <kbd>' + toucheAffichee('recommencer') + '</kbd></button>' +
      '<button type="button" class="pingu-btn" data-action="continuer">Continuer <kbd>Échap</kbd></button>' +
      '</div>';
    UI.defaite.classList.add('pingu-defaite--visible');
    J.defaiteAffichee = true;
  }
  function masquerDefaite() {
    if (!UI.defaite) return;
    UI.defaite.classList.remove('pingu-defaite--visible');
    J.defaiteAffichee = false;
  }

  /* ==========================================================================
     ==== 10. RÈGLES : REPOS, VICTOIRE, DÉFAITE, NOTATION
     ========================================================================== */
  // Niveau de remplissage : la boîte est découpée en colonnes ; dans chaque colonne on prend
  // le haut de la lettre la plus haute ; le niveau est la moyenne de ces hauteurs.
  function mesurerBoites() {
    var B = N.boites;
    if (!B.length) return;
    B.forEach(function (b) {
      var n = Math.max(3, Math.round(b.iw / CONFIG.boites.largeurColonne));
      if (!b.cols || b.cols.length !== n) b.cols = new Float32Array(n); else b.cols.fill(0);
      b.nb = 0; b.intrus = 0; b.compte = {};
    });
    var P = Phys;
    if (L.extraites) {
      for (var i = 0; i < P.n; i++) {
        if (!P.actif[i]) continue;
        var x = P.x[i], y = P.y[i];
        for (var k = 0; k < B.length; k++) {
          var b = B[k];
          if (x < b.ix || x > b.ix + b.iw || y < b.iy || y > b.fond) continue;
          var col = Math.min(b.cols.length - 1, ((x - b.ix) / b.iw * b.cols.length) | 0);
          var haut = b.fond - (y - P.r[i]);
          if (haut > b.cols[col]) b.cols[col] = haut;
          b.nb++;
          b.compte[P.coul[i]] = (b.compte[P.coul[i]] || 0) + 1;
          if (P.coul[i] !== b.couleur) b.intrus++;
          break;
        }
      }
    }
    B.forEach(function (b) {
      var s = 0;
      for (var c = 0; c < b.cols.length; c++) s += Math.min(b.cols[c], b.ih);
      b.niveau = s / b.cols.length;
      b.ok = b.nb > 0 && b.niveau >= b.min && b.niveau <= b.max && b.intrus <= b.intrusMax;
    });
  }

  function majRegles(dt) {
    mesurerBoites();
    if (J.phase !== 'chute') return;
    J.tChute += dt;
    // « Les lettres ne bougent plus » : au plus 1 % d'entre elles dépassent le seuil de vitesse.
    var tol = Math.max(2, Math.round(L.n * CONFIG.repos.tolerance)), rapides = Phys.nbRapides || 0;
    if (J.tChute > CONFIG.repos.delaiMin && rapides <= tol) J.tCalme += dt; else J.tCalme = 0;
    if (rapides > tol * 3 + 5) {
      J.evaluationArmee = true;          // ça bouge à nouveau : on pourra réévaluer
      if (J.defaiteAffichee) masquerDefaite();
    }
    if (J.tCalme >= CONFIG.repos.duree && J.evaluationArmee) {
      J.evaluationArmee = false;
      if (N.boites.length && N.boites.every(function (b) { return b.ok; })) victoire();
      else proposerDefaite();
    }
  }

  /* Notation : 1 étoile pour la victoire, puis paliers définis par le niveau :
       notation: { deuxEtoiles: { encreMax: 0.6, traitsMax: 4 }, troisEtoiles: { encreMax: 0.35, traitsMax: 2 } }
     encreMax = part de l'encre totale utilisée (0 à 1) ; traitsMax = nombre de traits. */
  function calculerScore() {
    var total = 0, utilise = 0, traits = 0;
    N.couleursCrayons.forEach(function (ci) { var e = N.encre[ci]; total += e.longueurMax; utilise += e.longueur; traits += e.traits; });
    var ratio = total > 0 ? utilise / total : 0, n = N.def.notation || {}, etoiles = 1, conseil = '';
    var palier = function (p) { return !!p && (p.encreMax == null || ratio <= p.encreMax + 1e-9) && (p.traitsMax == null || traits <= p.traitsMax); };
    var cond = function (p) {
      var c = [];
      if (p.encreMax != null) c.push('au plus ' + Math.round(p.encreMax * 100) + ' % de l\'encre');
      if (p.traitsMax != null) c.push(p.traitsMax + ' trait' + (p.traitsMax > 1 ? 's' : '') + ' maximum');
      return c.join(' et ');
    };
    if (palier(n.deuxEtoiles)) {
      etoiles = 2;
      if (palier(n.troisEtoiles)) etoiles = 3; else if (n.troisEtoiles) conseil = '3 étoiles : ' + cond(n.troisEtoiles) + '.';
    } else if (n.deuxEtoiles) conseil = '2 étoiles : ' + cond(n.deuxEtoiles) + '.';
    return { etoiles: etoiles, ratio: ratio, utilise: utilise, traits: traits, conseil: conseil };
  }
  function enregistrerScore(s) {
    if (!CONFIG.memoriserScore) return null;
    var ancien = stockageLire('meilleur:' + N.id);
    var mieux = !ancien || s.etoiles > ancien.etoiles || (s.etoiles === ancien.etoiles && s.ratio < ancien.ratio);
    var m = mieux ? { etoiles: s.etoiles, ratio: s.ratio, traits: s.traits } : ancien;
    if (mieux) stockageEcrire('meilleur:' + N.id, m);
    return m;
  }

  /* ==========================================================================
     ==== 11. ANIMATION DE VICTOIRE
     Façon « le héros rentre au château » : Pingu saute hors de la page (vue de
     dessus), la gravité change (vue de profil), il tombe sur le bord inférieur
     de la fenêtre, marche jusqu'à la porte et entre.
     ========================================================================== */
  var HAUTEUR_SOL = 28;

  function victoire() {
    J.phase = 'victoire';
    leverCrayon(); finirReglage(); masquerDefaite();
    J.score = calculerScore();
    J.meilleur = enregistrerScore(J.score);
    J.touches = {};
    PG.ecran = true;
    PG.ex = PG.x - window.scrollX; PG.ey = PG.y - window.scrollY;
    // Si Pingu est hors de l'écran, il réapparaît en haut.
    if (PG.ex < 0 || PG.ex > R.vw || PG.ey < 0 || PG.ey > R.vh) { PG.ex = R.vw / 2; PG.ey = 80; }
    // Le château apparaît du côté du bord le plus proche, à quelques pas de Pingu.
    var vers = PG.ex < R.vw / 2 ? -1 : 1, porteX = borner(PG.ex + vers * 280, 90, R.vw - 90);
    if (Math.abs(porteX - PG.ex) < 140) porteX = borner(PG.ex - vers * 280, 90, R.vw - 90);
    J.anim = { etape: 'saut', t: 0, porteX: porteX, vx: 0, vy: 0 };
    J.porteX = porteX;
    UI.chateau.style.left = (porteX - 60) + 'px';
    UI.chateau.classList.remove('pingu-chateau--ouvert');
    UI.scene.classList.add('pingu-scene--victoire');
    message('Bravo !', 'succes');
  }

  function majAnimation(dt) {
    var a = J.anim;
    if (!a) return;
    a.t += dt;
    var demi = CONFIG.pingouin.taille / 2, sol = R.vh - HAUTEUR_SOL - demi + 4;
    if (a.etape === 'saut') {
      // Il bondit vers nous en tournoyant, puis bascule en vue de profil.
      var k = Math.min(1, a.t / 0.7);
      PG.echelle = 1 + Math.sin(k * Math.PI) * 0.8;
      PG.angle += dt * 12;
      if (k >= 1) {
        a.etape = 'chute'; a.t = 0;
        PG.vue = 'profil'; PG.echelle = 1; PG.angle = 0;
        PG.sens = a.porteX > PG.ex ? 1 : -1;
        a.vx = PG.sens * 60; a.vy = -380;
      }
    } else if (a.etape === 'chute') {
      a.vy += 1800 * dt;
      PG.ex += a.vx * dt; PG.ey += a.vy * dt;
      if (PG.ey >= sol && a.vy > 0) {
        PG.ey = sol; a.etape = 'atterrit'; a.t = 0;
        PG.el.classList.remove('pingu-pingouin--atterrit'); void PG.el.offsetWidth; PG.el.classList.add('pingu-pingouin--atterrit');
      }
    } else if (a.etape === 'atterrit') {
      if (a.t > 0.3) { a.etape = 'marche'; a.t = 0; PG.el.classList.remove('pingu-pingouin--atterrit'); }
    } else if (a.etape === 'marche') {
      var dir = a.porteX > PG.ex ? 1 : -1;
      PG.sens = dir; PG.enMarche = true;
      PG.ex += dir * 220 * dt;
      if ((dir > 0 && PG.ex >= a.porteX) || (dir < 0 && PG.ex <= a.porteX)) {
        PG.ex = a.porteX; PG.enMarche = false;
        a.etape = 'entree'; a.t = 0;
        UI.chateau.classList.add('pingu-chateau--ouvert');
      }
    } else if (a.etape === 'entree') {
      if (a.t > 0.35) {
        var q = Math.min(1, (a.t - 0.35) / 0.5);
        PG.opacite = 1 - q; PG.echelle = 1 - 0.3 * q; PG.ey = sol - 6 * q;
      }
      if (a.t > 0.95) { UI.chateau.classList.remove('pingu-chateau--ouvert'); a.etape = 'fin'; a.t = 0; }
    } else if (a.etape === 'fin') {
      if (a.t > 0.45) { J.anim = null; J.phase = 'termine'; afficherVictoire(); }
    }
  }

  function passerAnimation() {
    if (!J.anim) return;
    J.anim = null; PG.opacite = 0; J.phase = 'termine';
    afficherVictoire();
  }

  // Après le panneau de victoire, Pingu revient sur la page (vue de dessus).
  function revenirApresVictoire() {
    if (J.phase !== 'termine') return;
    UI.scene.classList.remove('pingu-scene--victoire');
    PG.ecran = false; PG.vue = 'dessus'; PG.echelle = 1; PG.opacite = 1; PG.sens = 1;
    var c = CONFIG.pingouin.collision / 2;
    PG.x = borner(window.scrollX + (J.porteX || R.vw / 2), c, J.monde.w - c);
    PG.y = borner(window.scrollY + R.vh - 120, c, J.monde.h - c);
  }

  /* ==========================================================================
     ==== 12. CLAVIER ET SOURIS
     ========================================================================== */
  var CARTE = {};
  function construireCarte() {
    CARTE = {};
    Object.keys(CONFIG.touches).forEach(function (a) {
      (CONFIG.touches[a] || []).forEach(function (t) {
        var k = String(t).toLowerCase();
        (CARTE[k] = CARTE[k] || []).push(a);
      });
    });
  }
  var CONTINUES = { haut: 1, bas: 1, gauche: 1, droite: 1, reglagePlus: 1, reglageMoins: 1 };

  function surToucheBas(e) {
    if (!N || e.ctrlKey || e.metaKey || e.altKey || estEditable(e.target)) return;
    var cle = (e.key || '').toLowerCase();
    var chiffre = /^(?:Digit|Numpad)([1-9])$/.exec(e.code || '');
    if (chiffre && !J.panneau && N.couleursCrayons.length) {
      e.preventDefault();
      if (!e.repeat) choisirCouleur(+chiffre[1] - 1);
      return;
    }
    var actions = CARTE[cle];
    if (!actions) return;
    // Les flèches ne sont capturées que pendant un réglage (sinon elles font défiler la page).
    if (!J.reglage) actions = actions.filter(function (a) { return a !== 'reglagePlus' && a !== 'reglageMoins'; });
    if (!actions.length) return;
    e.preventDefault();
    actions.forEach(function (a) {
      if (CONTINUES[a]) {
        if (J.pause) return;
        if (!J.touches[a] && J.reglage && (a === 'reglagePlus' || a === 'reglageMoins')) {
          pasReglage(a === 'reglagePlus' ? 1 : -1);
          J.reglageAttente = 0.3;
        }
        J.touches[a] = true;
        return;
      }
      if (e.repeat) return;
      executer(a);
    });
  }

  function surToucheHaut(e) {
    var actions = CARTE[(e.key || '').toLowerCase()];
    if (!actions) return;
    actions.forEach(function (a) {
      if (CONTINUES[a]) J.touches[a] = false;
      if (a === 'crayon' && CONFIG.modeCrayon === 'maintien' && N) leverCrayon();
    });
  }

  function executer(a) {
    if (a === 'echap') {
      if (J.anim) passerAnimation();
      else if (J.panneau) fermerPanneau();
      else if (J.reglage) finirReglage();
      else if (J.defaiteAffichee) masquerDefaite();
      return;
    }
    if (a === 'aide') { if (!J.anim) basculerAide(); return; }
    if (J.anim) return;
    if (a === 'recommencer') { demanderRecommencer(); return; }
    if (a === 'niveauSuivant') { if (J.phase === 'termine') niveauSuivant(); return; }
    if (J.panneau) return;
    if (a === 'crayon') { if (CONFIG.modeCrayon === 'maintien') poserCrayon(); else if (PG.crayon) leverCrayon(); else poserCrayon(); }
    else if (a === 'interaction') interagir();
    else if (a === 'couleurSuivante') couleurSuivante();
  }

  function demanderRecommencer() {
    if (!N) return;
    var aPerdre = J.phase === 'chute' || N.traits.length > 0 || N.poussables.some(function (p) { return p.ox || p.oy; });
    if (J.phase === 'termine' || J.panneau || J.defaiteAffichee || !aPerdre) { recommencer(); return; }
    var t = performance.now();
    if (t - J.confirmeR < 1800) { recommencer(); return; }
    J.confirmeR = t;
    message('Appuie encore sur ' + toucheAffichee('recommencer') + ' pour tout replacer.');
  }

  // Empêche la souris d'actionner les éléments de jeu (seul Pingu les active).
  function surSourisElement(e) {
    if (!N || CONFIG.sourisSurElements) return;
    var t = e.target && e.target.closest ? e.target.closest('.pingu-interactif, .pingu-bouton-peinture') : null;
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'click') message('C\'est Pingu qui active les éléments : approche-le et appuie sur ' + toucheAffichee('interaction') + '.');
  }
  // Un curseur modifié autrement que par Pingu (clavier du navigateur…) reprend sa valeur de jeu.
  function verrouillerReglages() {
    if (CONFIG.sourisSurElements) return;
    N.interactifs.forEach(function (it) {
      if (it.type === 'reglage' && String(it.el.value) !== String(it.valeurJeu)) it.el.value = it.valeurJeu;
    });
  }

  /* ==========================================================================
     ==== 13. CYCLE DE VIE, BOUCLE PRINCIPALE, API PUBLIQUE
     ========================================================================== */
  function ecouter(cible, type, fn, opt) { cible.addEventListener(type, fn, opt); J.ecouteurs.push([cible, type, fn, opt]); }

  function lireAttributs() {
    if (window.PinguJeuConfig) fusion(CONFIG, window.PinguJeuConfig);
    var s = SCRIPT, a = function (n) { return s ? s.getAttribute('data-' + n) : null; };
    if (a('niveaux')) CONFIG.fichierNiveaux = a('niveaux');
    if (a('niveau')) CONFIG.niveau = a('niveau');
    if (a('bouton')) CONFIG.boutonCommencer = a('bouton');
    if (a('touche-interaction')) CONFIG.touches.interaction = [a('touche-interaction').toLowerCase()];
    if (a('mode-crayon')) CONFIG.modeCrayon = a('mode-crayon');
    if (a('hud')) CONFIG.positionHud = a('hud');
    if (a('auto') === 'non' || a('auto') === 'false') CONFIG.auto = false;
    try { var q = new URLSearchParams(location.search).get('pingu-niveau'); if (q) CONFIG.niveau = q; } catch (e) { /* ignore */ }
  }

  function chargerNiveaux(fin) {
    var f = CONFIG.fichierNiveaux;
    if (!f) { fin(); return; }
    if (/\.json(\?|#|$)/i.test(f)) {
      fetch(f).then(function (r) { return r.json(); }).then(function (d) {
        var l = listeNiveaux();
        (Array.isArray(d) ? d : (d.niveaux || [d])).forEach(function (n) { l.push(n); });
        fin();
      }).catch(function (e) { avert('impossible de charger ' + f + ' (' + e.message + ')'); fin(); });
    } else {
      var s = document.createElement('script');
      s.src = f;
      s.onload = fin;
      s.onerror = function () { avert('impossible de charger ' + f); fin(); };
      document.head.appendChild(s);
    }
  }

  function trouverNiveauExact(id) {
    var l = listeNiveaux();
    for (var k = 0; k < l.length; k++) if (l[k].id === id) return l[k];
    return null;
  }

  // Lance (ou relance) un niveau.
  function lancer(id) {
    var def = (id && typeof id === 'object') ? id : trouverNiveau(id);
    if (!def) { avert('aucun niveau à lancer (fichier de niveaux absent ou vide ?)'); return; }
    construireScene();
    if (N) quitterNiveau();
    construireCarte();
    preparerNiveau(def);
    L.extraites = false; L.n = 0; physAllouer(0);
    construireHud();
    PG.couleur = N.couleursCrayons.length ? N.couleursCrayons[0] : -1;
    // Si le texte a déjà été rendu transparent (niveau précédent), on recrée les lettres tout de suite.
    if (document.querySelector('.pingu-texte-cache')) extraireLettres();
    recommencer();
    if (!J.ecouteurs.length) {
      ecouter(window, 'keydown', surToucheBas, true);
      ecouter(window, 'keyup', surToucheHaut, true);
      ecouter(window, 'blur', function () { J.touches = {}; if (CONFIG.modeCrayon === 'maintien' && N) leverCrayon(); });
      ecouter(window, 'resize', surRedimensionnement);
      ['click', 'mousedown', 'pointerdown'].forEach(function (t) { ecouter(document, t, surSourisElement, true); });
    }
    if (!J.raf) { J.tPrec = 0; J.raf = requestAnimationFrame(boucle); }
    if (CONFIG.aideAuDemarrage && !stockageLire('aide-vue')) { stockageEcrire('aide-vue', true); basculerAide(); }
  }

  // Remet tout en place : traits, encre, poussables, éléments interactifs, lettres, Pingu.
  function recommencer() {
    if (!N) return;
    J.phase = 'preparation'; J.anim = null; J.tCalme = 0; J.tChute = 0; J.accu = 0;
    J.evaluationArmee = false; J.confirmeR = 0; J.effets = []; J.touches = {};
    if (J.panneau) { UI.panneau.className = 'pingu-panneau'; UI.panneau.innerHTML = ''; J.panneau = null; J.pause = false; }
    masquerDefaite();
    UI.scene.classList.remove('pingu-scene--victoire');
    UI.chateau.classList.remove('pingu-chateau--ouvert');
    PG.el.classList.remove('pingu-pingouin--atterrit');
    if (PG.crayon) { PG.crayon = false; PG.trait = null; }
    finirReglage();
    N.traits = []; physViderSegments();
    N.couleursCrayons.forEach(function (ci) { N.encre[ci].traits = 0; N.encre[ci].longueur = 0; });
    N.poussables.forEach(function (p) { p.ox = 0; p.oy = 0; p.el.style.translate = p.translateOrigine; p.el.classList.remove('pingu-bloque'); });
    N.solides.forEach(function (s) { s.actif = s.actifInitial; if (s.el) s.el.classList.remove('pingu-inactif'); });
    Phys.vent = 0; Phys.ventZone = null; N.ventZone = null; Phys.echelleGravite = 1;
    N.interactifs.forEach(function (it) {
      it.etat = false; it.el.classList.remove('pingu-enfonce');
      if (it.type === 'details') { it.el.open = it.ouvertInitial; it.etat = it.el.open; }
      if (it.type === 'reglage') { it.el.value = it.valeurInitiale; it.valeurJeu = it.el.value; }
      appliquerEffet(it);
    });
    N.boutonsPeinture.forEach(function (bp) { bp.restantes = bp.utilisations; bp.el.classList.remove('pingu-epuise'); });
    replacerLettres();
    replacerObjetsJeu();
    mesurerSite();
    placerPingouinDepart();
    PG.ecran = false; PG.vue = 'dessus'; PG.echelle = 1; PG.opacite = 1; PG.sens = 1; PG.angle = PG.angleCible = 0;
    if (N.couleursCrayons.indexOf(PG.couleur) < 0) PG.couleur = N.couleursCrayons.length ? N.couleursCrayons[0] : -1;
    document.documentElement.classList.add('pingu-phase-preparation');
    J.hudSale = true;
  }

  // Pingu a touché le bouton « commencer » : les lettres tombent.
  function demarrerPartie() {
    if (J.phase !== 'preparation') return;
    if (!L.extraites) extraireLettres();
    if (!L.n) message('Aucune lettre à faire tomber : ajoutez la classe « tomber » à des éléments du site.', 'alerte');
    var P = Phys;
    for (var i = 0; i < L.n; i++) if (L.visible[i]) { P.actif[i] = 1; P.dort[i] = 0; P.calme[i] = 0; P.px[i] = P.ax[i] = P.x[i]; P.py[i] = P.ay[i] = P.y[i]; }
    J.monde = { w: docLargeur(), h: docHauteur() };
    physDimensionner(J.monde.w, J.monde.h);
    J.phase = 'chute'; J.tChute = 0; J.tCalme = 0; J.evaluationArmee = true; J.accu = 0;
    document.documentElement.classList.remove('pingu-phase-preparation');
    if (J.boutonCommencer) {
      var b = J.boutonCommencer;
      b.classList.add('pingu-presse');
      setTimeout(function () { b.classList.remove('pingu-presse'); }, 300);
    }
    message('C\'est parti !', 'succes');
    J.hudSale = true;
  }

  function niveauSuivant() {
    var id = N && N.def.suivant;
    if (!id || !trouverNiveauExact(id)) return;
    lancer(id);
  }

  function quitterNiveau() {
    if (!N) return;
    if (J.cibleEl) { J.cibleEl.classList.remove('pingu-cible'); J.cibleEl = null; }
    finirReglage();
    PG.crayon = false; PG.trait = null;
    N.poussables.forEach(function (p) { p.el.style.translate = p.translateOrigine; p.el.classList.remove('pingu-bloque'); });
    N.solides.forEach(function (s) { if (s.el) s.el.classList.remove('pingu-inactif'); });
    N.interactifs.forEach(function (it) { it.el.classList.remove('pingu-enfonce'); });
    N.boutonsPeinture.forEach(function (bp) { bp.el.classList.remove('pingu-epuise'); });
    for (var k = N.modifs.length - 1; k >= 0; k--) { try { N.modifs[k](); } catch (e) { /* élément disparu */ } }
    physViderSegments();
    N = null;
    J.cible = null;
  }

  // Retire complètement le jeu de la page (le texte tombé ne revient qu'au rechargement).
  function arreter() {
    quitterNiveau();
    if (J.raf) cancelAnimationFrame(J.raf);
    J.raf = 0;
    J.ecouteurs.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
    J.ecouteurs = [];
    if (UI.scene && UI.scene.parentNode) UI.scene.parentNode.removeChild(UI.scene);
    UI = {};
    var st = document.getElementById('pingu-styles-couleurs');
    if (st) st.parentNode.removeChild(st);
    document.documentElement.classList.remove('pingu-actif', 'pingu-phase-preparation');
    J.phase = 'inactif';
  }

  function surRedimensionnement() {
    if (!R.canvas) return;
    redimensionnerCanvas();
    if (!N) return;
    if (J.phase === 'preparation') replacerObjetsJeu();
    else J.monde = { w: Math.max(J.monde.w, docLargeur()), h: Math.max(J.monde.h, docHauteur()) };
    if (L.extraites) physDimensionner(J.monde.w, J.monde.h);
  }

  function physiqueImage(dt) {
    if (!L.extraites || !L.n) return;
    J.accu += dt;
    var pas = 1 / 60, n = 0;
    while (J.accu >= pas && n < 3) { physPas(pas); J.accu -= pas; n++; }
    if (n === 3) J.accu = 0;
  }

  function boucle(t) {
    J.raf = requestAnimationFrame(boucle);
    var dt = J.tPrec ? Math.min(0.05, Math.max(0, (t - J.tPrec) / 1000)) : 1 / 60;
    J.tPrec = t;
    if (!N) return;
    J.frame++;
    try {
      mesurerSite();
      if (J.phase === 'preparation' && J.frame % 20 === 0) replacerObjetsJeu();
      if (!J.pause) {
        majPingouin(dt);
        if (J.phase !== 'preparation') physiqueImage(dt);
        majRegles(dt);
        majAnimation(dt);
      }
      verrouillerReglages();
      dessiner(J.pause ? 0 : dt);
      afficherPingouin();
      majBulle();
      if (J.frame % 6 === 0) majDiscretionHud();
      if (J.hudSale || J.frame % 10 === 0) majHud();
    } catch (e) {
      // Une erreur ne doit pas casser la page hôte : on la signale et on arrête la boucle.
      cancelAnimationFrame(J.raf); J.raf = 0;
      avert('erreur, jeu interrompu : ' + (e && e.stack || e));
    }
  }

  /* ---- API publique ---- */
  window.PinguJeu = {
    version: '1.0.0',
    config: CONFIG,
    /** Liste des niveaux connus (window.PinguNiveaux). */
    get niveaux() { return listeNiveaux(); },
    /** Ajoute un niveau (objet de données). */
    ajouterNiveau: function (def) { listeNiveaux().push(def); return def; },
    /** Lance un niveau par son id (ou le premier). */
    lancer: lancer,
    /** Recommence le niveau en cours (tout est replacé). */
    recommencer: function () { recommencer(); },
    /** Retire le jeu de la page. */
    arreter: arreter,
    /** État courant, utile pour déboguer un niveau. */
    etat: function () {
      return {
        phase: J.phase, niveau: N && N.id, lettres: L.n,
        pingouin: { x: Math.round(PG.x), y: Math.round(PG.y), couleur: nomCouleur(PG.couleur), crayon: PG.crayon },
        boites: N ? N.boites.map(function (b) {
          return {
            couleur: PAL.noms[b.couleur], niveau: Math.round(b.niveau), min: Math.round(b.min), max: Math.round(b.max), lettres: b.nb, intrus: b.intrus, ok: b.ok,
            parCouleur: Object.keys(b.compte || {}).reduce(function (o, k) { o[nomCouleur(+k)] = b.compte[k]; return o; }, {}), rect: { x: Math.round(b.x), y: Math.round(b.y), w: b.w, h: b.h }
          };
        }) : [],
        encre: N ? N.couleursCrayons.map(function (ci) { var e = N.encre[ci]; return { couleur: PAL.noms[ci], traits: e.traits, traitsMax: e.traitsMax, longueur: Math.round(e.longueur), longueurMax: e.longueurMax }; }) : [],
        vitesseMax: Math.round(Phys.vitesseMax), enMouvement: Phys.nbRapides || 0, endormies: L.n ? Array.prototype.reduce.call(Phys.dort, function (s, v) { return s + v; }, 0) : 0,
        plusRapide: Phys.iMax >= 0 ? { x: Math.round(Phys.x[Phys.iMax]), y: Math.round(Phys.y[Phys.iMax]), couleur: nomCouleur(Phys.coul[Phys.iMax]), lettre: L.car[Phys.iMax] } : null
      };
    },
    /** Outils pour concevoir et tester un niveau depuis la console. */
    outils: {
      // Trace un trait comme si Pingu le dessinait : PinguJeu.outils.tracer('rouge', [[x1,y1],[x2,y2],…])
      tracer: function (couleur, points) {
        if (!N) return;
        var ci = PAL.index[couleur], r = N.couleursCrayons.indexOf(ci);
        if (r < 0) { avert('pas de crayon ' + couleur); return; }
        choisirCouleur(r);
        PG.x = points[0][0]; PG.y = points[0][1];
        poserCrayon();
        for (var k = 1; k < points.length && PG.crayon; k++) {
          var ax = PG.x, ay = PG.y, bx = points[k][0], by = points[k][1];
          var d = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)), n = Math.max(1, Math.ceil(d / 3));
          for (var q = 1; q <= n && PG.crayon; q++) { PG.x = ax + (bx - ax) * q / n; PG.y = ay + (by - ay) * q / n; majCrayon(); }
        }
        leverCrayon();
      },
      // Fait tomber les lettres sans toucher le bouton.
      commencer: function () { demarrerPartie(); },
      // Active un élément (sélecteur) comme le ferait Pingu avec la touche d'interaction.
      activer: function (sel) {
        if (!N) return;
        var el = $1(sel), o = N.interactifs.concat(N.boutonsPeinture).filter(function (x) { return x.el === el; })[0];
        if (!o) { avert('élément de jeu introuvable : ' + sel); return; }
        var avant = J.cible; J.cible = o; interagir(); J.cible = avant;
        if (J.reglage) finirReglage();
      },
      // Règle un curseur de jeu à une valeur.
      regler: function (sel, v) {
        var el = $1(sel), o = N && N.interactifs.filter(function (x) { return x.el === el; })[0];
        if (!o) return;
        el.value = v; o.valeurJeu = el.value; appliquerEffet(o);
      },
      // Déplace Pingu (coordonnées document).
      teleporter: function (x, y) { PG.x = x; PG.y = y; }
    }
  };

  function init() {
    lireAttributs();
    chargerNiveaux(function () { if (CONFIG.auto) lancer(CONFIG.niveau); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
