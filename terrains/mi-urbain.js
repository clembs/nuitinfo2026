function terrainMiUrbain(ctx) {
  const { THREE, mat, boite, alea, fenetres, arbreFiltre, foule } = ctx;
  const DOM = typeof document !== 'undefined';
  const pmNow = () => (typeof ctx.pm === 'function' ? ctx.pm() : 55);
  // matériau PBR texturé, avec repli uni si ctx.tex absent
  const pbr = (nom, rx, ry, o = {}) => ctx.tex
    ? ctx.tex.pbr(nom, rx, ry, o)
    : mat(o.repli !== undefined ? o.repli : 0x888888, o.rugosite !== undefined ? o.rugosite : 0.9, o.metal || 0);
  // texture canvas (null sans DOM)
  const canvasTex = (w, h, dessin, srgb) => {
    if (!DOM) return null;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    dessin(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const s = new THREE.Scene();
  const COUL_BRUME = 0xbfdcf0;
  s.background = new THREE.Color(0x8fc8f0);
  s.fog = new THREE.FogExp2(COUL_BRUME, 0.0055);
  s.add(new THREE.HemisphereLight(0xd8ecff, 0x5f7a3a, 1.1));
  const soleil = new THREE.DirectionalLight(0xfff0d0, 2.2);
  soleil.position.set(-60, 90, 40);
  s.add(soleil);

  const obstacles = [], arbres = [], mobiles = [];
  const RAYON = 75;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const inst = (geo, m, n) => { const im = new THREE.InstancedMesh(geo, m, Math.max(1, n)); im.frustumCulled = false; im.count = n; return im; };
  const poser = (im, i, x, y, z, sx, sy, sz, rx, ry, rz) => {
    dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(rx || 0, ry || 0, rz || 0);
    dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
  };

  // Ciel : dégradé (dôme) + environnement reflété par les vitres
  const ciel = new THREE.Mesh(
    new THREE.SphereGeometry(250, 24, 12),
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  {
    const g = ciel.geometry, p = g.attributes.position, cs = [], zen = new THREE.Color(0x4f9be0), hor = new THREE.Color(COUL_BRUME), c2 = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const t = Math.min(1, Math.max(0, (p.getY(i) / 250 - 0.02) / 0.6));
      c2.copy(hor).lerp(zen, Math.pow(t, 0.7)); cs.push(c2.r, c2.g, c2.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    ciel.renderOrder = -10;
    s.add(ciel);
  }
  const envCiel = canvasTex(256, 128, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h);
    d.addColorStop(0, '#3f8fe0'); d.addColorStop(0.5, '#cfe6f8'); d.addColorStop(0.55, '#8aa070'); d.addColorStop(1, '#3a5a2a');
    g.fillStyle = d; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(Math.random() * w, h * (0.1 + Math.random() * 0.3), 14 + Math.random() * 20, 4 + Math.random() * 5, 0, 0, 6.3); g.fill(); }
  }, true);
  if (envCiel) envCiel.mapping = THREE.EquirectangularReflectionMapping;

  // Sol : herbe à grande répétition, teinte variable par sommet
  const gSol = new THREE.PlaneGeometry(600, 600, 120, 120);
  gSol.rotateX(-Math.PI / 2);
  {
    const p = gSol.attributes.position, cs = [], k = DOM ? 1.5 : 0.95, a = new THREE.Color(1.0, 1.0, 0.55), b = new THREE.Color(0.75, 1.0, 0.7), c2 = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const v = 0.5 + 0.5 * (Math.sin(x * 0.045) * Math.cos(z * 0.06) * 0.6 + Math.sin(x * 0.13 + z * 0.1) * 0.4);
      c2.copy(b).lerp(a, v).multiplyScalar(k * (0.85 + 0.3 * Math.sin(x * 0.31) * Math.sin(z * 0.27)));
      cs.push(c2.r, c2.g, c2.b);
    }
    gSol.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
  }
  const matSol = pbr('herbe', 150, 150, { repli: 0x4fa83a, rugosite: 1, relief: 1.5 });
  matSol.vertexColors = true;
  s.add(new THREE.Mesh(gSol, matSol));

  // Chemins sinueux (courbes de Catmull-Rom), 5 m de large
  const LARGEUR = 5;
  const courbes = [
    new THREE.CatmullRomCurve3([[-80, 62], [-50, 40], [-22, 28], [0, 6], [0, 0], [22, -14], [45, -30], [62, -52], [80, -60]].map(p => new THREE.Vector3(p[0], 0, p[1]))),
    new THREE.CatmullRomCurve3([[20, 82], [14, 55], [4, 28], [0, 0], [-10, -22], [-34, -40], [-48, -62], [-60, -80]].map(p => new THREE.Vector3(p[0], 0, p[1]))),
  ];
  const pts = courbes.map(c => c.getSpacedPoints(200));
  const matChemin = pbr('asphalte', 1, 1, { couleur: 0xd8d4f0, repli: 0x6e6a7c, rugosite: 0.92, relief: 1.5 });
  const matBord = pbr('beton', 1, 1, { couleur: 0xcfcfc8, repli: 0x9b9a96, relief: 1 });
  // ruban le long d'une courbe : décalage latéral off, largeur w, hauteur y, UV (u : largeur/tuile, v : longueur/tuile)
  const ruban = (P, off, w, y, m, tuile) => {
    const pos = [], uv = [], idx = [];
    let dist = 0;
    P.forEach((p, i) => {
      const q = P[Math.min(i + 1, P.length - 1)], r = P[Math.max(i - 1, 0)];
      const tx = q.x - r.x, tz = q.z - r.z, l = Math.hypot(tx, tz) || 1;
      const ux = -tz / l, uz = tx / l;
      if (i) dist += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z);
      const cx = p.x + ux * off, cz = p.z + uz * off;
      pos.push(cx + ux * w / 2, y, cz + uz * w / 2, cx - ux * w / 2, y, cz - uz * w / 2);
      uv.push(0, dist / tuile, w / tuile, dist / tuile);
      if (i < P.length - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, m); s.add(mesh); return mesh;
  };
  courbes.forEach((c, k) => {
    ruban(pts[k], 0, LARGEUR, 0.04 + k * 0.005, matChemin, 4);
    [-1, 1].forEach(sg => ruban(pts[k], sg * (LARGEUR / 2 + 0.1), 0.35, 0.06 + k * 0.005, matBord, 1.2));
  });
  const distChemin = (x, z) => {
    let d = 1e9;
    for (const P of pts) for (let i = 0; i < P.length; i += 2) d = Math.min(d, Math.hypot(P[i].x - x, P[i].z - z));
    return d;
  };

  // Poumon-Filtre : un au carrefour (lisible), un second le long du chemin B
  const posFiltres = [[8, 7]];
  const pB = pts[1][150];
  posFiltres.push([pB.x + 8, pB.z + 2]);
  const libre = (x, z, r) => posFiltres.every(f => Math.hypot(f[0] - x, f[1] - z) > r);
  posFiltres.forEach(([x, z]) => {
    arbres.push(arbreFiltre(x, z, s));
    obstacles.push({ x, z, w: 1.7, d: 1.7 });
  });

  // Étang réfléchissant
  const ETANG = { x: -42, z: 6, r: 8 };
  const horsEtang = (x, z, m) => Math.hypot(x - ETANG.x, z - ETANG.z) > ETANG.r + m;
  const bon = (x, z, dc, r) => Math.abs(x) < RAYON && Math.abs(z) < RAYON && distChemin(x, z) >= dc && libre(x, z, r) && horsEtang(x, z, 2) && Math.hypot(x - 2, z - 22) > 6;
  const tirer = (dc, r, essais = 400) => { for (let i = 0; i < essais; i++) { const x = alea(-RAYON, RAYON), z = alea(-RAYON, RAYON); if (bon(x, z, dc, r)) return { x, z }; } return null; };

  const ombres = []; // {x, z, rx, rz}

  {
    const eau = new THREE.Mesh(new THREE.CircleGeometry(ETANG.r, 32), new THREE.MeshStandardMaterial({ color: 0x2a5a6a, roughness: 0, metalness: 0.35, envMap: envCiel || null, envMapIntensity: 1.2 }));
    eau.rotation.x = -Math.PI / 2; eau.position.set(ETANG.x, 0.06, ETANG.z); s.add(eau);
    const berge = new THREE.Mesh(new THREE.RingGeometry(ETANG.r - 0.1, ETANG.r + 1.3, 32), pbr('terre', 6, 6, { repli: 0x6a5238 }));
    berge.rotation.x = -Math.PI / 2; berge.position.set(ETANG.x, 0.045, ETANG.z); s.add(berge);
    obstacles.push({ x: ETANG.x, z: ETANG.z, w: ETANG.r * 0.8, d: ETANG.r * 0.8 });
  }

  // Arbres : troncs + houppiers instanciés
  const NB = 230, arbresPos = [];
  let essais = 0;
  while (arbresPos.length < NB && essais++ < 6000) {
    const x = alea(-RAYON - 8, RAYON + 8), z = alea(-RAYON - 8, RAYON + 8);
    if (distChemin(x, z) < 5.5 || !libre(x, z, 11) || Math.hypot(x - 2, z - 2) < 14 || !horsEtang(x, z, 3)) continue;
    if (arbresPos.some(a => Math.hypot(a.x - x, a.z - z) < 4)) continue;
    arbresPos.push({ x, z, pin: Math.random() < 0.5, h: alea(0.8, 1.4) });
  }
  const nbPins = arbresPos.filter(a => a.pin).length, nbFeu = arbresPos.length - nbPins;
  const matFeuil = pbr('feuillage', 2, 2, { repli: 0xffffff, rugosite: 0.85, relief: 1.5 });
  const troncs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.42, 1, 8), pbr('ecorce', 1, 3, { couleur: 0xcab8a4, repli: 0x4a3526, relief: 2.2 }), arbresPos.length);
  const pinsA = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 8), matFeuil, nbPins * 2);
  const feuil = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), matFeuil, nbFeu * 2);
  const paillis = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14), pbr('terre', 2, 2, { couleur: 0xd8a080, repli: 0x7a3f2a, relief: 1.5 }), arbresPos.length);
  const vertsPin = [0x2f6b45, 0x3d7a5a, 0x4f8f7a, 0x5f9a88, 0x2a5a3a];
  const vertsFeu = [0x3f8a2f, 0x5ba03a, 0x2f7a35, 0x7ab03c, 0x4a9a4a, 0x8aa83a];
  const kc = DOM ? 1.7 : 1; // la texture assombrit : on éclaircit la teinte d'instance
  let ip = 0, iff = 0;
  arbresPos.forEach((a, i) => {
    const H = (a.pin ? 12 : 9) * a.h;
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(a.x, H * 0.3, a.z); dummy.scale.set(a.h, H * 0.6, a.h);
    dummy.updateMatrix(); troncs.setMatrixAt(i, dummy.matrix);
    dummy.position.set(a.x, 0.05, a.z); dummy.scale.set(2.2 * a.h, 2.2 * a.h, 1);
    dummy.rotation.x = -Math.PI / 2; dummy.updateMatrix(); paillis.setMatrixAt(i, dummy.matrix); dummy.rotation.x = 0;
    ombres.push({ x: a.x + H * 0.22, z: a.z - H * 0.12, rx: (a.pin ? 3.4 : 4.4) * a.h, rz: (a.pin ? 3.4 : 4.4) * a.h });
    if (a.pin) {
      const c = vertsPin[(Math.random() * vertsPin.length) | 0];
      [[0.35, 0.5, 3.2], [0.62, 0.5, 2.3]].forEach(([y, hh, r]) => {
        dummy.position.set(a.x, H * y + H * 0.2, a.z); dummy.scale.set(r * a.h, H * hh, r * a.h);
        dummy.rotation.y = Math.random() * 6;
        dummy.updateMatrix(); pinsA.setMatrixAt(ip, dummy.matrix); pinsA.setColorAt(ip++, col.setHex(c).multiplyScalar(kc));
      });
    } else {
      const c = vertsFeu[(Math.random() * vertsFeu.length) | 0];
      [[0.75, 4.2], [0.95, 3]].forEach(([y, r], j) => {
        dummy.position.set(a.x + j * 0.8, H * y, a.z - j * 0.5); dummy.scale.set(r * a.h, r * a.h * 0.75, r * a.h);
        dummy.rotation.y = Math.random() * 6;
        dummy.updateMatrix(); feuil.setMatrixAt(iff, dummy.matrix); feuil.setColorAt(iff++, col.setHex(c).multiplyScalar(kc * (0.85 + Math.random() * 0.3)));
      });
    }
    obstacles.push({ x: a.x, z: a.z, w: 0.45 * a.h, d: 0.45 * a.h });
  });
  [troncs, pinsA, feuil, paillis].forEach(m => { m.frustumCulled = false; s.add(m); });

  // Lampadaires à l'ancienne : poteau noir satiné + lanterne
  const lampes = [];
  [0, 1].forEach(k => { for (let i = 12; i < 200; i += 28) {
    const p = pts[k][i], q = pts[k][i + 1], l = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    const sg = k ? -1 : 1, d = 3.3 * sg;
    lampes.push({ x: p.x - (q.z - p.z) / l * d, z: p.z + (q.x - p.x) / l * d });
  } });
  const lampesOk = lampes.filter(l => libre(l.x, l.z, 4) && Math.abs(l.x) < RAYON && Math.abs(l.z) < RAYON);
  const matNoir = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.4, metalness: 0.7 });
  const poteaux = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.12, 4, 8), matNoir, lampesOk.length);
  const socles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.26, 0.5, 8), matNoir, lampesOk.length);
  const lanternes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.55, 0.4), new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffe9a0, emissiveIntensity: 0.4, roughness: 0.4 }), lampesOk.length);
  const chapeaux = new THREE.InstancedMesh(new THREE.ConeGeometry(0.4, 0.22, 4), matNoir, lampesOk.length);
  lampesOk.forEach((l, i) => {
    poser(poteaux, i, l.x, 2, l.z, 1, 1, 1);
    poser(socles, i, l.x, 0.25, l.z, 1, 1, 1);
    poser(lanternes, i, l.x, 4.2, l.z, 1, 1, 1);
    poser(chapeaux, i, l.x, 4.58, l.z, 1, 1, 1, 0, Math.PI / 4);
    obstacles.push({ x: l.x, z: l.z, w: 0.2, d: 0.2 });
    ombres.push({ x: l.x + 0.4, z: l.z - 0.2, rx: 0.7, rz: 0.7 });
  });
  s.add(poteaux, socles, lanternes, chapeaux);

  // Bancs : planches en bois + armature métal
  const bancsPos = [];
  [[0, 40], [1, 70], [0, 150], [1, 110], [0, 95]].forEach(([k, i]) => {
    const p = pts[k][i], q = pts[k][i + 1], l = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    const nx = -(q.z - p.z) / l, nz = (q.x - p.x) / l;
    bancsPos.push({ x: p.x + nx * 3.3, z: p.z + nz * 3.3, a: Math.atan2(q.x - p.x, q.z - p.z) + Math.PI / 2 });
  });
  const bancsOk = bancsPos.filter(b => libre(b.x, b.z, 4) && Math.abs(b.x) < RAYON && Math.abs(b.z) < RAYON);
  const matBois = pbr('bois', 2, 1, { couleur: 0xe0b890, repli: 0x8a5a30, rugosite: 0.85, relief: 1.5 });
  const matMetal = new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.45, metalness: 0.8 });
  const sieges = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.1, 0.5), matBois, bancsOk.length);
  const dossiers = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.45, 0.08), matBois, bancsOk.length);
  const pieds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.45, 0.5), matMetal, bancsOk.length * 2);
  bancsOk.forEach((b, i) => {
    dummy.rotation.set(0, b.a, 0); dummy.scale.set(1, 1, 1);
    dummy.position.set(b.x, 0.45, b.z); dummy.updateMatrix(); sieges.setMatrixAt(i, dummy.matrix);
    dummy.position.set(b.x + Math.sin(b.a + Math.PI / 2) * -0.25, 0.8, b.z + Math.cos(b.a + Math.PI / 2) * -0.25);
    dummy.updateMatrix(); dossiers.setMatrixAt(i, dummy.matrix);
    [-0.8, 0.8].forEach((o, j) => {
      dummy.position.set(b.x + Math.sin(b.a + Math.PI / 2) * 0 + Math.cos(b.a) * o, 0.22, b.z - Math.sin(b.a) * o);
      dummy.updateMatrix(); pieds.setMatrixAt(i * 2 + j, dummy.matrix);
    });
    obstacles.push({ x: b.x, z: b.z, w: 1, d: 1 });
    ombres.push({ x: b.x + 0.5, z: b.z - 0.3, rx: 1.3, rz: 0.7 });
  });
  dummy.rotation.set(0, 0, 0);
  s.add(sieges, dossiers, pieds);

  // Poubelles de parc (près des bancs) et panneaux
  const matPoub = new THREE.MeshStandardMaterial({ color: 0x2f4a38, roughness: 0.5, metalness: 0.5 });
  const poubs = bancsOk.map(b => ({ x: b.x + Math.cos(b.a) * 1.6, z: b.z - Math.sin(b.a) * 1.6 })).filter(p => horsEtang(p.x, p.z, 1) && libre(p.x, p.z, 3));
  const corps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.26, 0.22, 0.8, 10), matPoub, poubs.length);
  const couvercles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.29, 0.29, 0.06, 10), matNoir, poubs.length);
  poubs.forEach((p, i) => {
    poser(corps, i, p.x, 0.4, p.z, 1, 1, 1); poser(couvercles, i, p.x, 0.83, p.z, 1, 1, 1);
    obstacles.push({ x: p.x, z: p.z, w: 0.3, d: 0.3 });
    ombres.push({ x: p.x + 0.2, z: p.z - 0.1, rx: 0.4, rz: 0.4 });
  });
  s.add(corps, couvercles);
  const sigs = [];
  [[0, 60], [1, 40], [0, 125], [1, 130]].forEach(([k, i]) => {
    const p = pts[k][i], q = pts[k][i + 1], l = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    const x = p.x + (q.z - p.z) / l * 3.2, z = p.z - (q.x - p.x) / l * 3.2;
    if (libre(x, z, 4) && horsEtang(x, z, 1) && Math.abs(x) < RAYON && Math.abs(z) < RAYON) sigs.push({ x, z, a: Math.atan2(q.x - p.x, q.z - p.z) });
  });
  const matPanneau = new THREE.MeshStandardMaterial({ color: 0x2d6a46, roughness: 0.5, metalness: 0.2, emissive: 0x0a2a18, emissiveIntensity: 0.2 });
  const potPan = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.04, 2, 6), matNoir, sigs.length);
  const plaques = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.5, 0.05), matPanneau, sigs.length);
  sigs.forEach((p, i) => {
    poser(potPan, i, p.x, 1, p.z, 1, 1, 1); poser(plaques, i, p.x, 1.9, p.z, 1, 1, 1, 0, p.a);
    obstacles.push({ x: p.x, z: p.z, w: 0.2, d: 0.2 });
  });
  s.add(potPan, plaques);

  // Clôture basse en rondins le long du chemin A (côté nord) : poteaux + lisses
  const fp = [];
  for (let i = 20; i < 190; i += 3) {
    const p = pts[0][i], q = pts[0][i + 3] || pts[0][i + 2], l = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    const o = 3.6;
    const a = { x: p.x - (q.z - p.z) / l * o, z: p.z + (q.x - p.x) / l * o };
    const b = { x: q.x - (q.z - p.z) / l * o, z: q.z + (q.x - p.x) / l * o };
    if (libre(a.x, a.z, 5) && Math.abs(a.x) < RAYON && Math.abs(a.z) < RAYON && !(i > 85 && i < 120)) fp.push([a, b]);
  }
  const matRondin = pbr('ecorce', 1, 1, { couleur: 0xd8b890, repli: 0x6b4a2a, relief: 2 });
  const poteauxC = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 6), matRondin, fp.length);
  const lisses = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), matRondin, fp.length * 2);
  fp.forEach(([a, b], i) => {
    dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
    dummy.position.set(a.x, 0.5, a.z); dummy.updateMatrix(); poteauxC.setMatrixAt(i, dummy.matrix);
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    [0.4, 0.8].forEach((y, j) => {
      dummy.position.set((a.x + b.x) / 2, y, (a.z + b.z) / 2);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.lookAt(b.x, y, b.z); dummy.rotateX(Math.PI / 2);
      dummy.scale.set(1, L, 1); dummy.updateMatrix(); lisses.setMatrixAt(i * 2 + j, dummy.matrix);
    });
  });
  dummy.rotation.set(0, 0, 0);
  s.add(poteauxC, lisses);

  // Herbes hautes : touffes de lames (géométrie sans texture)
  {
    const pos = [], cs = [];
    const bas = new THREE.Color(0x2a5a1c), haut = new THREE.Color(0x9ac84a);
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047 + 0.3, ca = Math.cos(a), sa = Math.sin(a), lean = 0.12 + (k % 3) * 0.05, h = 0.45 + (k % 2) * 0.25;
      pos.push(ca * 0.03, 0, sa * 0.03, -ca * 0.03, 0, -sa * 0.03, ca * lean * 2, h, sa * lean * 2);
      cs.push(bas.r, bas.g, bas.b, bas.r, bas.g, bas.b, haut.r, haut.g, haut.b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    g.computeVertexNormals();
    const NT = 1800, touffes = inst(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }), NT);
    let n = 0;
    for (let i = 0; i < NT * 3 && n < NT; i++) {
      const x = alea(-RAYON - 5, RAYON + 5), z = alea(-RAYON - 5, RAYON + 5);
      if (distChemin(x, z) < 3.4 || !horsEtang(x, z, 0.5) || !libre(x, z, 2.5)) continue;
      const sc = alea(0.8, 2.1);
      poser(touffes, n, x, 0, z, sc, sc * alea(0.8, 1.6), sc, 0, alea(0, 6.28), 0);
      touffes.setColorAt(n++, col.setHSL(alea(0.2, 0.28), alea(0.45, 0.7), alea(0.55, 0.9)));
    }
    touffes.count = n; s.add(touffes);
  }

  // Buissons : sphères aplaties en feuillage
  {
    const NBU = 110, bu = inst(new THREE.IcosahedronGeometry(1, 1), matFeuil, NBU);
    let n = 0;
    for (let i = 0; i < NBU * 6 && n < NBU; i++) {
      const x = alea(-RAYON, RAYON), z = alea(-RAYON, RAYON);
      if (distChemin(x, z) < 4 || !libre(x, z, 3) || !horsEtang(x, z, 1.5) || Math.hypot(x - 2, z - 22) < 5) continue;
      const r = alea(0.5, 1.2);
      poser(bu, n, x, r * 0.35, z, r * 1.3, r * 0.75, r * 1.1, 0, alea(0, 6.28), 0);
      bu.setColorAt(n, col.setHex(vertsFeu[(Math.random() * vertsFeu.length) | 0]).multiplyScalar(kc * 0.8));
      ombres.push({ x: x + 0.3, z: z - 0.15, rx: r * 1.5, rz: r * 1.3 });
      n++;
    }
    bu.count = n; s.add(bu);
  }

  // Parterres de fleurs
  {
    const NL = 7, parts = [];
    for (let i = 0; i < NL; i++) { const p = tirer(4.6, 4, 600); if (p && distChemin(p.x, p.z) < 12) parts.push(p); }
    const lits = inst(new THREE.CircleGeometry(1, 14), pbr('terre', 1, 1, { couleur: 0xc09070, repli: 0x5a4028 }), parts.length);
    const fleurs = inst(new THREE.IcosahedronGeometry(0.1, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), parts.length * 40);
    const tiges = inst(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 3), new THREE.MeshStandardMaterial({ color: 0x3a7a2a }), parts.length * 40);
    const teintes = [0xe84a5a, 0xf2c030, 0xf0f0f0, 0xb050d0, 0xf08030, 0xff7aa8];
    let n = 0;
    parts.forEach((p, i) => {
      poser(lits, i, p.x, 0.055, p.z, 1.7, 1.7, 1, -Math.PI / 2, 0, 0);
      const t2 = [teintes[(Math.random() * 6) | 0], teintes[(Math.random() * 6) | 0]];
      for (let j = 0; j < 40; j++) {
        const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 1.5, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, h = alea(0.22, 0.4);
        poser(fleurs, n, x, h, z, 1, 0.8, 1);
        fleurs.setColorAt(n, col.setHex(t2[j % 2]));
        poser(tiges, n, x, h / 2, z, 1, h / 0.3, 1);
        n++;
      }
    });
    lits.count = parts.length; fleurs.count = n; tiges.count = n;
    s.add(lits, fleurs, tiges);
  }

  // Feuilles mortes au sol, surtout sous les arbres et au bord des chemins
  {
    const NF = 700, f = inst(new THREE.PlaneGeometry(0.18, 0.11), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 }), NF);
    const teintes = [0x8a5a24, 0xb07a2a, 0xa04a1f, 0x6a4a22, 0xc09a3a];
    for (let i = 0; i < NF; i++) {
      const a = arbresPos[(Math.random() * arbresPos.length) | 0] || { x: 0, z: 0 }, ang = Math.random() * 6.28, r = alea(0.8, 5.5);
      poser(f, i, a.x + Math.cos(ang) * r, 0.075 + Math.random() * 0.01, a.z + Math.sin(ang) * r, 1, 1, 1, -Math.PI / 2, Math.random() * 6.28, 0);
      f.setColorAt(i, col.setHex(teintes[(Math.random() * teintes.length) | 0]));
    }
    s.add(f);
  }

  // Rochers de Manhattan : schiste gris, blocs aplatis, quelques gros affleurements
  {
    const gros = [], petits = [];
    for (let i = 0; i < 5; i++) { const p = tirer(5, 4, 600); if (p) gros.push({ ...p, r: alea(1.6, 2.6) }); }
    for (let i = 0; i < 26; i++) { const p = tirer(3.5, 3, 300); if (p) petits.push({ ...p, r: alea(0.25, 0.7) }); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28 + alea(-0.1, 0.1); petits.push({ x: ETANG.x + Math.cos(a) * (ETANG.r + 0.6), z: ETANG.z + Math.sin(a) * (ETANG.r + 0.6), r: alea(0.35, 0.7) }); }
    const rg = inst(new THREE.DodecahedronGeometry(1, 0), pbr('beton', 2, 2, { couleur: 0x8a8e96, repli: 0x777a80, rugosite: 0.95, relief: 3 }), gros.length);
    const rp = inst(new THREE.DodecahedronGeometry(1, 0), pbr('gravier', 1, 1, { couleur: 0xa0a4ac, repli: 0x80838a, rugosite: 0.95, relief: 2.5 }), petits.length);
    gros.forEach((g, i) => { poser(rg, i, g.x, g.r * 0.25, g.z, g.r * 1.5, g.r * 0.6, g.r * 1.1, 0, alea(0, 6.28), alea(-0.1, 0.1)); obstacles.push({ x: g.x, z: g.z, w: g.r * 1.2, d: g.r * 0.95 }); ombres.push({ x: g.x + 0.5, z: g.z - 0.3, rx: g.r * 1.8, rz: g.r * 1.3 }); });
    petits.forEach((g, i) => poser(rp, i, g.x, g.r * 0.2, g.z, g.r * 1.3, g.r * 0.5, g.r, alea(-0.2, 0.2), alea(0, 6.28), alea(-0.2, 0.2)));
    s.add(rg, rp);
  }

  // Ombres au sol factices : disques sombres doux (arbres, bancs, lampadaires, buissons, rochers)
  {
    const tOmbre = canvasTex(64, 64, (g, w, h) => {
      const d = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      d.addColorStop(0, 'rgba(0,0,0,0.5)'); d.addColorStop(0.6, 'rgba(0,0,0,0.3)'); d.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = d; g.fillRect(0, 0, w, h);
    });
    const m = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: tOmbre ? 1 : 0.18, depthWrite: false, map: tOmbre || null });
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
    const o = inst(new THREE.PlaneGeometry(2, 2), m, ombres.length);
    ombres.forEach((e, i) => poser(o, i, e.x, 0.085, e.z, e.rx, e.rz, 1, -Math.PI / 2, 0, 0));
    o.renderOrder = 1; s.add(o);
  }

  // Rais de lumière : plans additifs légers, inclinés selon le soleil
  const rais = (() => {
    const t = canvasTex(32, 128, (g, w, h) => {
      const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(0.3, 'rgba(255,255,255,1)'); d.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = d; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-in';
      const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(0.5, 'rgba(0,0,0,1)'); e.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = e; g.fillRect(0, 0, w, h);
    });
    const m = new THREE.MeshBasicMaterial({ color: 0xfff0c0, map: t || null, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const NR = 14, im = inst(new THREE.PlaneGeometry(3, 30), m, NR);
    const dir = new THREE.Vector3(-60, 90, 40).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), q2 = new THREE.Quaternion();
    for (let i = 0; i < NR; i++) {
      const a = arbresPos[(Math.random() * arbresPos.length) | 0] || { x: 0, z: 0 };
      q2.setFromAxisAngle(dir, alea(0, 3.14));
      dummy.quaternion.copy(q2).multiply(q);
      dummy.position.set(a.x + alea(-6, 6) + dir.x * 15, dir.y * 15, a.z + alea(-6, 6) + dir.z * 15);
      const sc = alea(0.7, 1.6); dummy.scale.set(sc, 1, 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
    }
    dummy.quaternion.identity(); im.renderOrder = 2; s.add(im);
    const ob = new THREE.Object3D();
    ob.userData.maj = () => { m.opacity = 0.05 + Math.min(pmNow(), 120) * 0.0009; };
    mobiles.push(ob);
    return im;
  })();

  // Nuages (sprites canvas) et brume basse, dérivant lentement
  if (DOM) {
    const tNuage = canvasTex(128, 64, (g, w, h) => {
      for (let i = 0; i < 16; i++) {
        const x = w * (0.2 + Math.random() * 0.6), y = h * (0.4 + Math.random() * 0.25), r = 10 + Math.random() * 18, d = g.createRadialGradient(x, y, 0, x, y, r);
        d.addColorStop(0, 'rgba(255,255,255,0.55)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
    }, true);
    const nuages = new THREE.Group(), brume = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tNuage, transparent: true, opacity: 0.8, fog: false, depthWrite: false }));
      const a = Math.random() * 6.28, R = alea(110, 210);
      sp.position.set(Math.cos(a) * R, alea(70, 120), Math.sin(a) * R); sp.scale.set(alea(60, 110), alea(25, 45), 1);
      nuages.add(sp);
    }
    for (let i = 0; i < 7; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tNuage, transparent: true, opacity: 0.22, color: 0xe8f2f8, depthWrite: false }));
      const x = i < 3 ? ETANG.x + alea(-8, 8) : alea(-60, 60), z = i < 3 ? ETANG.z + alea(-8, 8) : alea(-60, 60);
      sp.position.set(x, alea(1.5, 3), z); sp.scale.set(alea(18, 30), alea(5, 8), 1);
      brume.add(sp);
    }
    s.add(nuages, brume);
    const ob = new THREE.Object3D();
    ob.userData.maj = (dt) => {
      const pm = pmNow(), gris = 1 - Math.min(pm, 120) / 120 * 0.25;
      nuages.children.forEach(sp => { sp.position.x += dt * 1.5; if (sp.position.x > 230) sp.position.x = -230; sp.material.color.setScalar(gris); });
      brume.children.forEach((sp, i) => { sp.material.opacity = 0.14 + Math.min(pm, 120) * 0.0012 + 0.03 * Math.sin(performance.now() * 0.0004 + i); });
    };
    mobiles.push(ob);
  }

  // Immeubles lointains : verre (reflet de ciel, fenêtres faiblement émissives) et béton
  const tex = fenetres();
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 10);
  const matVerre = new THREE.MeshStandardMaterial({ map: tex, color: 0x9aa8bc, roughness: 0.25, metalness: 0.55 });
  if (DOM) { matVerre.envMap = envCiel; matVerre.envMapIntensity = 0.9; matVerre.emissive = new THREE.Color(0xffe8b0); matVerre.emissiveMap = tex; matVerre.emissiveIntensity = 0.12; }
  const matImmBeton = pbr('beton', 4, 10, { couleur: 0xb8bcc8, repli: 0x9aa0ac, rugosite: 0.85 });
  const matToit = pbr('beton', 2, 2, { couleur: 0x9099a8, repli: 0x7d8798 });
  for (let i = 0; i < 16; i++) {
    const ang = -Math.PI * 0.95 + i * (Math.PI * 1.9 / 15) + alea(-0.05, 0.05);
    const R = alea(105, 135), w = alea(14, 26), h = alea(35, 85), d = alea(14, 24);
    const b = boite(w, h, d, i % 3 === 2 ? matImmBeton : matVerre, Math.cos(ang) * R, h / 2, Math.sin(ang) * R - 20, s);
    b.rotation.y = alea(0, 1);
    boite(w * 0.6, 3, d * 0.6, matToit, b.position.x, h + 1.5, b.position.z, s).rotation.y = b.rotation.y;
  }

  // Oiseaux : une volée, 3 InstancedMesh (corps + 2 ailes battantes)
  {
    const NO = 12, mb = new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.8, side: THREE.DoubleSide });
    const gL = new THREE.BoxGeometry(0.5, 0.02, 0.2); gL.translate(0.25, 0, 0);
    const gR = new THREE.BoxGeometry(0.5, 0.02, 0.2); gR.translate(-0.25, 0, 0);
    const corps = inst(new THREE.BoxGeometry(0.12, 0.1, 0.3), mb, NO), aL = inst(gL, mb, NO), aR = inst(gR, mb, NO);
    const vol = Array.from({ length: NO }, () => ({ cx: alea(-50, 50), cz: alea(-50, 50), r: alea(15, 45), h: alea(14, 30), v: alea(0.15, 0.3) * (Math.random() < 0.5 ? -1 : 1), a: alea(0, 6.28), ph: alea(0, 6) }));
    const eul = new THREE.Euler(0, 0, 0, 'YXZ');
    const g = new THREE.Object3D(); g.add(corps, aL, aR);
    g.userData.maj = (dt, now) => {
      const t = now / 1000;
      vol.forEach((o, i) => {
        o.a += o.v * dt;
        const x = o.cx + Math.cos(o.a) * o.r, z = o.cz + Math.sin(o.a) * o.r, y = o.h + Math.sin(t * 0.7 + o.ph) * 1.5;
        const yaw = Math.atan2(-Math.sin(o.a) * o.v, Math.cos(o.a) * o.v), fl = Math.sin(t * 9 + o.ph) * 0.6;
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, yaw, 0); dummy.position.set(x, y, z); dummy.updateMatrix(); corps.setMatrixAt(i, dummy.matrix);
        dummy.rotation.copy(eul.set(0, yaw, fl, 'YXZ')); dummy.updateMatrix(); aL.setMatrixAt(i, dummy.matrix);
        dummy.rotation.copy(eul.set(0, yaw, -fl, 'YXZ')); dummy.updateMatrix(); aR.setMatrixAt(i, dummy.matrix);
      });
      [corps, aL, aR].forEach(m => { m.instanceMatrix.needsUpdate = true; });
      dummy.rotation.order = 'XYZ';
    };
    g.userData.maj(0, 0);
    s.add(g); mobiles.push(g);
  }

  // Écureuils : courses par à-coups autour des arbres
  for (let k = 0; k < 4; k++) {
    const dep = arbresPos[(Math.random() * arbresPos.length) | 0] || { x: 10, z: 10 };
    const g = new THREE.Group(), mc = mat(0x9a5a2a, 0.9);
    boite(0.12, 0.12, 0.28, mc, 0, 0.14, 0, g);
    boite(0.1, 0.1, 0.1, mc, 0, 0.2, 0.17, g);
    const q = boite(0.07, 0.24, 0.1, mat(0xb06a32, 0.95), 0, 0.26, -0.18, g); q.rotation.x = -0.4;
    g.position.set(dep.x + 1.5, 0, dep.z + 1.5); s.add(g);
    let tx = g.position.x, tz = g.position.z, pause = alea(0, 3), tt = 0;
    g.userData.maj = (dt) => {
      const dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz);
      if (d < 0.2) {
        g.position.y = 0;
        if ((pause -= dt) <= 0) {
          pause = alea(1, 4);
          const nx = g.position.x + alea(-7, 7), nz = g.position.z + alea(-7, 7);
          if (Math.abs(nx) < RAYON && Math.abs(nz) < RAYON && distChemin(nx, nz) > 2.5 && horsEtang(nx, nz, 1)) { tx = nx; tz = nz; }
        }
        return;
      }
      tt += dt;
      const v = Math.min(d, 3.6 * dt);
      g.position.x += dx / d * v; g.position.z += dz / d * v;
      g.position.y = Math.abs(Math.sin(tt * 14)) * 0.1;
      g.rotation.y = Math.atan2(dx, dz);
    };
    mobiles.push(g);
  }

  // Promeneurs et joggeurs
  mobiles.push(...foule(12, { x0: -60, x1: 60, z0: -60, z1: 60 }, s, {
    vitesse: [1.2, 3.2],
    couleurs: [0xd04a4a, 0x3a6ab0, 0xe0c040, 0x3a3a3a, 0x4aa070, 0xf0f0f0],
    evitePos: posFiltres.map(f => ({ x: f[0], z: f[1], r: 2.2 })),
  }));

  // Cyclistes suivant les chemins
  [[0, 5], [1, -4]].forEach(([k, off], j) => {
    const g = new THREE.Group();
    const mc = mat(j ? 0x2a6ad0 : 0xd03030, 0.6);
    boite(0.08, 0.08, 1.7, mat(0x222222, 0.5, 0.5), 0, 0.6, 0, g);
    boite(0.25, 0.25, 0.9, mc, 0, 1.05, 0, g);
    boite(0.3, 0.45, 0.25, mat(0x222222, 0.8), 0, 1.35, 0.1, g);
    boite(0.12, 0.55, 0.12, mat(0xc89a70, 0.9), 0, 0.8, 0.0, g);
    s.add(g);
    let t = j * 0.4, sens = 1;
    g.userData.maj = (dt) => {
      t += sens * dt * 5.5 / courbes[k].getLength() ;
      if (t > 1) { t = 1; sens = -1; } else if (t < 0) { t = 0; sens = 1; }
      const p = courbes[k].getPointAt(t), q = courbes[k].getPointAt(Math.min(1, Math.max(0, t + 0.002 * sens)));
      g.position.set(p.x, 0, p.z);
      g.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
    };
    mobiles.push(g);
  });

  // Bornes d'information du futur (2046) : totem verre/acier 1,2 x 2,2 m, écran vivant + texte lumineux, tournées vers le chemin le plus proche
  {
    const mAcier = mat(0x9aa4b2, 0.3, 0.85), mVerre = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
    const mLed = new THREE.MeshBasicMaterial({ color: 0x6dffb0 });
    const gBox = new THREE.BoxGeometry(1, 1, 1);
    const plusProche = (x, z) => { let b = null, d = 1e9; for (const P of pts) for (let i = 0; i < P.length; i++) { const e = Math.hypot(P[i].x - x, P[i].z - z); if (e < d) { d = e; b = P[i]; } } return { p: b, d }; };
    const borne = (x, z, type, texte) => {
      const { p } = plusProche(x, z), ry = Math.atan2(p.x - x, p.z - z), g = new THREE.Group();
      const mb = (w, h, d, m, px, py, pz) => { const o = new THREE.Mesh(gBox, m); o.scale.set(w, h, d); o.position.set(px, py, pz); g.add(o); };
      mb(1.2, 0.12, 0.5, mAcier, 0, 0.06, 0);                                  // socle
      mb(0.08, 2.2, 0.08, mAcier, -0.56, 1.1, 0); mb(0.08, 2.2, 0.08, mAcier, 0.56, 1.1, 0); // montants
      mb(1.2, 0.08, 0.3, mAcier, 0, 2.18, 0); mb(0.9, 0.03, 0.04, mLed, 0, 2.12, 0.14);        // chapeau + liseré lumineux
      mb(1.12, 2.0, 0.04, mVerre, 0, 1.1, -0.02);                              // vitre
      const sc = ctx.ecran(0.9, 1.2, type); sc.position.set(0, 1.35, 0.05); g.add(sc);
      const tx = canvasTex(256, 48, (c, w, h) => { c.fillStyle = '#04141c'; c.fillRect(0, 0, w, h); c.fillStyle = '#6dffb0'; c.font = 'bold 22px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texte, w / 2, h / 2); }, true);
      const tp = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.19), new THREE.MeshBasicMaterial(tx ? { map: tx } : { color: 0x6dffb0 }));
      tp.position.set(0, 0.5, 0.05); g.add(tp);
      g.position.set(x, 0, z); g.rotation.y = ry; s.add(g);
      obstacles.push({ x, z, w: 0.5, d: 0.5 });
    };
    // emplacement : sur un anneau autour de l'ancre, le plus près possible d'un chemin (>= 3,4 m de l'axe), sans toucher d'obstacle ni l'eau
    const pres = (ax, az, R0) => {
      for (let R = R0; R < R0 + 8; R += 1) {
        let best = null;
        for (let k = 0; k < 24; k++) {
          const x = ax + Math.cos(k * 0.2618) * R, z = az + Math.sin(k * 0.2618) * R, d = plusProche(x, z).d;
          if (d < 3.4 || !horsEtang(x, z, 1.5) || obstacles.some(o => Math.abs(o.x - x) < o.w + 0.8 && Math.abs(o.z - z) < o.d + 0.8)) continue;
          if (!best || d < best[2]) best = [x, z, d];
        }
        if (best) return [best[0], best[1]];
      }
      return [ax, az];
    };
    const f0 = posFiltres[0], f1 = posFiltres[1];
    borne(...pres(0, 0, 4.5), 'air', 'AIR DU PARC · PM2.5');                          // carrefour
    borne(...pres(f0[0], f0[1], 3), 'pub', 'POUMON-FILTRE · A');
    borne(...pres(ETANG.x, ETANG.z, ETANG.r + 1.5), 'air', 'ÉTANG · AIR FRAIS');       // sur la berge, côté chemin
    borne(...pres(f1[0], f1[1], 3), 'air', 'POUMON-FILTRE · B');
  }

  return {
    nom: 'Mi-urbain', s, obstacles, arbres, mobiles,
    spawn: new THREE.Vector3(2, 0, 22),
    rayon: RAYON, pmBase: 24, tauxPic: 0.008, fogBase: 0.0025, fogParPm: 0.00012,
  };
}
