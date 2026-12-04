/* ---------- mini-moteur : explorer le Poumon-Filtre en ville ou à la campagne, avec un personnage ---------- */
let mode = 'musee', monde = null, nomMonde = '';
const camJeu = new THREE.PerspectiveCamera(60, 1, 0.1, 700);
const touches = {};
addEventListener('keydown', e => { touches[e.code] = true; if (mode === 'jeu' && e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => { touches[e.code] = false; });
addEventListener('resize', () => { camJeu.aspect = innerWidth / innerHeight; camJeu.updateProjectionMatrix(); });
camJeu.aspect = innerWidth / innerHeight; camJeu.updateProjectionMatrix();

const alea = (a, b) => a + Math.random() * (b - a);
const mat = (c, r = 0.8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const boite = (w, h, d, matiere, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matiere); m.position.set(x, y, z); parent.add(m); return m; };

function fenetres() {                                    // texture de façade générée en canvas
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#6f7c86'; g.fillRect(0, 0, 64, 128);
  for (let y = 6; y < 124; y += 14) for (let x = 6; x < 60; x += 14) { g.fillStyle = Math.random() < 0.3 ? '#f1d98a' : '#2c3a44'; g.fillRect(x, y, 8, 9); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

function creerPersonnage() {
  const p = new THREE.Group(), peau = mat(0xe8b88f, 0.7), haut = mat(0x0b5a66, 0.7), bas = mat(0x2b3440, 0.8);
  boite(0.42, 0.6, 0.26, haut, 0, 1.15, 0, p);
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), peau); tete.position.y = 1.65; p.add(tete);
  const membre = (matiere, w, h, x, y) => { const piv = new THREE.Group(); piv.position.set(x, y, 0); boite(w, h, w, matiere, 0, -h / 2, 0, piv); p.add(piv); return piv; };
  p.userData.bras = [membre(haut, 0.12, 0.55, -0.29, 1.42), membre(haut, 0.12, 0.55, 0.29, 1.42)];
  p.userData.jambes = [membre(bas, 0.16, 0.85, -0.11, 0.85), membre(bas, 0.16, 0.85, 0.11, 0.85)];
  return p;
}

// Personnage animé (Mixamo, marche sur place) : décodé au démarrage, réutilisé dans les deux terrains
const PERSO_B64 = @glb(perso.glb);
const IDLE_B64 = @glb(idle.glb);
let clipMarche = null;
let perso = null, persoMixer = null, persoAction = null, persoIdle = null, clipIdle = null, wMarche = 0;
function initAnims() {                                   // quand le corps et l'animation d'attente sont décodés
  if (!perso || !persoMixer || !clipIdle || persoIdle) return;
  persoIdle = persoMixer.clipAction(clipIdle); persoIdle.play(); persoIdle.setEffectiveWeight(1);
}
new GLTFLoader().parse(Uint8Array.from(atob(IDLE_B64), c => c.charCodeAt(0)).buffer, '', g => { clipIdle = g.animations.find(a => a.name === 'Idle') || g.animations[g.animations.length - 1]; initAnims(); }, e => console.error('attente', e));
new GLTFLoader().parse(Uint8Array.from(atob(PERSO_B64), c => c.charCodeAt(0)).buffer, '', g => {
  perso = g.scene; clipMarche = g.animations[0] || null;
  perso.traverse(o => {
    if (!o.isMesh) return; o.frustumCulled = false;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (/hair/i.test(m.name)) { m.alphaTest = 0.5; m.side = THREE.DoubleSide; } });
  });
  persoMixer = new THREE.AnimationMixer(perso);
  if (g.animations.length) { persoAction = persoMixer.clipAction(g.animations[0]); persoAction.play(); persoAction.setEffectiveWeight(0); persoAction.setEffectiveTimeScale(0); }
  initAnims();
}, e => console.error('personnage', e));

const ECHELLE_ARBRE = 3.5;                               // dans les terrains, l'arbre est à taille réelle : ~12 m de haut
function creerArbreMonde(x, z, parent) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(ECHELLE_ARBRE);
  const bac = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.3, 32), mat(0xbdb5a4, 0.9)); bac.position.y = 0.15; g.add(bac);
  const a = modele.clone(true); a.position.y = 0.3; g.add(a); ajouterRotors(a);
  a.traverse(o => { if (o.name === 'Brume') o.visible = false; });   // la bulle de brume reste propre à la maquette du musée
  parent.add(g); return g;
}
creerArbreMonde.rayon = 1.6 * ECHELLE_ARBRE;              // rayon de l'emprise au sol (bac), pour les obstacles et le placement
creerArbreMonde.hauteur = 3.6 * ECHELLE_ARBRE;

