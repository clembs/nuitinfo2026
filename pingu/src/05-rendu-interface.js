  /** @file Rendu du canvas, scène, HUD, messages et panneaux de l'interface. */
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

  /**
   * Dessine le monde, les lettres, le pingouin et les effets visuels sur le canvas.
   * @param {number} dt Durée de l'image en secondes.
   */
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

  /** Crée les éléments DOM qui composent la scène du jeu. */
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
