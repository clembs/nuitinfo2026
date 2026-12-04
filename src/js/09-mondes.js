/* ---------- mondes jouables : construction, déplacement du joueur, entrée et sortie ---------- */
const TEX = fabriqueTextures(THREE);
const foule = fabriqueFoule(THREE, mat, alea, creerPnj);
const TERRAINS = { 'tres-urbain': terrainTresUrbain, 'mi-urbain': terrainMiUrbain, 'pas-urbain': terrainPasUrbain };
function bati(type) {
  const t = TERRAINS[type]({ THREE, mat, boite, alea, fenetres, arbreFiltre: creerArbreMonde, foule, pm: () => pm, ecran: creerEcran, tex: TEX, voiture: creerVoiture });
  // particules de pollution : leur visibilité suit les PM2.5 ambiants
  const NP = 700, R = t.rayon, pos = new Float32Array(NP * 3);
  for (let i = 0; i < NP; i++) { pos[i * 3] = alea(-R, R); pos[i * 3 + 1] = alea(0.3, 9); pos[i * 3 + 2] = alea(-R, R); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pt = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x8a7b62, size: 0.12, transparent: true, opacity: 0, depthWrite: false }));
  t.s.add(pt);
  const joueur = perso || creerPersonnage(); joueur.position.copy(t.spawn); t.s.add(joueur);
  // ombres : le soleil du terrain suit le joueur ; seuls le joueur, les mobiles et les arbres filtrants projettent
  let soleil = null; t.s.traverse(o => { if (o.isDirectionalLight && !soleil) soleil = o; });
  if (soleil) {
    soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.04;
    const c = soleil.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 140; c.updateProjectionMatrix();
    t.s.add(soleil.target); soleil.userData.decal = soleil.position.clone();
    const pose = o => { if (o.isMesh && !o.isInstancedMesh) o.castShadow = true; };
    joueur.traverse(pose); t.mobiles.forEach(g => g.traverse(pose));   // le Poumon-Filtre (verre, nombreuses pièces) ne projette pas d'ombre : ce serait autant d'appels de dessin en plus
    t.s.traverse(o => {                                     // sols et grandes surfaces reçoivent l'ombre
      if (!o.isMesh || o.isSprite || !o.geometry || (o.material && o.material.transparent)) return;
      o.geometry.computeBoundingBox(); const s = o.geometry.boundingBox.getSize(new THREE.Vector3());
      if (Math.max(s.x, s.z) * Math.max(o.scale.x, o.scale.z) > 18) o.receiveShadow = true;
    });
  }
  return { ...t, soleil, pt, pos, joueur, lacet: 0, marche: 0 };
}

function majJeu(dt, now) {
  const m = monde, j = m.joueur;
  // contrôle façon Roblox : accélération, rotation lissée, animation liée à la vitesse réelle
  if (m.tangage === undefined) m.tangage = 0.27;           // caméra orbitale : clic gauche + glisser (lacet = autour du joueur, tangage = hauteur)
  const av = (touches.KeyW || touches.KeyZ || touches.ArrowUp ? 1 : 0) - (touches.KeyS || touches.ArrowDown ? 1 : 0);
  const la = (touches.KeyA || touches.KeyQ || touches.ArrowLeft ? 1 : 0) - (touches.KeyD || touches.ArrowRight ? 1 : 0);
  const courir = touches.ShiftLeft || touches.ShiftRight, bouge = !!(av || la);
  m.vit = m.vit || 0;
  m.vit += ((bouge ? (courir ? 5.2 : 2.4) : 0) - m.vit) * Math.min(1, dt * (bouge ? 9 : 14));
  if (bouge) {
    const dir = new THREE.Vector3(-la, 0, -av).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), m.lacet);
    m.dirX = dir.x; m.dirZ = dir.z;
    let da = Math.atan2(dir.x, dir.z) - j.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da));
    j.rotation.y += da * Math.min(1, dt * 14);
  }
  if (m.vit > 0.02) { j.position.x += (m.dirX || 0) * m.vit * dt; j.position.z += (m.dirZ || 0) * m.vit * dt; }
  m.marche += m.vit * dt * 3;
  if (j.userData.jambes) { const o = m.marche, k = Math.min(1, m.vit / 2.4); j.userData.jambes[0].rotation.x = Math.sin(o) * 0.8 * k; j.userData.jambes[1].rotation.x = -Math.sin(o) * 0.8 * k;
    j.userData.bras[0].rotation.x = -Math.sin(o) * 0.7 * k; j.userData.bras[1].rotation.x = Math.sin(o) * 0.7 * k; }
  if (persoMixer) {                                        // fondu attente <-> marche selon la vitesse
    const w = persoAction && persoIdle ? Math.min(1, m.vit / 1.0) : 1;
    wMarche += (w - wMarche) * Math.min(1, dt * 10);
    if (persoAction) { persoAction.setEffectiveWeight(wMarche); persoAction.setEffectiveTimeScale(Math.max(0.5, m.vit / 1.4)); }
    if (persoIdle) persoIdle.setEffectiveWeight(1 - wMarche);
    persoMixer.update(dt);
  }
  m.obstacles.forEach(o => {                              // collisions simples (rectangles)
    const dx = j.position.x - o.x, dz = j.position.z - o.z;
    if (Math.abs(dx) < o.w + 0.35 && Math.abs(dz) < o.d + 0.35) {
      if (o.w - Math.abs(dx) < o.d - Math.abs(dz)) j.position.x = o.x + Math.sign(dx || 1) * (o.w + 0.35); else j.position.z = o.z + Math.sign(dz || 1) * (o.d + 0.35);
    }
  });
  j.position.x = Math.max(-m.rayon, Math.min(m.rayon, j.position.x)); j.position.z = Math.max(-m.rayon, Math.min(m.rayon, j.position.z));
  if (m.hauteur) { const gy = m.hauteur(j.position.x, j.position.z); j.position.y = gy; }   // le personnage suit le relief
  const cp = Math.cos(m.tangage), sp = Math.sin(m.tangage);
  let d = 7, cx, cz;                                       // la caméra se rapproche si un mur est derrière le joueur
  for (; d > 2.5; d -= 0.5) {
    cx = j.position.x + Math.sin(m.lacet) * d * cp; cz = j.position.z + Math.cos(m.lacet) * d * cp;
    if (!m.obstacles.some(o => Math.abs(cx - o.x) < o.w && Math.abs(cz - o.z) < o.d)) break;
  }
  const cy = j.position.y + 1.5 + d * sp; if (!m.cam) m.cam = new THREE.Vector3(cx, cy, cz); m.cam.x += (cx - m.cam.x) * Math.min(1, dt * 8); m.cam.y += (cy - m.cam.y) * Math.min(1, dt * 8); m.cam.z += (cz - m.cam.z) * Math.min(1, dt * 8);
  camJeu.position.copy(m.cam); camJeu.lookAt(j.position.x, j.position.y + 1.5, j.position.z);

  if (m.soleil) { m.soleil.target.position.copy(j.position); m.soleil.position.copy(j.position).add(m.soleil.userData.decal); }
  m.mobiles.forEach(c => c.userData.maj(dt, now));        // piétons, véhicules, nuages...
  // brume de particules : épaisseur selon les PM2.5 ambiants (tick met pm à jour chaque seconde)
  m.pt.material.opacity = Math.min(0.9, Math.max(0, (pm - 8) / 60));
  m.s.fog.density = m.fogBase + pm * m.fogParPm;
  const pa = m.pt.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { pa.array[i * 3 + 1] += Math.sin(now / 900 + i) * 0.002; } pa.needsUpdate = true;

  // air respiré ici : l'arbre filtre autour de lui, davantage quand ses ventilateurs sont au maximum
  let proche = 99; m.arbres.forEach(a => proche = Math.min(proche, Math.hypot(j.position.x - a.position.x, j.position.z - a.position.z)));
  const prox = Math.max(0, 1 - proche / 24), ici = pm * (1 - (secu ? 0.7 : 0.5) * prox);
  $('hudIci').textContent = Math.round(ici) + ' µg/m³'; $('hudIci').className = ici > SEUIL ? 'alert' : 'ok';
  $('hudSans').textContent = Math.round(pm) + ' µg/m³';
  if ($('hudAmb')) $('hudAmb').textContent = pm > SEUIL ? 'élevée' : pm > 25 ? 'moyenne' : 'faible';
  $('hudDist').textContent = proche > 60 ? '—' : Math.round(proche) + ' m';
}

