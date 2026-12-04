/* ---------- fonctionnement interne : coupe animée ---------- */
const intComp = [
 {n:1,nom:'Couronne de ventilateurs',role:"Aspire l'air urbain au sommet du tronc.",txt:"Quatre ventilateurs à pales courbes créent la dépression qui fait entrer l'air. Leur vitesse est proportionnelle aux PM2.5 mesurés ; au-dessus du seuil de 50 µg/m³, ils passent au maximum.",d:['120 m³/h','débit maximal']},
 {n:2,nom:'Pré-filtre',role:'Retient les grosses poussières et les pollens.',txt:"Un maillage lavable arrête les particules de plus de 10 µm avant qu'elles n'encrassent les filtres fins. Il se nettoie à l'eau et prolonge la vie du filtre HEPA.",d:['> 10 µm','taille retenue']},
 {n:3,nom:'Filtre électrostatique + HEPA',role:'Capte les PM2.5 et PM10.',txt:"Une grille ionise les particules, qui se chargent électriquement et se collent aux plaques. Les fibres HEPA retiennent ensuite les plus fines par interception et diffusion.",d:['99,95 %','à 0,3 µm (HEPA)']},
 {n:4,nom:'Photobioréacteur à microalgues',role:"Absorbe le CO₂ et rejette de l'oxygène.",txt:"Des chlorelles en suspension, éclairées, font la photosynthèse : elles fixent le CO₂ de l'air qui bulle dans le liquide et produisent de l'oxygène. La biomasse est récoltée régulièrement.",d:['≈ 8 g/h','CO₂ capté à pleine vitesse']},
 {n:5,nom:"Réservoir d'eau et nutriments + pompe",role:"Alimente les microalgues en eau de pluie.",txt:"L'eau de pluie récupérée sur le feuillage est stockée avec des nutriments. Une petite pompe la fait circuler dans le photobioréacteur pour renouveler le milieu de culture.",d:['40 L','de réserve, environ 3 semaines']},
 {n:6,nom:'Feuilles photovoltaïques',role:"Fournissent l'énergie : l'arbre est autonome.",txt:"Des feuilles recouvertes de cellules souples captent la lumière et chargent une batterie. Elle alimente ventilateurs, pompe, capteurs et éclairage des algues.",d:['≈ 180 W','en crête, plein soleil']},
 {n:7,nom:'Capteurs PM2.5 et CO₂',role:"Mesurent l'air à l'entrée et à la sortie.",txt:"Le capteur de particules utilise la diffusion laser : chaque particule diffuse la lumière, l'intensité donne sa taille. Le capteur de CO₂ est de type NDIR (absorption infrarouge). L'écart entrée-sortie donne le rendement.",d:['± 10 %','précision typique du capteur laser']},
 {n:8,nom:'Unité de contrôle IoT + écrans',role:"Pilote l'arbre, affiche les mesures, alerte.",txt:"Un microcontrôleur lit les capteurs, règle les ventilateurs et publie les mesures sur les écrans et sur le réseau. Au-dessus de 50 µg/m³ de PM2.5, il force les ventilateurs au maximum et envoie une alerte à la mairie.",d:['50 µg/m³',"seuil d'alerte"]},
 {n:9,nom:"Sorties d'air propre",role:"Rejettent l'air épuré dans le feuillage.",txt:"L'air filtré et débarrassé de son CO₂ sort par des grilles au milieu des branches, à faible vitesse. Il se mêle à l'air ambiant sans courant désagréable pour les passants.",d:['< 1 m/s','vitesse de sortie']},
 {n:10,nom:'Tiroir de recyclage des particules',role:'Recueille les particules collectées.',txt:"Les particules décrochées des filtres tombent par un conduit latéral jusqu'au tiroir. Elles sont ensuite collectées puis valorisées en matériaux, par exemple des pigments ou des charges pour béton.",d:['≈ 25 g/jour','en air très pollué']}
];
let intOuvert = false, intRaf = 0, intPoll = 0, intFrPoll = 0, intFr = 0, intT = 0, intOpener = null, intSel = 0, intAlerteOn = false;
let intVit = 0.3, intPass = 0.08, intAcc = 0, intAng = 0, intNiv = 0, intReduit = false, intPool = null, intBodyOv = '';
const intNS = 'http://www.w3.org/2000/svg';

function intClamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function intChoisir(n, focus) {
  intSel = n;
  const c = intComp[n - 1], f = $('interneFiche');
  f.textContent = '';
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = txt; f.appendChild(e); return e; };
  mk('span', 'i-num', '( ' + String(n).padStart(2, '0') + ' )');
  mk('h3', '', c.nom);
  mk('p', 'i-role', c.role);
  mk('p', '', c.txt);
  const p = mk('p', 'i-chiffre', ''); const b = document.createElement('b'); b.textContent = c.d[0]; p.appendChild(b); p.appendChild(document.createTextNode(c.d[1]));
  document.querySelectorAll('#interne .hs').forEach(g => g.classList.toggle('actif', +g.dataset.n === n));
  document.querySelectorAll('#interneListe button').forEach(bt => bt.setAttribute('aria-pressed', String(+bt.dataset.n === n)));
  if (focus) { const bt = document.querySelector('#interneListe button[data-n="' + n + '"]'); if (bt) bt.focus(); }
}

function intConstruire() {
  const ul = $('interneListe');
  if (ul.children.length) return;
  intComp.forEach(c => {
    const li = document.createElement('li'), bt = document.createElement('button');
    bt.type = 'button'; bt.dataset.n = c.n; bt.setAttribute('aria-pressed', 'false');
    const nb = document.createElement('b'); nb.textContent = String(c.n).padStart(2, '0');
    const sp = document.createElement('span'); sp.textContent = c.nom;
    bt.appendChild(nb); bt.appendChild(sp);
    bt.addEventListener('click', () => intChoisir(c.n));
    bt.addEventListener('focus', () => intChoisir(c.n));
    bt.addEventListener('keydown', e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      intChoisir(((c.n - 1 + d + 10) % 10) + 1, true);
    });
    li.appendChild(bt); ul.appendChild(li);
  });
  document.querySelectorAll('#interne .hs').forEach(g => {
    g.addEventListener('mouseenter', () => intChoisir(+g.dataset.n));
    g.addEventListener('click', () => intChoisir(+g.dataset.n));
  });
  const grp = $('intPart');
  intPool = [];
  for (let i = 0; i < 90; i++) {
    const el = document.createElementNS(intNS, 'circle');
    el.setAttribute('r', 0); grp.appendChild(el);
    intPool.push({ el, a: 0, s: 'off', x: 0, y: 0, ph: 0, r: 3, c: '#777' });
  }
}

function intLire() {
  const e = (window.etatAir && window.etatAir()) || { pm: 0, co2: 420, secu: false, seuil: 50 };
  const pm = Math.max(0, +e.pm || 0), co2 = +e.co2 || 420, seuil = +e.seuil || 50;
  const alerte = pm > seuil;
  const secu = !!e.secu || alerte;
  const vit = secu ? 100 : Math.round(intClamp(25 + (pm / seuil) * 60, 25, 100));
  const out = pm > 0 ? Math.min(pm, Math.max(2, pm * 0.08)) : 0;
  const rend = pm > 0 ? Math.max(0, (1 - out / pm) * 100) : 0;
  // 120 m3/h max x CO2 (ppm vers g/m3 : 1,96e-3) x 8 % de captation
  const gh = 120 * (vit / 100) * co2 * 1.96e-3 * 0.08;
  intVit = vit / 100;
  intPass = pm > 0 ? out / pm : 0.08;
  $('intPmIn').textContent = pm.toFixed(0);
  $('intPmOut').textContent = out.toFixed(1);
  $('intCo2').textContent = gh.toFixed(1);
  $('intVit').textContent = vit;
  $('intRend').textContent = rend.toFixed(0);
  $('interneLive').classList.toggle('alerte', alerte);
  if (alerte !== intAlerteOn) {
    intAlerteOn = alerte;
    $('interneAlerte').textContent = alerte ? 'Alerte : PM2.5 au-dessus de ' + seuil + ' µg/m³, ventilateurs au maximum.' : '';
  }
}

function intNaitre() {
  const p = intPool.find(q => q.s === 'off');
  if (!p) return;
  p.s = 'in'; p.x = 225 + Math.random() * 190; p.y = 18 + Math.random() * 30; p.a = 0.9; p.ph = Math.random() * 6;
  p.r = 2 + Math.random() * 2.2; p.c = Math.random() < 0.5 ? '#8b6b4a' : '#7a7a7a'; p.p1 = p.p2 = false;
}

