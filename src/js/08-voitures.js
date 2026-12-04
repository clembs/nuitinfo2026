/* ===== voitures ===== */
const CARS_B64 = @glbs(vehicules/corvette.glb, vehicules/ferrari.glb, vehicules/honda.glb, vehicules/porsche.glb);
const voituresModeles = [];
CARS_B64.forEach((b, i) => new GLTFLoader().parse(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer, '', g => {
  g.scene.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); voituresModeles[i] = g.scene;
}, e => console.error('voiture', e)));
function creerVoiture(i) {                               // copie d'une voiture (4,6 m, vers +Z), ou null si pas encore chargée
  const l = voituresModeles.filter(Boolean); if (!l.length) return null;
  return l[Math.abs(Math.floor(i || 0)) % l.length].clone(true);
}