function entrerMonde(type) {
  if (!modele) return;
  mode = 'jeu'; nomMonde = type;
  if (!mondes[type]) mondes[type] = bati(type);
  monde = mondes[type];
  if (perso && monde.joueur !== perso) { monde.s.remove(monde.joueur); monde.joueur = perso; }   // le vrai personnage remplace le mannequin de secours
  monde.s.add(monde.joueur); monde.joueur.position.copy(monde.spawn); monde.cam = null; monde.vit = 0; monde.lacet = 0; monde.tangage = 0.27;
  baseAir = monde.pmBase; tauxPic = monde.tauxPic;
  $('choix').hidden = true; $('hud').hidden = false;
  $('hudLieu').textContent = monde.nom;
  lenis.stop(); document.body.classList.add('jeu'); sonSet(type);
}
function quitterMonde() {
  mode = 'musee'; baseAir = BASE; tauxPic = 0.006;
  $('hud').hidden = true; $('choix').hidden = true; document.body.classList.remove('jeu'); lenis.start(); sonSet('musee');
}
const mondes = {};
$('btnJeu').addEventListener('click', () => { $('choix').hidden = false; $('choixTresUrbain').focus(); });
$('choixTresUrbain').addEventListener('click', () => entrerMonde('tres-urbain'));
$('choixMiUrbain').addEventListener('click', () => entrerMonde('mi-urbain'));
$('choixPasUrbain').addEventListener('click', () => entrerMonde('pas-urbain'));
$('essayer').addEventListener('click', () => { $('choix').hidden = false; $('choixTresUrbain').focus(); });
$('choixAnnuler').addEventListener('click', () => { $('choix').hidden = true; });
$('choix').addEventListener('click', e => { if (e.target === e.currentTarget) $('choix').hidden = true; });   // clic sur le fond, hors de la fenêtre : on ferme
$('hudQuitter').addEventListener('click', quitterMonde);
let glisse = null;                                       // clic gauche + glisser : tourner la caméra autour du joueur
canvas.addEventListener('pointerdown', e => { if (mode === 'jeu' && (e.button === 0 || e.button === 2)) { glisse = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); } });
addEventListener('pointerup', () => { glisse = null; });
canvas.addEventListener('contextmenu', e => { if (mode === 'jeu') e.preventDefault(); });   // clic droit = tourner la caméra, pas de menu
addEventListener('pointermove', e => {
  if (mode !== 'jeu' || !glisse || !monde) return;
  monde.lacet -= (e.clientX - glisse.x) * 0.006;
  monde.tangage = Math.max(0.05, Math.min(1.25, (monde.tangage === undefined ? 0.27 : monde.tangage) + (e.clientY - glisse.y) * 0.004));
  glisse.x = e.clientX; glisse.y = e.clientY;
});