function intBoucle(t) {
  intRaf = requestAnimationFrame(intBoucle);
  const dt = Math.min(0.05, (t - intT) / 1000 || 0.016); intT = t;
  intAng = (intAng + dt * (40 + 760 * intVit)) % 360;
  document.querySelectorAll('#interne .intR').forEach((g, i) => g.setAttribute('transform', 'rotate(' + (i % 2 ? -intAng : intAng) + ')'));
  intAcc += dt * (3 + 22 * intVit);
  while (intAcc >= 1) { intAcc--; intNaitre(); }
  const v = 40 + 100 * intVit, pf = intClamp(1 - intPass / 0.75, 0, 1);
  for (const p of intPool) {
    if (p.s === 'off') continue;
    if (p.s === 'in') {
      p.y += v * dt; p.x += Math.sin((p.ph += dt * 5)) * 6 * dt;
      if (p.y >= 165 && !p.p1) { p.p1 = true; if (Math.random() < 0.25) p.s = 'drop'; }
      if (p.s === 'in' && p.y >= 225 && !p.p2) { p.p2 = true; if (Math.random() < pf) p.s = 'drop'; }
      if (p.s === 'in' && p.y >= 272) { p.s = 'gas'; p.c = '#6b8fa8'; p.r = 4.5; }
    } else if (p.s === 'drop') {
      if (p.x > 207) p.x = Math.max(207, p.x - 160 * dt); else p.y += 120 * dt;
      if (p.y >= 600) { p.s = 'off'; intNiv = Math.min(60, intNiv + 0.25); }
    } else if (p.s === 'gas') {
      p.y += v * 0.6 * dt; p.x = intClamp(p.x + Math.sin((p.ph += dt * 4)) * 14 * dt, 252, 388);
      if (p.y >= 360) p.c = '#4f9a3d';
      if (p.y >= 440) { p.s = 'clean'; p.c = '#7fd1c7'; p.r = 3.5; }
    } else {
      p.y += (465 - p.y) * 3 * dt; p.x += 90 * dt;
      if (p.x > 448) { p.y -= 18 * dt; p.a -= 0.7 * dt; }
      if (p.a <= 0) p.s = 'off';
    }
    if (p.s === 'off') p.el.setAttribute('r', 0);
    else { p.el.setAttribute('cx', p.x.toFixed(1)); p.el.setAttribute('cy', p.y.toFixed(1)); p.el.setAttribute('r', p.r); p.el.setAttribute('fill', p.c); p.el.setAttribute('opacity', p.a.toFixed(2)); }
  }
  const nv = $('intNiveau'); nv.setAttribute('height', intNiv.toFixed(1)); nv.setAttribute('y', (640 - intNiv).toFixed(1));
}

function intFrise() {
  document.querySelectorAll('#interneFrise li').forEach((e, i) => e.classList.toggle('on', intReduit || i === intFr % 5));
  intFr++;
}

function intPiege(e) {
  if (e.key === 'Escape') { e.preventDefault(); fermerInterne(); return; }
  if (e.key !== 'Tab') return;
  const s = $('interne');
  const f = [...s.querySelectorAll('button,[href],[tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null);
  if (!f.length) return;
  const a = f[0], z = f[f.length - 1], cur = document.activeElement;
  if (!s.contains(cur)) { e.preventDefault(); a.focus(); }
  else if (e.shiftKey && cur === a) { e.preventDefault(); z.focus(); }
  else if (!e.shiftKey && cur === z) { e.preventDefault(); a.focus(); }
}

function ouvrirInterne() {
  if (intOuvert) return;
  intOuvert = true;
  const s = $('interne');
  intOpener = document.activeElement;
  intReduit = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  intConstruire();
  s.classList.toggle('statique', intReduit);
  s.hidden = false;
  intBodyOv = document.body.style.overflow; document.body.style.overflow = 'hidden';
  intAlerteOn = false; $('interneAlerte').textContent = '';
  intChoisir(intSel || 1);
  intLire(); intFr = 0; intFrise();
  intPoll = setInterval(intLire, 500);
  if (!intReduit) {
    intFrPoll = setInterval(intFrise, 1400);
    intT = performance.now(); intRaf = requestAnimationFrame(intBoucle);
    gsap.killTweensOf(s);
    gsap.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.35 });
    gsap.from('#interne .i-tete > div > *, #interne .i-intro', { y: 22, opacity: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out', clearProps: 'all' });
  }
  document.addEventListener('keydown', intPiege);
  s.querySelector('.i-x').focus();
}

function fermerInterne() {
  if (!intOuvert) return;
  intOuvert = false;
  cancelAnimationFrame(intRaf); clearInterval(intPoll); clearInterval(intFrPoll);
  document.removeEventListener('keydown', intPiege);
  document.body.style.overflow = intBodyOv;
  const s = $('interne');
  const fin = () => { if (!intOuvert) s.hidden = true; };
  if (intReduit) fin(); else { gsap.killTweensOf(s); gsap.to(s, { opacity: 0, duration: 0.25, onComplete: fin }); }
  if (intOpener && intOpener.focus) intOpener.focus();
}

$('interneBtn').addEventListener('click', ouvrirInterne);
document.querySelectorAll('#interne [data-ferme]').forEach(b => b.addEventListener('click', fermerInterne));

