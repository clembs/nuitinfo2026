  /** @file Simulation physique des lettres, collisions et gestion du sommeil. */
  /* ==========================================================================
     ==== 3. MOTEUR PHYSIQUE DES LETTRES
     Chaque lettre est un disque. Intégration de Verlet + projection des
     contacts (méthode « position-based »), en plusieurs sous-pas.
     - lettres ↔ lettres de même couleur : grille spatiale (tri par comptage) ;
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

  /** Réalloue les tableaux typés utilisés pour stocker les lettres physiques. */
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

  /** Ajuste la grille spatiale aux dimensions du document. */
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
    var physique = Phys;
    var nombreLettres = physique.n;
    var tailleCellule = physique.gc;
    var nombreColonnes = physique.gnx, nombreRangees = physique.gny;
    var nombreCellules = nombreColonnes * nombreRangees;
    var debutCellules = physique.gDebut, curseurCellules = physique.gCurseur;
    var celluleParLettre = physique.gCellule, ordreLettres = physique.gItems;
    var positionX = physique.x, positionY = physique.y, lettresActives = physique.actif;
    debutCellules.fill(0);
    for (var indiceLettre = 0; indiceLettre < nombreLettres; indiceLettre++) {
      if (!lettresActives[indiceLettre]) { celluleParLettre[indiceLettre] = -1; continue; }
      var colonne = (positionX[indiceLettre] / tailleCellule) | 0;
      var rangee = (positionY[indiceLettre] / tailleCellule) | 0;
      if (colonne < 0) colonne = 0; else if (colonne >= nombreColonnes) colonne = nombreColonnes - 1;
      if (rangee < 0) rangee = 0; else if (rangee >= nombreRangees) rangee = nombreRangees - 1;
      var indiceCellule = rangee * nombreColonnes + colonne;
      celluleParLettre[indiceLettre] = indiceCellule;
      debutCellules[indiceCellule + 1]++;
    }
    for (var indiceCellule = 0; indiceCellule < nombreCellules; indiceCellule++) {
      debutCellules[indiceCellule + 1] += debutCellules[indiceCellule];
    }
    curseurCellules.set(debutCellules.subarray(0, nombreCellules));
    for (indiceLettre = 0; indiceLettre < nombreLettres; indiceLettre++) {
      var celluleLettre = celluleParLettre[indiceLettre];
      if (celluleLettre >= 0) ordreLettres[curseurCellules[celluleLettre]++] = indiceLettre;
    }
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
            if (j <= i || P.coul[i] !== P.coul[j]) continue;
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

  /**
   * Simule les lettres pendant une image, avec plusieurs sous-pas pour stabiliser les contacts.
   * @param {number} dt Durée de l'image en secondes.
   */
  function physPas(dt) {
    var physique = Phys;
    var reglages = CONFIG.physique;
    var nombreSousPas = Math.max(1, reglages.sousPas | 0);
    var dureeSousPas = dt / nombreSousPas;
    var dureeSousPasCarree = dureeSousPas * dureeSousPas;
    var nombreLettres = physique.n;
    var positionX = physique.x, positionY = physique.y;
    var positionPrecedenteX = physique.px, positionPrecedenteY = physique.py;
    var lettresActives = physique.actif, lettresEndormies = physique.dort;
    var tempsCalme = physique.calme, couleursLettres = physique.coul;
    var amortissement = reglages.amortissement;
    var accelerationGravite = physique.gravite * physique.echelleGravite * dureeSousPasCarree;
    var accelerationVent = physique.vent * dureeSousPasCarree;
    var zoneVent = physique.ventZone;
    var vitesseMaximale = reglages.vitesseMax * dureeSousPas;
    var vitesseMaximaleCarree = vitesseMaximale * vitesseMaximale;
    var distanceSommeilMaximale = reglages.seuilSommeil * reglages.dureeSommeil;
    distanceSommeilMaximale *= distanceSommeilMaximale;
    var pointRepereX = physique.ax, pointRepereY = physique.ay;
    var vitesseReveilCarree = reglages.seuilReveil * dureeSousPas;
    vitesseReveilCarree *= vitesseReveilCarree;
    var sousPasAvantSommeil = Math.max(1, Math.round(reglages.dureeSommeil / dureeSousPas));
    var vitesseSeparationMaximale = reglages.vitesseSeparation * dureeSousPas;
    var zonesPeinture = physique.zones;
    var nombreZones = zonesPeinture.length;
    var indiceLettre, sousPas;

    for (sousPas = 0; sousPas < nombreSousPas; sousPas++) {
      // 1. Intégration de Verlet (gravité, vent, vitesse bornée)
      for (indiceLettre = 0; indiceLettre < nombreLettres; indiceLettre++) {
        if (!lettresActives[indiceLettre] || lettresEndormies[indiceLettre]) continue;
        var vitesseX = (positionX[indiceLettre] - positionPrecedenteX[indiceLettre]) * amortissement;
        var vitesseY = (positionY[indiceLettre] - positionPrecedenteY[indiceLettre]) * amortissement;
        positionPrecedenteX[indiceLettre] = positionX[indiceLettre];
        positionPrecedenteY[indiceLettre] = positionY[indiceLettre];
        vitesseY += accelerationGravite;
        if (accelerationVent !== 0 && (!zoneVent ||
          (positionX[indiceLettre] >= zoneVent.x && positionX[indiceLettre] <= zoneVent.x + zoneVent.w &&
           positionY[indiceLettre] >= zoneVent.y && positionY[indiceLettre] <= zoneVent.y + zoneVent.h))) {
          vitesseX += accelerationVent;
        }
        var vitesseCarree = vitesseX * vitesseX + vitesseY * vitesseY;
        if (vitesseCarree > vitesseMaximaleCarree) {
          var facteurVitesse = vitesseMaximale / Math.sqrt(vitesseCarree);
          vitesseX *= facteurVitesse;
          vitesseY *= facteurVitesse;
        }
        positionX[indiceLettre] += vitesseX;
        positionY[indiceLettre] += vitesseY;
      }
      // 2. Contacts
      physGrille();
      for (var iterationContact = 0; iterationContact < reglages.iterations; iterationContact++) {
        physContactsLettres(vitesseReveilCarree, vitesseSeparationMaximale);
        physContactsDecor(vitesseSeparationMaximale);
      }
      // 3. Zones de repeinture, puis sommeil
      for (indiceLettre = 0; indiceLettre < nombreLettres; indiceLettre++) {
        if (!lettresActives[indiceLettre] || lettresEndormies[indiceLettre]) continue;
        for (var indiceZone = 0; indiceZone < nombreZones; indiceZone++) {
          var zone = zonesPeinture[indiceZone];
          if (couleursLettres[indiceLettre] !== zone.c &&
            positionX[indiceLettre] >= zone.x && positionX[indiceLettre] <= zone.x + zone.w &&
            positionY[indiceLettre] >= zone.y && positionY[indiceLettre] <= zone.y + zone.h) {
            couleursLettres[indiceLettre] = zone.c;
          }
        }
        // Sommeil : si la lettre s'est peu éloignée de son point de repère pendant la durée
        // de sommeil, elle s'endort (même si elle tremble sur place).
        if (++tempsCalme[indiceLettre] >= sousPasAvantSommeil) {
          var ecartX = positionX[indiceLettre] - pointRepereX[indiceLettre];
          var ecartY = positionY[indiceLettre] - pointRepereY[indiceLettre];
          if (ecartX * ecartX + ecartY * ecartY < distanceSommeilMaximale) {
            lettresEndormies[indiceLettre] = 1;
            positionPrecedenteX[indiceLettre] = positionX[indiceLettre];
            positionPrecedenteY[indiceLettre] = positionY[indiceLettre];
          }
          pointRepereX[indiceLettre] = positionX[indiceLettre];
          pointRepereY[indiceLettre] = positionY[indiceLettre];
          tempsCalme[indiceLettre] = 0;
        }
      }
    }
    // Vitesse de la lettre la plus rapide (px/s) + rotation décorative des lettres qui roulent.
    var vitesseMaximaleObserveeCarree = 0;
    var indiceLettreLaPlusRapide = -1;
    var nombreLettresRapides = 0;
    var seuilReposCarre = CONFIG.repos.seuilVitesse * dureeSousPas;
    seuilReposCarre *= seuilReposCarre;
    for (indiceLettre = 0; indiceLettre < nombreLettres; indiceLettre++) {
      if (!lettresActives[indiceLettre] || lettresEndormies[indiceLettre]) continue;
      var deplacementX = positionX[indiceLettre] - positionPrecedenteX[indiceLettre];
      var deplacementY = positionY[indiceLettre] - positionPrecedenteY[indiceLettre];
      var deplacementCarre = deplacementX * deplacementX + deplacementY * deplacementY;
      if (deplacementCarre > vitesseMaximaleObserveeCarree) {
        vitesseMaximaleObserveeCarree = deplacementCarre;
        indiceLettreLaPlusRapide = indiceLettre;
      }
      if (deplacementCarre > seuilReposCarre) nombreLettresRapides++;
      physique.ang[indiceLettre] += deplacementX * nombreSousPas / physique.r[indiceLettre] * 0.6;
    }
    physique.vitesseMax = Math.sqrt(vitesseMaximaleObserveeCarree) / dureeSousPas;
    physique.iMax = indiceLettreLaPlusRapide;
    physique.nbRapides = nombreLettresRapides;
  }

  // Les lettres sorties de la zone de jeu sont perdues et ne doivent plus retarder le bilan.
  function physRetirerLettresHorsZone() {
    if (!N || !N.limiteChuteEl) return;
    var P = Phys, limite = rectDoc(N.limiteChuteEl), bas = limite.y + limite.h;
    for (var i = 0; i < P.n; i++) {
      if (!P.actif[i] || P.y[i] - P.r[i] <= bas) continue;
      P.actif[i] = 0;
      L.visible[i] = 0;
    }
  }

  function physReveillerTout() {
    for (var indiceLettre = 0; indiceLettre < Phys.n; indiceLettre++) {
      if (!Phys.actif[indiceLettre]) continue;
      Phys.dort[indiceLettre] = 0;
      Phys.calme[indiceLettre] = 0;
      Phys.ax[indiceLettre] = Phys.x[indiceLettre];
      Phys.ay[indiceLettre] = Phys.y[indiceLettre];
    }
  }
  function physReveillerRect(rectX, rectY, largeur, hauteur) {
    for (var indiceLettre = 0; indiceLettre < Phys.n; indiceLettre++) {
      var dansZone = Phys.x[indiceLettre] >= rectX && Phys.x[indiceLettre] <= rectX + largeur &&
        Phys.y[indiceLettre] >= rectY && Phys.y[indiceLettre] <= rectY + hauteur;
      if (!Phys.actif[indiceLettre] || !Phys.dort[indiceLettre] || !dansZone) continue;
      Phys.dort[indiceLettre] = 0;
      Phys.calme[indiceLettre] = 0;
      Phys.ax[indiceLettre] = Phys.x[indiceLettre];
      Phys.ay[indiceLettre] = Phys.y[indiceLettre];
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
