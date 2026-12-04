/* ---------- flux d'air autour de l'arbre : l'air sale est aspiré par la couronne, l'air propre ressort par le tronc ---------- */
// Chaque particule suit un trajet en trois temps : spirale montante vers les ventilateurs (air sale, brun),
// traversée cachée dans le tronc (filtres, microalgues), puis sortie latérale à mi-hauteur (air propre, bleu clair).
// Touche F ou boutons « Voir le flux d'air » (musée et terrains).
let fluxVisible = false;
const fluxSystemes = new Map();                          // arbre → système de particules
const COUL_SALE = new THREE.Color(0x6b5a3e), COUL_PROPRE = new THREE.Color(0x5fe0ff);
const PASTILLE = (() => {                                 // point rond et doux (sinon les particules sont des carrés)
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.45, 'rgba(255,255,255,0.85)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();

function creerFlux(arbre, parent) {
  const bb = new THREE.Box3(); arbre.updateMatrixWorld(true);
  arbre.traverse(o => { if (o.isMesh && !/Brume|feuilles_mortes/.test(o.name + (o.parent ? o.parent.name : ''))) bb.expandByObject(o); });   // sans la brume ni les feuilles au sol
  const centre = bb.getCenter(new THREE.Vector3());
  const H = bb.max.y - bb.min.y, base = bb.min.y, R = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2;
  const N = 1100, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const p = Array.from({ length: N }, () => ({ t: Math.random(), a: Math.random() * Math.PI * 2, r0: R * (1.3 + Math.random() * 1.6), h0: base + H * Math.random() * 0.55, v: 0.7 + Math.random() * 0.6 }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: H * 0.03, map: PASTILLE, alphaTest: 0.02, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false }));
  pts.frustumCulled = false; pts.visible = false; parent.add(pts);
  const s = { pts, p, pos, col, cx: centre.x, cz: centre.z, base, H, R, haut: base + H * 0.92, sortie: base + H * 0.42, tronc: R * 0.16 };
  fluxSystemes.set(arbre, s); return s;
}
function majUnFlux(s, dt, vitesse) {
  const { p, pos, col } = s, c = new THREE.Color();
  for (let i = 0; i < p.length; i++) {
    const q = p[i]; q.t += dt * vitesse * q.v * 0.09; if (q.t >= 1) { q.t -= 1; q.a = Math.random() * Math.PI * 2; }
    let r, y, a, k;                                      // k : 0 = sale, 1 = propre
    if (q.t < 0.62) {                                    // aspiration : spirale qui monte et se resserre vers la couronne
      const u = q.t / 0.62, e = u * u * (3 - 2 * u);
      r = q.r0 * (1 - e) + s.R * 0.25 * e; y = q.h0 + (s.haut - q.h0) * Math.pow(u, 0.7) + Math.sin(u * 9 + q.a) * 0.15 * s.H * (1 - u) * 0.2;
      a = q.a + u * 2.2; k = 0;
    } else if (q.t < 0.74) {                             // dans le tronc : filtres puis photobioréacteur (caché par le tronc)
      const u = (q.t - 0.62) / 0.12; r = s.tronc * 0.3; y = s.haut + (s.sortie - s.haut) * u; a = q.a; k = u;
    } else {                                             // sortie : l'air propre repart en s'élevant doucement
      const u = (q.t - 0.74) / 0.26; r = s.tronc + u * s.R * 2.2; y = s.sortie + u * s.H * 0.18 + Math.sin(u * 6 + q.a) * 0.03 * s.H; a = q.a + u * 0.6; k = 1;
    }
    pos[i * 3] = s.cx + Math.cos(a) * r; pos[i * 3 + 1] = y; pos[i * 3 + 2] = s.cz + Math.sin(a) * r;
    c.copy(COUL_SALE).lerp(COUL_PROPRE, k); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  s.pts.geometry.attributes.position.needsUpdate = true; s.pts.geometry.attributes.color.needsUpdate = true;
}
function majFlux(dt) {
  if (!fluxVisible) return;
  const vitesse = secu ? 2.2 : 0.6 + Math.min(1, pm / SEUIL);   // suit les ventilateurs : plus vite quand l'air est pollué
  if (mode === 'jeu' && monde) {
    monde.arbres.forEach(a => {
      const s = fluxSystemes.get(a) || creerFlux(a, monde.s);
      const loin = Math.hypot(monde.joueur.position.x - s.cx, monde.joueur.position.z - s.cz) > 90;   // économie : seulement les arbres proches
      s.pts.visible = !loin; if (!loin) majUnFlux(s, dt, vitesse);
    });
  } else if (arbre) {
    const s = fluxSystemes.get(arbre) || creerFlux(arbre, scene);
    s.pts.visible = true; majUnFlux(s, dt, vitesse);
  }
}
function basculerFlux(v = !fluxVisible) {
  fluxVisible = v;
  if (!v) fluxSystemes.forEach(s => s.pts.visible = false);
  document.querySelectorAll('.btnFlux').forEach(b => { b.setAttribute('aria-pressed', String(v)); b.textContent = v ? 'Masquer le flux d\'air (F)' : 'Voir le flux d\'air (F)'; });
}
document.querySelectorAll('.btnFlux').forEach(b => b.addEventListener('click', () => basculerFlux()));
addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) basculerFlux(); });
