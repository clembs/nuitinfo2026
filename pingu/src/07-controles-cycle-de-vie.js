/** @file Commandes, chargement des niveaux, boucle et API publique. */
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

  /**
   * Lance un niveau fourni ou retrouvé par identifiant.
   * @param {string|Object} id Identifiant du niveau ou définition de niveau.
   */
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
      ecouter(document, 'click', function (e) {
        if (e.detail && J.boutonCommencer && (e.target === J.boutonCommencer || J.boutonCommencer.contains(e.target))) demarrerPartie();
      }, true);
    }
    if (!J.raf) { J.tPrec = 0; J.raf = requestAnimationFrame(boucle); }
    if (CONFIG.aideAuDemarrage && !stockageLire('aide-vue')) { stockageEcrire('aide-vue', true); basculerAide(); }
  }

  /** Réinitialise les objets, ressources, lettres et commandes du niveau courant. */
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
    N.trappes.forEach(function (t) { t.fermer(); });
    N.declencheurs.forEach(function (b) { b.declencheurEtat = false; });
    Phys.vent = 0; Phys.ventZone = null; N.ventZone = null; Phys.echelleGravite = 1;
    N.interactifs.forEach(function (it) {
      it.etat = false; it.el.classList.remove('pingu-enfonce');
      if (it.type === 'details') { it.el.open = it.ouvertInitial; it.etat = it.el.open; }
      if (it.type === 'reglage') { it.el.value = it.valeurInitiale; it.valeurJeu = it.el.value; }
      appliquerEffet(it);
    });
    N.boutonsPeinture.forEach(function (bp) { bp.restantes = bp.utilisations; bp.el.classList.remove('pingu-epuise'); });
    N.boites.forEach(function (b) { b.onfullCalled = false; });
    replacerLettres();
    replacerObjetsJeu();
    mesurerSite();
    placerPingouinDepart();
    PG.ecran = false; PG.vue = 'dessus'; PG.echelle = 1; PG.opacite = 1; PG.sens = 1; PG.angle = PG.angleCible = 0;
    if (N.couleursCrayons.indexOf(PG.couleur) < 0) PG.couleur = N.couleursCrayons.length ? N.couleursCrayons[0] : -1;
    document.documentElement.classList.add('pingu-phase-preparation');
    J.hudSale = true;
  }

  /** Démarre la simulation après le contact de Pingu avec le bouton prévu. */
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
    var transformationSite = recalerParReperes();
    if (L.extraites && L.n) transformationSite = recalerLettres();
    recalerPingouinEtTraits(transformationSite);
    var largeurMonde = J.monde.w, hauteurMonde = J.monde.h;
    replacerObjetsJeu();
    if (J.phase !== 'preparation') {
      J.monde.w = Math.max(largeurMonde, J.monde.w);
      J.monde.h = Math.max(hauteurMonde, J.monde.h);
      physReveillerTout();
    }
    if (L.extraites) physDimensionner(J.monde.w, J.monde.h);
  }

  function physiqueImage(dt) {
    if (!L.extraites || !L.n) return;
    J.accu += dt;
    var pas = 1 / 60, n = 0;
    while (J.accu >= pas && n < 3) { physPas(pas); J.accu -= pas; n++; }
    if (n === 3) J.accu = 0;
    physRetirerLettresHorsZone();
  }

  /**
   * Exécute une image du jeu et planifie la suivante.
   * @param {number} t Horodatage de l'image fourni par requestAnimationFrame.
   */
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
      teleporter: function (x, y) { PG.x = x; PG.y = y; },
      // Ouvre ou ferme une trappe générée depuis la classe .trappe.
      ouvrirTrappe: function (id) {
        var trappe = N && N.objets[String(id).replace(/^@/, '')];
        if (!trappe || trappe.genre !== 'trapdoor') { avert('trappe introuvable : ' + id); return false; }
        trappe.ouvrir();
        physReveillerTout();
        return true;
      },
      fermerTrappe: function (id) {
        var trappe = N && N.objets[String(id).replace(/^@/, '')];
        if (!trappe || trappe.genre !== 'trapdoor') { avert('trappe introuvable : ' + id); return false; }
        trappe.fermer();
        physReveillerTout();
        return true;
      }
    }
  };

  /** Lit la configuration et charge le niveau initial lorsque la page est prête. */
  function init() {
    lireAttributs();
    chargerNiveaux(function () {
      var aucunNiveauDeclare = !CONFIG.niveau && !listeNiveaux().length;
      if (CONFIG.niveau === 'auto' || (aucunNiveauDeclare && $$('.recipient').length)) {
        var def = creerNiveauArticleAutomatique();
        if (!def) return;
        listeNiveaux().push(def);
        CONFIG.niveau = def.id;
      }
      if (CONFIG.auto) lancer(CONFIG.niveau);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
