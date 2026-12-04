/** @file Évaluation du repos des lettres, des objectifs et du score. */
  /* ==========================================================================
     ==== 10. RÈGLES : REPOS, VICTOIRE, DÉFAITE, NOTATION
     ========================================================================== */
     function declencherOnFull(b) {
       if (!b.onfullName || b.onfullCalled) return;
       b.onfullCalled = true;
       var callback = window[b.onfullName];
       if (typeof callback !== 'function') {
         avert('fonction onfull introuvable : ' + b.onfullName + '()');
         return;
       }
       try { callback.call(b.elementAncre, b.id); }
       catch (e) { avert('erreur dans onfull de #' + b.id + ' : ' + (e && e.stack || e)); }
     }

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
      var etaitPlein = b.ok;
      var s = 0;
      for (var c = 0; c < b.cols.length; c++) s += Math.min(b.cols[c], b.ih);
      b.niveau = s / b.cols.length;
      b.ok = b.nb > 0 && b.niveau >= b.min && b.niveau <= b.max && b.intrus <= b.intrusMax;
      if (J.phase === 'chute' && b.ok && !etaitPlein) declencherOnFull(b);
    });
  }

  /**
   * Met à jour le niveau des boîtes et déclenche la victoire ou la défaite au repos.
   * @param {number} dt Durée de l'image en secondes.
   */
  function majRegles(dt) {
    mesurerBoites();
    majDeclencheursTrappes();
    if (J.phase !== 'chute') return;
    J.tChute += dt;
    var lettresActives = 0;
    for (var i = 0; i < Phys.n; i++) if (Phys.actif[i]) lettresActives++;
    if (!lettresActives && J.evaluationArmee) {
      J.evaluationArmee = false;
      if (N.boites.length && N.boites.every(function (b) { return b.ok; })) victoire();
      else proposerDefaite();
      return;
    }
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

  function majDeclencheursTrappes() {
    if (!N.declencheurs) return;
    N.declencheurs.forEach(function (b) {
      if (b.declencheurEtat || !b.trapdoor) return;
      if (b.nb <= 0 || b.niveau < b.min || b.niveau > b.max || b.intrus > b.intrusMax) return;
      b.declencheurEtat = true;
      b.trapdoor.ouvrir();
    });
  }
