/* ===== PNJ animés ===== */
const NPC_B64 = @glbs(npc/);
const pnjModeles = []; let pnjIdx = 0, clipPnjMarche = null, clipPnjIdle = null;
function clipSansPosition(c) { return new THREE.AnimationClip(c.name, c.duration, c.tracks.filter(t => !/.(position|scale)$/.test(t.name))); }
function initPnj() { if (clipMarche && clipIdle && !clipPnjMarche) { clipPnjMarche = clipSansPosition(clipMarche); clipPnjIdle = clipSansPosition(clipIdle); } }
NPC_B64.forEach(b => new GLTFLoader().parse(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer, '', g => {
  g.scene.traverse(o => {
    if (!o.isMesh) return; o.frustumCulled = false;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (/hair|lash|eyelash/i.test(m.name)) { m.alphaTest = 0.5; m.side = THREE.DoubleSide; } });
  });
  pnjModeles.push(g.scene); initPnj();
}, e => console.error('pnj', e)));
function creerPnj() {                                    // personnage animé pour la foule, ou null si pas encore chargé
  initPnj(); if (!pnjModeles.length || !clipPnjMarche) return null;
  const obj = SkeletonUtils.clone(pnjModeles[pnjIdx++ % pnjModeles.length]), mixer = new THREE.AnimationMixer(obj);
  const aM = mixer.clipAction(clipPnjMarche), aI = mixer.clipAction(clipPnjIdle); aM.play(); aI.play();
  aM.time = Math.random() * clipPnjMarche.duration; aI.time = Math.random() * clipPnjIdle.duration;
  let w = 0;
  return { obj, maj(dt, vit) {
    w += ((vit > 0.05 ? 1 : 0) - w) * Math.min(1, dt * 8);
    aM.setEffectiveWeight(w); aM.setEffectiveTimeScale(Math.max(0.5, vit / 1.4)); aI.setEffectiveWeight(1 - w);
    mixer.update(dt);
  } };
}
