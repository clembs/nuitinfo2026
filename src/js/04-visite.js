/* ---------- visite au scroll : Lenis lisse le défilement, GSAP déroule le trajet de caméra ---------- */
const reduit = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lookAt = VUE.tgt.clone();
const trajet = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
trajet.to(camera.position, { keyframes: { x: [VUE.pos.x, 0, 0, 0], y: [VUE.pos.y, 3.2, 5, 3.6], z: [VUE.pos.z, 19, 10, 9.2], easeEach: 'sine.inOut' }, duration: 1 }, 0)
      .to(lookAt, { keyframes: { y: [3, 3, 3.2], easeEach: 'sine.inOut' }, duration: 1 }, 0);
trajet.progress(0);

const entree = sel => { if (!reduit) gsap.from(sel, { opacity: 0, y: 24, duration: 0.7, ease: 'power2.out' }); };
const lenis = new Lenis({ lerp: reduit ? 1 : 0.08 });
history.scrollRestoration = 'manual'; lenis.scrollTo(0, { immediate: true }); scrollTo(0, 0);   // on arrive toujours en haut de la page
addEventListener('pageshow', e => { if (e.persisted) { lenis.scrollTo(0, { immediate: true }); scrollTo(0, 0); } });   // retour arrière du navigateur (cache)
let focus = false;                                       // « focus » = arrivé devant l'œuvre : cartel + mesures
const CHAP = [
  { p: 0,   t: 'Le <em>musée</em>',     tx: "Vingt ans de réussites de l'Humanité, de 2026 à 2046, réunies sous un même toit.", n: '20', l: "ans d'inventions" },
  { p: 1/3, t: 'Le <em>hall</em>',      tx: 'Une salle classique prolongée par une structure futuriste de verre et d’acier.', n: '2', l: 'époques, un seul bâtiment' },
  { p: 2/3, t: 'Sous le <em>dôme</em>', tx: 'Au centre, sur son socle, un arbre qui respire : il envoie ses mesures en direct.', n: '1', l: 'œuvre connectée' },
  { p: 1,   t: "L’<em>œuvre</em>",   tx: '', n: '', l: '' }
];
CHAP.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = '0' + (i + 1); b.setAttribute('aria-label', 'Chapitre ' + (i + 1)); b.onclick = () => aller(c.p); $('index').append(b); });
let chapActuel = -1;
function majChap(progress) {
  const i = progress < 1/6 ? 0 : progress < 0.5 ? 1 : progress < 0.83 ? 2 : 3;
  if (i === chapActuel) return; chapActuel = i;
  const c = CHAP[i];
  $('chapNum').textContent = '( 0' + (i + 1) + ' )'; $('pager').textContent = '0' + (i + 1) + '/0' + CHAP.length;
  $('chapTitre').innerHTML = c.t; $('chapTexte').textContent = c.tx; $('statN').textContent = c.n; $('statL').textContent = c.l;
  $('chap').style.display = i === 3 ? 'none' : '';
  [...$('index').children].forEach((b, k) => b.ariaCurrent = String(k === i));
  if (!reduit) gsap.fromTo(['#chapNum', '#chapTitre', '#chapTexte', '#stat', '#pager'], { opacity: 0, y: 40, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.9, stagger: 0.1, ease: 'expo.out', overwrite: true, clearProps: 'filter' });
}
lenis.on('scroll', ({ progress }) => {
  majChap(progress);
  $('progFill').style.transform = 'scaleX(' + progress + ')'; $('prog').setAttribute('aria-valuenow', Math.round(progress * 100));
  trajet.progress(progress);
  const f = focus ? progress > 0.9 : progress > 0.97;    // hystérésis pour éviter le clignotement
  if (f !== focus) { focus = f; $('retour').ariaCurrent = String(!f); $('menuOeuvre').ariaCurrent = String(f); document.body.classList.toggle('focus', f); if (f) { entree('#cartel'); entree('#donnees'); entree('#essayer'); } }
});
const aller = p => lenis.scrollTo(p * lenis.limit, { duration: reduit ? 0 : 2.2 });
$('repere').addEventListener('click', () => aller(1));
$('retour').addEventListener('click', () => aller(0));
$('menuOeuvre').addEventListener('click', () => aller(1));
addEventListener('keydown', e => { if (e.key === 'Backspace' && mode === 'jeu') { e.preventDefault(); quitterMonde(); return; } if (e.key === 'Escape') { if (mode === 'jeu') quitterMonde(); else aller(0); } });

// clic direct sur l'arbre 3D
const ray = new THREE.Raycaster(), p2 = new THREE.Vector2();
const surBouton = e => {
  if (!boutonGrp || mode === 'jeu') return false;
  p2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(p2, camera);
  return ray.intersectObject(boutonGrp, true).length > 0;
};
canvas.addEventListener('pointermove', e => { canvas.style.cursor = mode !== 'jeu' && surBouton(e) ? 'pointer' : ''; });
canvas.addEventListener('click', e => {
  if (surBouton(e)) { simulerDepassement(); return; }
  if (!arbre || focus) return;
  p2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(p2, camera);
  if (ray.intersectObject(arbre, true).length) aller(1);
});

