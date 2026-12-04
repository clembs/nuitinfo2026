/* ---------- écrans vivants : canvas redessinés chaque seconde (arbre, ville du futur) ---------- */
const ecrans = [];
function creerEcran(w, h, type = 'mesures', flipY = true) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.max(64, Math.round(512 * h / w));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = flipY; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const e = { c, g: c.getContext('2d'), tex, mat, type, w, h }; ecrans.push(e); dessinerEcran(e);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.userData.ecran = e; return m;
}
const PUBS = ['2046 : LES VILLES RESPIRENT', 'POUMON-FILTRE URBAIN · AIR PUR', "MUSÉE DES RÉUSSITES DE L'HUMANITÉ", 'CO₂ −38 % DEPUIS 2026', 'MARCHÉ OUVERT · ENTRÉE LIBRE'];
function dessinerEcran(e) {
  const g = e.g, W = e.c.width, H = e.c.height, al = pm > SEUIL, col = al ? '#ff5a4a' : pm > 25 ? '#ffc247' : '#3ee0b0';
  g.fillStyle = '#04100f'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(62,224,176,0.07)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);        // lignes de balayage
  g.strokeStyle = col; g.lineWidth = 4; g.strokeRect(6, 6, W - 12, H - 12);
  g.textAlign = 'center'; g.fillStyle = col;
  if (e.type === 'pub') {
    const msg = PUBS[Math.floor(Date.now() / 4000) % PUBS.length]; g.font = 'bold ' + Math.round(H * 0.17) + 'px system-ui,sans-serif';
    const mots = msg.split(' · ').length > 1 ? msg.split(' · ') : [msg]; mots.forEach((s, i) => g.fillText(s, W / 2, H / 2 + (i - (mots.length - 1) / 2) * H * 0.22 + H * 0.06, W - 40));
    return;
  }
  g.font = Math.round(H * 0.11) + 'px system-ui,sans-serif'; g.fillStyle = '#9fd6c9'; g.fillText(e.type === 'air' ? "QUALITÉ DE L'AIR · PM2.5" : 'POUMON-FILTRE · PM2.5', W / 2, H * 0.2);
  g.fillStyle = col; g.font = 'bold ' + Math.round(H * 0.4) + 'px system-ui,sans-serif'; g.fillText(Math.round(pm), W / 2, H * 0.62);
  g.font = Math.round(H * 0.1) + 'px system-ui,sans-serif'; g.fillStyle = '#9fd6c9'; g.fillText('µg/m³', W / 2, H * 0.74);
  g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(W * 0.12, H * 0.8, W * 0.76, H * 0.05); g.fillStyle = col; g.fillRect(W * 0.12, H * 0.8, W * 0.76 * Math.min(1, pm / 100), H * 0.05);
  g.fillStyle = col; g.font = 'bold ' + Math.round(H * 0.09) + 'px system-ui,sans-serif';
  g.fillText(al ? '▲ SEUIL DÉPASSÉ · VENTILATEURS MAX' : e.type === 'air' ? 'CO₂ ' + Math.round(co2) + ' ppm' : 'CO₂ ' + Math.round(co2) + ' ppm · air sain', W / 2, H * 0.94);
}
function majEcrans() { ecrans.forEach(e => { dessinerEcran(e); e.tex.needsUpdate = true; }); }                                     // positions locales (repère de l'arbre)
function creerRotor() {
  const g = new THREE.Group();
  const an = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.012, 8, 48), metalVent); an.rotation.x = Math.PI / 2; g.add(an);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2, pale = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.008, 0.05), metalVent);
    pale.position.set(Math.cos(a) * 0.11, 0, Math.sin(a) * 0.11); pale.rotation.set(0.5, -a, 0); g.add(pale);
  }
  g.scale.setScalar(1.8); return g;
}
function ajouterRotors(parent) {
  POS_VENT.forEach(p => { const r = creerRotor(); r.position.copy(p); parent.add(r); ventilos.push(r); });
}
let baseAir = BASE, tauxPic = 0.006;                     // l'air ambiant dépend du terrain (musée, ville, campagne)
let modele = null;                                       // copie de l'arbre, réutilisée dans les terrains
const bin = Uint8Array.from(atob(MUSEE_B64), c => c.charCodeAt(0)).buffer;
const ecransArbre = [];
let boutonTete = null, boutonGrp = null, boutonY0 = 0, boutonAnim = null;
new GLTFLoader().parse(bin, '', g => {
  scene.add(g.scene);
  // verre de l'arbre : la « transmission » oblige three.js à redessiner toute la scène une 2e fois ; une transparence simple suffit
  g.scene.traverse(o => { if (o.isMesh && o.material.transmission > 0) { o.material.transmission = 0; o.material.transparent = true; o.material.opacity = Math.min(o.material.opacity, 0.45); o.material.depthWrite = false; } });
  const anciens = []; g.scene.updateMatrixWorld(true);
  g.scene.traverse(o => {
    if (o.name === 'Arbre') arbre = o;
    if (/^Ventilo\d$/.test(o.name)) anciens.push(o);
    if (o.name === 'Brume') brume = o;
    if (o.name === 'BoutonSimu_Tete') boutonTete = o;
    if (o.name === 'BoutonSimu') boutonGrp = o;
    if (/^Ecran/i.test(o.name) && o.isMesh) ecransArbre.push(o);
  });
  if (ecransArbre.length) { const e = creerEcran(1.6, 1, 'mesures', false); ecransArbre.forEach(o => { o.material = e.material; }); }
    if (brume) { brume.material = brume.material.clone(); brume.material.transparent = true; brume.material.depthWrite = false; }
  anciens.forEach(v => { POS_VENT.push(arbre.worldToLocal(v.getWorldPosition(new THREE.Vector3()))); v.visible = false; });
  modele = arbre.clone(true); ajouterRotors(arbre);
  couleur(false); fini();
}, e => { console.error('GLB', e); $('erreurTxt').textContent = 'Le modèle 3D du musée n\'a pas pu être décodé. Actualisez la page.'; $('chargement').hidden = true; $('erreur').hidden = false; });

