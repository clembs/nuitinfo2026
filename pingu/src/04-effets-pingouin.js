  /** @file Effets de niveau, déplacements du pingouin, crayons et interactions. */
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

  /**
   * Met à jour le déplacement, les interactions et le crayon de Pingu.
   * @param {number} dt Durée de l'image en secondes.
   */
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
    if (CONFIG.interactionsPingu && J.phase === 'preparation' && J.rectCommencer &&
        chevauche(rectPingouin(), J.rectCommencer)) demarrerPartie();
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

  function recalerPingouinEtTraits(transformation) {
    if (!N || (transformation.x === 1 && transformation.y === 1 && !transformation.tx && !transformation.ty)) return;
    function appliquer(p) {
      p.x = transformation.x * p.x + transformation.tx;
      p.y = transformation.y * p.y + transformation.ty;
    }
    if (!PG.ecran) appliquer(PG);
    N.traits.forEach(function (t) {
      t.pts.forEach(appliquer);
    });
    physViderSegments();
    N.traits.forEach(function (t) {
      for (var i = 1; i < t.pts.length; i++) {
        var a = t.pts[i - 1], b = t.pts[i];
        physAjouterSegment({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, r: CONFIG.traits.epaisseur / 2, c: t.c });
      }
    });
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
    if (!CONFIG.interactionsPingu) return null;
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
