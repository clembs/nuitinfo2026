/** @file Extraction du texte et préparation des niveaux et objets de jeu. */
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
    noeud: [], debut: [], longueur: [],
    decal: null, x0: null, y0: null, coul0: null, visible: null, ordre: null
  };

  function selecteurIgnorer() {
    var parts = [CONFIG.lettres.ignorer, '.interactif', '.bouton-peinture', '.poussable', '.pingu-scene', '.pingu-commencer'];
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

  /**
   * Mesure les caractères visibles des zones .tomber et les transforme en corps physiques.
   * Le texte d'origine est masqué sans modifier la mise en page.
   */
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
            brut.push({ car: c, st: st, el: parent, noeud: noeud, debut: i, longueur: lg, x: rr.left + rr.width / 2 + sx, y: rr.top + rr.height / 2 + sy, w: rr.width });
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
    L.noeud = new Array(n); L.debut = new Uint32Array(n); L.longueur = new Uint8Array(n);
    L.decal = new Float32Array(n); L.x0 = new Float32Array(n); L.y0 = new Float32Array(n);
    L.coul0 = new Int8Array(n); L.visible = new Uint8Array(n);
    var cache = new Map();
    garder.forEach(function (b, i) {
      L.car[i] = b.car; L.police[i] = b.st.police; L.couleurTexte[i] = b.st.couleur;
      L.decal[i] = b.st.decal; L.el[i] = b.el; L.noeud[i] = b.noeud;
      L.debut[i] = b.debut; L.longueur[i] = b.longueur;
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

  // Recale les positions d'origine si le zoom ou la largeur de la page change.
  function recalerLettres() {
    var identite = { x: 1, y: 1, tx: 0, ty: 0 };
    if (!L.extraites || !L.n) return identite;
    var range = document.createRange(), P = Phys, sx = window.scrollX, sy = window.scrollY;
    var correspondances = [];
    var sommeX = 0, sommeY = 0, sommeXX = 0, sommeYY = 0, sommeNouvelleX = 0, sommeNouvelleY = 0;
    var sommeXYX = 0, sommeXYY = 0;
    for (var i = 0; i < L.n; i++) {
      var noeud = L.noeud[i];
      if (!noeud.isConnected) continue;
      range.setStart(noeud, L.debut[i]);
      range.setEnd(noeud, L.debut[i] + L.longueur[i]);
      var rects = range.getClientRects(), rr = null;
      for (var k = 0; k < rects.length; k++) {
        if (rects[k].width > 0.5 && rects[k].height > 0.5) { rr = rects[k]; break; }
      }
      if (!rr) continue;
      var x = rr.left + rr.width / 2 + sx, y = rr.top + rr.height / 2 + sy;
      var ancienX = L.x0[i], ancienY = L.y0[i];
      correspondances.push({ i: i, x: x, y: y, ancienX: ancienX, ancienY: ancienY });
      sommeX += ancienX; sommeY += ancienY;
      sommeXX += ancienX * ancienX; sommeYY += ancienY * ancienY;
      sommeNouvelleX += x; sommeNouvelleY += y;
      sommeXYX += ancienX * x; sommeXYY += ancienY * y;
    }
    var n = correspondances.length;
    if (!n) return identite;
    var varianceX = sommeXX - sommeX * sommeX / n, varianceY = sommeYY - sommeY * sommeY / n;
    var transformation = {
      x: varianceX > 1e-6 ? (sommeXYX - sommeX * sommeNouvelleX / n) / varianceX : 1,
      y: varianceY > 1e-6 ? (sommeXYY - sommeY * sommeNouvelleY / n) / varianceY : 1,
      tx: 0, ty: 0
    };
    var moyenneNouvelleX = sommeNouvelleX / n, moyenneNouvelleY = sommeNouvelleY / n;
    transformation.tx = moyenneNouvelleX - transformation.x * sommeX / n;
    transformation.ty = moyenneNouvelleY - transformation.y * sommeY / n;
    correspondances.forEach(function (p) {
      var i = p.i, correctionX = p.x - (transformation.x * p.ancienX + transformation.tx);
      var correctionY = p.y - (transformation.y * p.ancienY + transformation.ty);
      P.x[i] = transformation.x * P.x[i] + transformation.tx + correctionX;
      P.px[i] = transformation.x * P.px[i] + transformation.tx + correctionX;
      P.ax[i] = transformation.x * P.ax[i] + transformation.tx + correctionX;
      P.y[i] = transformation.y * P.y[i] + transformation.ty + correctionY;
      P.py[i] = transformation.y * P.py[i] + transformation.ty + correctionY;
      P.ay[i] = transformation.y * P.ay[i] + transformation.ty + correctionY;
      L.x0[i] = p.x; L.y0[i] = p.y;
    });
    return transformation;
  }

  // Remet les lettres à leur place d'origine, figées (avant la chute).
  function replacerLettres() {
    if (!L.extraites) return;
    var P = Phys;
    for (var i = 0; i < L.n; i++) {
      P.x[i] = P.px[i] = L.x0[i]; P.y[i] = P.py[i] = L.y0[i];
      L.visible[i] = 1;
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

  function creerNiveauArticleAutomatique() {
    var recipients = $$('.recipient').filter(function (el) { return !el.closest('.pingu-scene'); });
    if (!recipients.length) {
      avert('niveau automatique impossible : ajoutez au moins un élément .recipient');
      return null;
    }

    var ids = Object.create(null);
    $$('[id]').forEach(function (el) { ids[el.id] = (ids[el.id] || 0) + 1; });
    for (var i = 0; i < recipients.length; i++) {
      var el = recipients[i], id = el.id;
      var noms = Array.prototype.filter.call(el.classList, function (nom) {
        return Object.prototype.hasOwnProperty.call(CONFIG.couleurs, nom);
      });
      if (!id || ids[id] !== 1 || noms.length !== 1) {
        avert('niveau automatique invalide : chaque .recipient doit avoir un id unique et une seule classe de couleur');
        return null;
      }
    }

    return {
      id: 'article-automatique',
      nom: document.title || 'Article'
    };
  }

  function completerNiveau(def) {
    var niveau = {};
    Object.keys(def || {}).forEach(function (cle) { niveau[cle] = def[cle]; });

    var crayons = {};
    Object.keys(niveau.crayons || {}).forEach(function (couleur) {
      crayons[couleur] = niveau.crayons[couleur] || {};
    });
    $$('.recipient').forEach(function (el) {
      if (el.closest('.pingu-scene')) return;
      Array.prototype.forEach.call(el.classList, function (classe) {
        if (Object.prototype.hasOwnProperty.call(PAL.index, classe) && !crayons[classe]) crayons[classe] = {};
      });
    });
    (niveau.boites || []).forEach(function (boite) {
      if (boite.couleur && !crayons[boite.couleur]) crayons[boite.couleur] = {};
    });
    Object.keys(crayons).forEach(function (couleur) {
      var c = crayons[couleur];
      crayons[couleur] = {
        traits: nombre(c.traits, CONFIG.niveauDefaut.crayon.traits),
        longueur: nombre(c.longueur, CONFIG.niveauDefaut.crayon.longueur)
      };
    });
    niveau.crayons = crayons;
    if (niveau.notation == null) niveau.notation = CONFIG.niveauDefaut.notation;
    return niveau;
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
  function ajusterCoordonnees(points) {
    if (!points.length) return { echelle: 1, decalage: 0 };
    var ancien = 0, nouveau = 0, ancienCarre = 0, ancienNouveau = 0;
    points.forEach(function (p) {
      ancien += p.ancien; nouveau += p.nouveau;
      ancienCarre += p.ancien * p.ancien; ancienNouveau += p.ancien * p.nouveau;
    });
    var n = points.length, variance = ancienCarre - ancien * ancien / n;
    var echelle = variance > 1e-6 ? (ancienNouveau - ancien * nouveau / n) / variance : 1;
    return { echelle: echelle, decalage: nouveau / n - echelle * ancien / n };
  }
  function initialiserReperes() {
    var elements = [], vus = new Set();
    function ajouter(el) {
      if (el && el.isConnected && !vus.has(el)) { vus.add(el); elements.push(el); }
    }
    [N.def.depart].concat(['boites', 'trappes', 'solides'].reduce(function (tous, cle) {
      return tous.concat(N.def[cle] || []);
    }, [])).forEach(function (d) {
      if (d && d.ancre && d.ancre.charAt(0) !== '@') ajouter($1(d.ancre));
    });
    N.solides.concat(N.poussables, N.zones, N.boutonsPeinture, N.interactifs).forEach(function (o) { ajouter(o.el); });
    $$('.tomber').forEach(ajouter);
    ajouter(J.boutonCommencer);
    N.reperes = elements.map(function (el) { return { el: el, rect: rectDoc(el) }; });
  }
  function recalerParReperes() {
    if (!N || !N.reperes || !N.reperes.length) return { x: 1, y: 1, tx: 0, ty: 0 };
    var pointsX = [], pointsY = [];
    N.reperes.forEach(function (repere) {
      if (!repere.el.isConnected) return;
      var avant = repere.rect, apres = rectDoc(repere.el);
      pointsX.push({ ancien: avant.x, nouveau: apres.x }, { ancien: avant.x + avant.w, nouveau: apres.x + apres.w });
      pointsY.push({ ancien: avant.y, nouveau: apres.y }, { ancien: avant.y + avant.h, nouveau: apres.y + apres.h });
      repere.rect = apres;
    });
    var x = ajusterCoordonnees(pointsX), y = ajusterCoordonnees(pointsY);
    return { x: x.echelle, y: y.echelle, tx: x.decalage, ty: y.decalage };
  }
  // Hauteur de remplissage : px depuis le fond intérieur de la boîte, ou "40%".
  function hauteurNiveau(v, ih, defaut) {
    if (v == null) return defaut;
    if (typeof v === 'string' && v.trim().slice(-1) === '%') return parseFloat(v) / 100 * ih;
    return nombre(v, defaut);
  }

  /**
   * Construit l'état de jeu à partir de la définition d'un niveau.
   * @param {Object} def Données déclaratives du niveau.
   */
  function preparerNiveau(def) {
    construirePalette(def.couleurs);
    def = completerNiveau(def);
    injecterStylesCouleurs();
    N = {
      def: def, id: def.id || 'niveau', nom: def.nom || def.id || 'Niveau',
      boites: [], solides: [], trappes: [], declencheurs: [], recepteurs: [], poussables: [], zones: [], boutonsPeinture: [], interactifs: [],
      objets: {}, traits: [], modifs: [], encre: {}, couleursCrayons: [], ventZone: null, reperes: [],
      limiteChuteEl: def.limiteChute ? $1(def.limiteChute) : null
    };
    if (def.limiteChute && !N.limiteChuteEl) avert('limite de chute introuvable (' + def.limiteChute + ')');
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
      N.encre[ci] = { traitsMax: nombre(c.traits, CONFIG.niveauDefaut.crayon.traits), longueurMax: nombre(c.longueur, CONFIG.niveauDefaut.crayon.longueur), traits: 0, longueur: 0 };
      N.couleursCrayons.push(ci);
    });

    // d) Objets du jeu : boîtes puis solides (un solide peut s'ancrer sur une boîte : « @id »).
    (def.boites || []).forEach(function (d, k) {
      var ci = PAL.index[d.couleur];
      if (ci == null) { avert('boîte de couleur inconnue : ' + d.couleur); return; }
      var b = {
        type: 'boite', genre: d.type || 'boite', id: d.id || ('boite-' + (k + 1)), def: d, couleur: ci,
        e: nombre(d.epaisseur, CONFIG.boites.epaisseurParoi),
        intrusMax: nombre(d.intrusMax, CONFIG.boites.intrusMax),
        trapdoorId: d.trapdoorId || d.trappeId || null, declencheurEtat: false,
        niveau: 0, nb: 0, intrus: 0, ok: false, cols: null, murs: [{}, {}, {}]
      };
      N.boites.push(b); N.objets[b.id] = b;
      placerBoite(b);
      if (b.genre === 'trigger') N.declencheurs.push(b);
      if (b.genre === 'trapdoor') N.recepteurs.push(b);
    });
    (def.trappes || []).forEach(function (d, k) {
      var t = {
        type: 'jeu', genre: 'trapdoor', id: d.id || ('trappe-' + (k + 1)), def: d,
        apparence: d.apparence || 'trappe', actifInitial: d.closed !== false && d.actif !== false
      };
      t.actif = t.actifInitial;
      t.ouverte = !t.actif;
      t.ouvrir = function () {
        t.actif = false; t.ouverte = true;
        if (t.el) t.el.classList.add('pingu-inactif');
      };
      t.fermer = function () {
        t.actif = t.actifInitial; t.ouverte = !t.actif;
        if (t.el) t.el.classList.remove('pingu-inactif');
      };
      N.trappes.push(t); N.solides.push(t); N.objets[t.id] = t;
      placerSolideJeu(t);
    });
    (def.solides || []).forEach(function (d, k) {
      var s = { type: 'jeu', id: d.id || ('solide-' + (k + 1)), def: d, apparence: d.apparence || 'bloc', actifInitial: d.actif !== false };
      s.actif = s.actifInitial;
      N.solides.push(s); N.objets[s.id] = s;
      placerSolideJeu(s);
    });

    // e) Éléments du site.
    detecterElementsSite();
    // Liaison explicite des conteneurs spécialisés aux objets Trapdoor.
    N.declencheurs.concat(N.recepteurs).forEach(function (b) {
      if (!b.trapdoorId) { avert('conteneur « ' + b.id + ' » sans trapdoorId'); return; }
      b.trapdoor = N.objets[b.trapdoorId];
      if (!b.trapdoor || b.trapdoor.genre !== 'trapdoor') avert('trappe inconnue « ' + b.trapdoorId + ' » pour le conteneur « ' + b.id + ' »');
    });
    initialiserReperes();
  }

  function placerBoite(b) {
    var r = b.elementAncre ? rectDoc(b.elementAncre) : resoudreRect(b.def, 160, 200), e = b.e;
    b.x = r.x; b.y = r.y; b.w = r.w; b.h = r.h;
    b.murs[0] = { x: r.x, y: r.y, w: e, h: r.h };                 // paroi gauche
    b.murs[1] = { x: r.x + r.w - e, y: r.y, w: e, h: r.h };       // paroi droite
    b.murs[2] = { x: r.x, y: r.y + r.h - e, w: r.w, h: e };       // fond
    b.ix = r.x + e; b.iw = r.w - 2 * e; b.iy = r.y; b.ih = r.h - e; b.fond = r.y + r.h - e;
    b.min = hauteurNiveau(b.def.min, b.ih, b.ih * 0.3);
    b.max = hauteurNiveau(b.def.max, b.ih, b.ih * 0.8);
  }
  function placerSolideJeu(s) {
    if (s.elementAncre) {
      var ancre = rectDoc(s.elementAncre), hTrappe = s.hauteurTrappe;
      s.x = ancre.x; s.y = ancre.y - hTrappe; s.w = ancre.w; s.h = hTrappe;
      return;
    }
    var r = resoudreRect(s.def, 120, 14);
    s.x = r.x; s.y = r.y; s.w = r.w; s.h = r.h;
  }
  // Recalcule la place des objets du jeu (images chargées, fenêtre redimensionnée…).
  function replacerObjetsJeu() {
    J.monde = { w: docLargeur(), h: docHauteur() };
    N.boites.forEach(placerBoite);
    N.solides.forEach(function (s) { if (s.type === 'jeu') placerSolideJeu(s); });
  }

  function detecterRecipients() {
    $$('.recipient').forEach(function (el) {
      if (el.closest('.pingu-scene')) return;
      if (!el.id) { avert('élément .recipient sans id : ajoutez un id pour créer son récipient'); return; }
      if (N.objets[el.id]) { avert('id de récipient déjà utilisé : ' + el.id); return; }
      var couleurs = Array.prototype.filter.call(el.classList, function (nom) {
        return Object.prototype.hasOwnProperty.call(PAL.index, nom);
      });
      if (couleurs.length !== 1) {
        avert('élément .recipient #' + el.id + ' : ajoutez exactement une classe de couleur (ex. .bleu)');
        return;
      }
      var couleur = couleurs[0], avecTrappe = el.classList.contains('trappe');
      var onfull = el.getAttribute('onfull'), callback = onfull && onfull.match(/^\s*([A-Za-z_$][\w$]*)\s*\(\s*\)\s*;?\s*$/);
      if (onfull && !callback) avert('onfull invalide sur le récipient #' + el.id + ' : utilisez nomDeFonction()');
      var ancienneCouleurRecipient = el.style.getPropertyValue('--pingu-recipient-couleur');
      var anciennePrioriteRecipient = el.style.getPropertyPriority('--pingu-recipient-couleur');
      el.style.setProperty('--pingu-recipient-couleur', PAL.valeurs[PAL.index[couleur]]);
      N.modifs.push(function () {
        if (ancienneCouleurRecipient) el.style.setProperty('--pingu-recipient-couleur', ancienneCouleurRecipient, anciennePrioriteRecipient);
        else el.style.removeProperty('--pingu-recipient-couleur');
      });
      marquer(el, 'pingu-recipient');
      var b = {
        type: 'boite', genre: avecTrappe ? 'trapdoor' : 'boite', id: el.id,
        def: {
          min: el.getAttribute('data-min'), max: el.getAttribute('data-max'),
          intrusMax: el.getAttribute('data-intrus-max'), epaisseur: el.getAttribute('data-epaisseur')
        },
        couleur: PAL.index[couleur], e: nombre(el.getAttribute('data-epaisseur'), CONFIG.boites.epaisseurParoi),
        intrusMax: nombre(el.getAttribute('data-intrus-max'), CONFIG.boites.intrusMax),
        trapdoorId: avecTrappe ? 'trappe-' + el.id : null, declencheurEtat: false,
        niveau: 0, nb: 0, intrus: 0, ok: false, cols: null, murs: [{}, {}, {}], elementAncre: el,
        onfullName: callback ? callback[1] : null, onfullCalled: false
      };
      placerBoite(b);
      N.boites.push(b); N.objets[b.id] = b;
      if (avecTrappe) N.recepteurs.push(b);
      definirAttribut(el, 'data-pingu-recipient-id', b.id);
    });
  }

  function detecterElementsSite() {
    var def = N.def;
    detecterRecipients();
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
    // Une classe .trappe crée une trappe de la largeur de l'élément, juste au-dessus.
    $$('.trappe').forEach(function (el) {
      if (el.closest('.pingu-scene')) return;
      if (!el.id) { avert('élément .trappe sans id : ajoutez un id pour créer sa trappe'); return; }
      var id = 'trappe-' + el.id;
      if (N.objets[id]) { avert('id de trappe déjà utilisé : ' + id); return; }
      var t = {
        type: 'jeu', genre: 'trapdoor', id: id, def: {}, apparence: 'trappe',
        actifInitial: true, actif: true, ouverte: false, elementAncre: el, hauteurTrappe: 14
      };
      t.ouvrir = function () { t.actif = false; t.ouverte = true; };
      t.fermer = function () { t.actif = true; t.ouverte = false; };
      placerSolideJeu(t);
      N.trappes.push(t); N.solides.push(t); N.objets[id] = t;
      definirAttribut(el, 'data-pingu-trappe-id', id);
    });
    // Le bouton est optionnel ; la classe permet un démarrage souris même si le site n'en fournit pas.
    J.boutonCommencer = $1(CONFIG.boutonCommencer);
    if (!J.boutonCommencer) {
      J.boutonCommencer = document.createElement('button');
      J.boutonCommencer.type = 'button';
      J.boutonCommencer.textContent = '▶ Commencer';
      J.boutonCommencer.className = 'bouton-commencer';
      document.body.appendChild(J.boutonCommencer);
      N.modifs.push(function () { if (J.boutonCommencer && J.boutonCommencer.parentNode) J.boutonCommencer.parentNode.removeChild(J.boutonCommencer); });
    }
    marquer(J.boutonCommencer, 'pingu-commencer');
    J.rectCommencer = rectDoc(J.boutonCommencer);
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
    N.boites.forEach(function (b) {
      if (!b.elementAncre) return;
      var x = b.x, y = b.y, w = b.w, h = b.h;
      placerBoite(b);
      if (Math.abs(x - b.x) > 0.5 || Math.abs(y - b.y) > 0.5 ||
          Math.abs(w - b.w) > 0.5 || Math.abs(h - b.h) > 0.5) changeSolide = true;
    });
    N.solides.forEach(function (s) { if (s.type === 'site' && majRect(s, rectDoc(s.el))) changeSolide = true; });
    N.poussables.forEach(function (p) { majRect(p, rectDoc(p.el)); });
    N.zones.forEach(function (z) { majRect(z, rectDoc(z.el)); });
    N.boutonsPeinture.forEach(function (b) { majRect(b, rectDoc(b.el)); });
    N.interactifs.forEach(function (it) { majRect(it, rectDoc(it.el)); });
    if (J.boutonCommencer) J.rectCommencer = rectDoc(J.boutonCommencer);
    N.trappes.forEach(function (t) {
      if (t.elementAncre && majRect(t, rectTrappeElement(t))) changeSolide = true;
    });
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
  function rectTrappeElement(t) {
    var r = rectDoc(t.elementAncre);
    return { x: r.x, y: r.y - t.hauteurTrappe, w: r.w, h: t.hauteurTrappe };
  }
  function majRect(o, r) {
    var change = Math.abs((o.x || 0) - r.x) > 0.5 || Math.abs((o.y || 0) - r.y) > 0.5 || Math.abs((o.w || 0) - r.w) > 0.5 || Math.abs((o.h || 0) - r.h) > 0.5;
    o.x = r.x; o.y = r.y; o.w = r.w; o.h = r.h;
    return change;
  }
