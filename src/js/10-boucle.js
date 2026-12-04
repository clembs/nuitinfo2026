/* ---------- boucle de rendu : ventilateurs, caméra, repère ---------- */
let dernier = performance.now();
const v3 = new THREE.Vector3();
function boucle(now) {
  const dt = Math.min(0.05, (now - dernier) / 1000); dernier = now;
  majSon(dt); majFlux(dt);
  const vitesse = secu ? 30 : 2 + 12 * Math.min(1, pm / SEUIL);          // rad/s : auto selon les particules, maximum en alerte
  ventilos.forEach(v => v.rotation.y += vitesse * dt);
  if (mode === 'jeu' && monde) { majJeu(dt, now); renderer.render(monde.s, camJeu); requestAnimationFrame(boucle); return; }
  lenis.raf(now); camera.lookAt(lookAt);
  if (arbre) {                                           // le repère suit l'œuvre à l'écran
    arbre.getWorldPosition(v3); v3.y += 3.1; v3.project(camera);
    $('repere').style.transform = `translate(calc(${(v3.x * .5 + .5) * innerWidth}px - 50%), calc(${(-v3.y * .5 + .5) * innerHeight}px - 100%))`;
    $('repere').style.display = v3.z < 1 && !focus ? '' : 'none';
  }
  renderer.render(scene, camera);
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);
majChap(0);

