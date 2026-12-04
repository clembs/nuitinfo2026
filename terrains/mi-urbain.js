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

  // Chemins de terre battue (courbes de Catmull-Rom) : 2 allées de 5 m + sentiers secondaires de 1,8 m
  const LARGEUR = 5, LSENT = 1.8;
  const RF = arbreFiltre.rayon || 1.6, HF = arbreFiltre.hauteur || 3.6; // Poumon-Filtre : rayon du bac au sol, hauteur
  const V3 = L => L.map(p => new THREE.Vector3(p[0], 0, p[1]));
  const courbes = [
    new THREE.CatmullRomCurve3(V3([[-80, 62], [-50, 40], [-22, 28], [0, 6], [0, 0], [22, -14], [45, -30], [62, -52], [80, -60]])),
    new THREE.CatmullRomCurve3(V3([[20, 82], [14, 55], [4, 28], [0, 0], [-10, -22], [-34, -40], [-48, -62], [-60, -80]])),
  ];
  const sentiers = [
    [[-36, 34], [-32, 21], [-31, 9], [-35, -4], [-37, -20], [-33, -38]],   // de l'allée A à l'allée B, le long de la rive est de l'étang
    [[-6, -13], [-15, -8], [-24, -2], [-31, 5]],                           // du carrefour sud vers l'étang
    [[11, 46], [24, 32], [34, 12], [40, -8], [44, -28]],                   // est : de l'allée B à l'allée A
  ].map(L => new THREE.CatmullRomCurve3(V3(L)));
  // pts[0], pts[1] : allées principales ; pts[2..] : sentiers
  const pts = courbes.map(c => c.getSpacedPoints(200)).concat(sentiers.map(c => c.getSpacedPoints(Math.ceil(c.getLength() / 1.2))));
  const ETANG = { x: -42, z: 6, r: 8 };
  const horsEtang = (x, z, m) => Math.hypot(x - ETANG.x, z - ETANG.z) > ETANG.r + m;
  // terre battue brun clair (la texture est sombre : teinte > 1) et ornières plus foncées
  const matTerre = pbr('terre', 1, 1, { repli: 0xb89a70, rugosite: 1, relief: 1.6 });
  if (matTerre.map) matTerre.color.setRGB(1.75, 1.5, 1.2);
  const matOrn = pbr('terre', 1, 1, { repli: 0x8a6c4c, rugosite: 1, relief: 2.4 });
  if (matOrn.map) matOrn.color.setRGB(1.05, 0.88, 0.72);
  matOrn.opacity = 0.75;
  // bande posée sur l'herbe le long d'une courbe : décalage off, largeur w, hauteur y ; bords irréguliers (irr) fondus par alpha de sommet
  const bande = (P, off, w, y, m, tuile, irr) => {
    const pos = [], uv = [], cs = [], idx = [], K = [[-1, 0], [-0.62, 1], [0.62, 1], [1, 0]], ph = Math.random() * 100;
    let dist = 0;
    P.forEach((p, i) => {
      const q = P[Math.min(i + 1, P.length - 1)], r = P[Math.max(i - 1, 0)];
      const tx = q.x - r.x, tz = q.z - r.z, l = Math.hypot(tx, tz) || 1;
      if (i) dist += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z);
      K.forEach(([k, a], j) => {
        const n = irr * (0.6 * Math.sin(dist * 0.9 + ph + j * 2.1) + 0.4 * Math.sin(dist * 2.3 + ph * 1.7 + j * 3.7));
        const o = off + k * w / 2 * (1 + n);
        pos.push(p.x - tz / l * o, y, p.z + tx / l * o); uv.push((k + 1) * w / 2 / tuile, dist / tuile); cs.push(1, 1, 1, a);
      });
      if (i) for (let j = 0; j < 3; j++) { const p0 = (i - 1) * 4 + j, n0 = i * 4 + j; idx.push(p0, p0 + 1, n0, p0 + 1, n0 + 1, n0); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 4));
    g.setIndex(idx); g.computeVertexNormals();
    m.vertexColors = true; m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
    const mesh = new THREE.Mesh(g, m); s.add(mesh); return mesh;
  };
  pts.forEach((P, k) => {
    const w = k < 2 ? LARGEUR : LSENT;
    bande(P, 0, w * 1.15, 0.04 + k * 0.003, matTerre, 3, k < 2 ? 0.12 : 0.2);
    if (k < 2) [-1, 1].forEach(sg => bande(P, sg * w * 0.22, w * 0.16, 0.06 + k * 0.003, matOrn, 1.5, 0.25)); // légères ornières
  });
  const distChemin = (x, z) => {
    let d = 1e9;
    for (const P of pts) for (let i = 0; i < P.length; i += 2) d = Math.min(d, Math.hypot(P[i].x - x, P[i].z - z));
    return d;
  };

  // Poumon-Filtre : bac au sol de rayon RF ; centre à plus de RF + 2 m de tout bord de chemin, hors étang, hors spawn
  const posFiltres = [];
  const placerFiltre = (x0, z0) => {
    for (let r = 0; r < 60; r++) for (let k = 0; k < 24; k++) {
      const x = x0 + Math.cos(k * 0.2618) * r, z = z0 + Math.sin(k * 0.2618) * r;
      if (Math.abs(x) < RAYON - RF - 4 && Math.abs(z) < RAYON - RF - 4 && distChemin(x, z) > RF + 2 + LARGEUR * 0.58 + 1.2 && horsEtang(x, z, RF + 4)
        && Math.hypot(x - 2, z - 22) > RF + 4 && posFiltres.every(f => Math.hypot(f[0] - x, f[1] - z) > 4 * RF)) return [x, z];
    }
    return [x0, z0];
  };
  posFiltres.push(placerFiltre(12, 2));     // devant le spawn (2, 22), à ~20-25 m, dans la clairière du carrefour
  posFiltres.push(placerFiltre(-18, -46));  // au sud-ouest, entre l'allée B et le sentier de l'étang
  // libre : à plus de RF + r du centre de chaque Poumon-Filtre
  const libre = (x, z, r) => posFiltres.every(f => Math.hypot(f[0] - x, f[1] - z) > RF + r);
  posFiltres.forEach(([x, z]) => {
    arbres.push(arbreFiltre(x, z, s));
    obstacles.push({ x, z, w: RF + 0.1, d: RF + 0.1 });
  });

  // Étang réfléchissant
  const bon = (x, z, dc, r) => Math.abs(x) < RAYON && Math.abs(z) < RAYON && distChemin(x, z) >= dc && libre(x, z, r) && horsEtang(x, z, 2) && Math.hypot(x - 2, z - 22) > 6;
  const tirer = (dc, r, essais = 400) => { for (let i = 0; i < essais; i++) { const x = alea(-RAYON, RAYON), z = alea(-RAYON, RAYON); if (bon(x, z, dc, r)) return { x, z }; } return null; };

  const ombres = []; // {x, z, rx, rz}

  {
    const eau = new THREE.Mesh(new THREE.CircleGeometry(ETANG.r, 32), new THREE.MeshStandardMaterial({ color: 0x5f9fb8, roughness: 0.25, metalness: 0, emissive: 0x24708a, emissiveIntensity: 0.85, envMap: envCiel || null, envMapIntensity: 0.6 }));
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
    if (distChemin(x, z) < 5.5 || !libre(x, z, 10) || Math.hypot(x - 2, z - 2) < 14 || !horsEtang(x, z, 3)) continue;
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
  [0, 1].forEach(k => { for (let i = 12; i < 198; i += 20) {
    const p = pts[k][i], q = pts[k][i + 1], l = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    const sg = k ? -1 : 1, d = 3.3 * sg;
    lampes.push({ x: p.x - (q.z - p.z) / l * d, z: p.z + (q.x - p.x) / l * d });
  } });
  const lampesOk = lampes.filter(l => libre(l.x, l.z, 2.5) && Math.abs(l.x) < RAYON && Math.abs(l.z) < RAYON);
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
  // allées : indice du point ; sentiers (k >= 2) : fraction de la longueur (bancs au bord de l'étang et le long des sentiers)
  [[0, 40], [1, 70], [0, 150], [1, 110], [0, 95], [0, 20], [1, 25], [0, 170], [1, 160], [0, 70], [1, 90], [0, 185], [1, 185], [2, 0.38], [2, 0.5], [2, 0.62], [3, 0.6], [4, 0.3], [4, 0.7]].forEach(([k, i]) => {
    if (k > 1) i = (i * (pts[k].length - 2)) | 0;
    const p = pts[k][i], q = pts[k][i + 1], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, o = k > 1 ? 2.1 : 3.3;
    const nx = -(q.z - p.z) / l, nz = (q.x - p.x) / l;
    bancsPos.push({ x: p.x + nx * o, z: p.z + nz * o, a: Math.atan2(q.x - p.x, q.z - p.z) + Math.PI / 2 });
  });
  const bancsOk = bancsPos.filter(b => libre(b.x, b.z, 3) && horsEtang(b.x, b.z, 2) && Math.abs(b.x) < RAYON && Math.abs(b.z) < RAYON);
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
  const poubs = bancsOk.map(b => ({ x: b.x + Math.cos(b.a) * 1.6, z: b.z - Math.sin(b.a) * 1.6 })).filter(p => horsEtang(p.x, p.z, 1) && libre(p.x, p.z, 2.5));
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
    if (libre(x, z, 2.5) && horsEtang(x, z, 1) && Math.abs(x) < RAYON && Math.abs(z) < RAYON) sigs.push({ x, z, a: Math.atan2(q.x - p.x, q.z - p.z) });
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
    if (libre(a.x, a.z, 3) && libre(b.x, b.z, 3) && Math.abs(a.x) < RAYON && Math.abs(a.z) < RAYON && !(i > 85 && i < 120)) fp.push([a, b]);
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
      if (distChemin(x, z) < 3.4 || !horsEtang(x, z, 0.5) || !libre(x, z, 0.3)) continue;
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
      if (distChemin(x, z) < 4 || !libre(x, z, 2.5) || !horsEtang(x, z, 1.5) || Math.hypot(x - 2, z - 22) < 5) continue;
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
    for (let i = 0; i < 5; i++) { const p = tirer(5, 6, 600); if (p) gros.push({ ...p, r: alea(1.6, 2.6) }); }
    for (let i = 0; i < 26; i++) { const p = tirer(3.5, 3, 300); if (p) petits.push({ ...p, r: alea(0.25, 0.7) }); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28 + alea(-0.1, 0.1); petits.push({ x: ETANG.x + Math.cos(a) * (ETANG.r + 0.6), z: ETANG.z + Math.sin(a) * (ETANG.r + 0.6), r: alea(0.35, 0.7) }); }
    const rg = inst(new THREE.DodecahedronGeometry(1, 0), pbr('beton', 2, 2, { couleur: 0x8a8e96, repli: 0x777a80, rugosite: 0.95, relief: 3 }), gros.length);
    const rp = inst(new THREE.DodecahedronGeometry(1, 0), pbr('gravier', 1, 1, { couleur: 0xa0a4ac, repli: 0x80838a, rugosite: 0.95, relief: 2.5 }), petits.length);
    gros.forEach((g, i) => { poser(rg, i, g.x, g.r * 0.25, g.z, g.r * 1.5, g.r * 0.6, g.r * 1.1, 0, alea(0, 6.28), alea(-0.1, 0.1)); obstacles.push({ x: g.x, z: g.z, w: g.r * 1.2, d: g.r * 0.95 }); ombres.push({ x: g.x + 0.5, z: g.z - 0.3, rx: g.r * 1.8, rz: g.r * 1.3 }); });
    petits.forEach((g, i) => poser(rp, i, g.x, g.r * 0.2, g.z, g.r * 1.3, g.r * 0.5, g.r, alea(-0.2, 0.2), alea(0, 6.28), alea(-0.2, 0.2)));
    s.add(rg, rp);
  }

  // ===== Mobilier urbain, route à l'est (hors zone jouable) et détails de ville =====
  {
    const lots = [];
    let rackSite = null;
    // lot : un InstancedMesh par (géométrie, matériau) ; l'ajout renvoyé stocke x,y,z, échelle, ry, couleur, rx, rz
    const lot = (geo, m) => { const Lt = { geo, m, a: [] }; lots.push(Lt); return (x, y, z, sx, sy, sz, ry, c, rx, rz) => Lt.a.push([x, y, z, sx, sy, sz, ry || 0, c, rx || 0, rz || 0]); };
    const gB = new THREE.BoxGeometry(1, 1, 1), gC = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
    const gP = new THREE.PlaneGeometry(1, 1); gP.rotateX(-Math.PI / 2);
    const mPeint = () => new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.2 });
    const pB = lot(gB, mPeint()), pC = lot(gC, mPeint());
    const mBet = () => pbr('beton', 1, 1, { couleur: 0xd0d0c8, repli: 0x9b9a96, relief: 1 });
    const bB = lot(gB, mBet()), bC = lot(gC, mBet());
    const mBois = () => pbr('bois', 1, 1, { couleur: 0xe0b890, repli: 0x8a5a30, rugosite: 0.85, relief: 1.5 });
    const wB = lot(gB, mBois()), wC = lot(gC, mBois());
    const vB = lot(gB, new THREE.MeshStandardMaterial({ color: 0xa8dcff, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
    const lB = lot(gB, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const matPeinture = new THREE.MeshStandardMaterial({ roughness: 0.9 });
    matPeinture.polygonOffset = true; matPeinture.polygonOffsetFactor = -3; matPeinture.polygonOffsetUnits = -3;
    const pn = lot(gP, matPeinture);
    const cv = (w, h, f) => canvasTex(w, h, f, true);
    const matT = (t, repli, o = {}) => new THREE.MeshStandardMaterial(Object.assign(t ? { map: t, roughness: 0.7 } : { color: repli, roughness: 0.7 }, o));
    const grilleT = (rx, ry) => { const t = cv(32, 32, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#9aa0a8'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); }); if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); } return t; };
    const mGrille = (rx, ry) => { const t = grilleT(rx, ry); return new THREE.MeshStandardMaterial(t ? { map: t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 } : { color: 0x6a7078, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 }); };
    const ob = (x, z, w, d) => obstacles.push({ x, z, w, d });
    const loc = (cx, cz, ry, lx, lz) => [cx + lx * Math.cos(ry) + lz * Math.sin(ry), cz - lx * Math.sin(ry) + lz * Math.cos(ry)];
    const libreO = (x, z, r) => !obstacles.some(o => Math.abs(o.x - x) < o.w + r && Math.abs(o.z - z) < o.d + r);
    const bonB = (x, z, r) => Math.abs(x) < RAYON - 1.5 && Math.abs(z) < RAYON - 1.5 && libre(x, z, 2.5 + r) && horsEtang(x, z, 2) && Math.hypot(x - 2, z - 22) > 5 && libreO(x, z, r);
    // emplacement au bord d'un chemin (off m de l'axe, largeur libre du chemin intacte) ; f = angle vers le chemin
    const bord = (off, r) => {
      for (let n = 0; n < 400; n++) {
        const k = Math.random() < 0.5 ? 0 : 1, i = 6 + ((Math.random() * 186) | 0), p = pts[k][i], q = pts[k][i + 1], l = Math.hypot(q.x - p.x, q.z - p.z) || 1;
        const o = (Math.random() < 0.5 ? 1 : -1) * (off + Math.random() * 0.8), x = p.x - (q.z - p.z) / l * o, z = p.z + (q.x - p.x) / l * o;
        if (distChemin(x, z) > off - 0.4 && bonB(x, z, r)) return { x, z, a: Math.atan2(q.x - p.x, q.z - p.z), f: Math.atan2(p.x - x, p.z - z) };
      }
      return null;
    };
    const pres2 = (dmin, dmax, r, ax, az, rad) => {
      for (let n = 0; n < 900; n++) {
        const a = alea(0, 6.2832), q = Math.sqrt(Math.random()) * rad, x = ax + Math.cos(a) * q, z = az + Math.sin(a) * q, d = distChemin(x, z);
        if (d >= dmin && d <= dmax && bonB(x, z, r)) return { x, z };
      }
      return null;
    };
    const vers = (x, z) => { let b = null, d = 1e9; for (const P of pts) for (let i = 0; i < P.length; i += 2) { const e = Math.hypot(P[i].x - x, P[i].z - z); if (e < d) { d = e; b = P[i]; } } return Math.atan2(b.x - x, b.z - z); };
    const hasard = (a) => a[(Math.random() * a.length) | 0];

    // --- Route à l'est : trottoir, bordures, voies, piste cyclable, passage piéton ---
    {
      const mRoute = pbr('asphalte', 2.25, 50, { couleur: 0xa8a8b0, repli: 0x4a4a52, rugosite: 0.92, relief: 1.5 });
      const r = new THREE.Mesh(new THREE.PlaneGeometry(9, 200), mRoute); r.rotation.x = -Math.PI / 2; r.position.set(84.5, 0.05, 0); s.add(r);
      const tr1 = new THREE.Mesh(new THREE.BoxGeometry(6, 0.12, 200), pbr('pave', 3, 100, { couleur: 0xd8d0c8, repli: 0x9a948c, relief: 1 })); tr1.position.set(77, 0.06, 0); s.add(tr1);
      const tr2 = new THREE.Mesh(new THREE.BoxGeometry(4, 0.12, 200), pbr('pave', 2, 100, { couleur: 0xd8d0c8, repli: 0x9a948c, relief: 1 })); tr2.position.set(91.2, 0.06, 0); s.add(tr2);
      bB(79.9, 0.075, 0, 0.3, 0.15, 200, 0, 0xe0e0d8); bB(89.05, 0.075, 0, 0.3, 0.15, 200, 0, 0xe0e0d8);
      pn(80.85, 0, 0.07, 1.4, 1, 198, 0, 0x2f9a5a);                    // piste cyclable verte
      pn(81.65, 0, 0.07, 0.12, 1, 198, 0, 0xffffff); pn(88.4, 0, 0.07, 0.12, 1, 198, 0, 0xffffff);
      for (let z = -96; z < 96; z += 6) pn(85, z, 0.07, 0.14, 1, 3, 0, 0xffffff);
      for (let j = 0; j < 7; j++) pn(84.6, -62.6 + j * 0.9, 0.07, 8.6, 1, 0.5, 0, 0xf4f4f4);   // passage piéton
      pn(83.35, -56.4, 0.07, 3.3, 1, 0.4, 0, 0xffffff); pn(86.65, -64.1, 0.07, 3.3, 1, 0.4, 0, 0xffffff);
      // pictogrammes vélo sur la piste
      const tVelo = cv(64, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 5;
        [[18, 98], [46, 98]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 12, 0, 6.3); g.stroke(); g.beginPath(); g.arc(x, y - 56, 12, 0, 6.3); g.stroke(); });
        g.beginPath(); g.moveTo(32, 14); g.lineTo(32, 114); g.moveTo(20, 56); g.lineTo(44, 56); g.stroke();
      });
      const mVelo = new THREE.MeshStandardMaterial(tVelo ? { map: tVelo, transparent: true, alphaTest: 0.3, roughness: 0.9 } : { color: 0xffffff, roughness: 0.9 });
      mVelo.polygonOffset = true; mVelo.polygonOffsetFactor = -4; mVelo.polygonOffsetUnits = -4;
      const pv = lot(gP, mVelo);
      for (let z = -80; z <= 80; z += 40) pv(80.85, 0.08, z, 0.9, 1, 1.8, 0);
    }

    // --- Voitures sur la route (ctx.voiture) : omises si les modèles ne sont pas chargés ---
    if (typeof ctx.voiture === 'function') {
      [[0, 83.35, -1, 4.6, 30], [2, 83.35, -1, 5.4, -55], [1, 86.65, 1, 4.2, -20], [3, 86.65, 1, 5, 60]].forEach(([i, x, sens, v, z0]) => {
        const c = ctx.voiture(i); if (!c) return;
        c.position.set(x, 0, z0); c.rotation.y = sens < 0 ? Math.PI : 0; s.add(c);
        c.userData.maj = (dt) => { c.position.z += sens * v * dt; if (c.position.z * sens > 100) c.position.z = -100 * sens; };
        mobiles.push(c);
      });
    }

    // --- Clôture métallique le long de la route (ouvertures : sortie du chemin A et abribus) ---
    {
      const mG = mGrille(3, 2), pan = lot(new THREE.PlaneGeometry(2.4, 1.1), mG);
      for (let z = -97.5; z < 97.5; z += 2.5) {
        if ((z > -68 && z < -52) || (z > 16 && z < 32)) continue;
        pC(79.3, 0.6, z, 0.07, 1.2, 0.07, 0, 0x6a7078);
        pB(79.3, 1.17, z + 1.25, 0.04, 0.05, 2.5, 0, 0x6a7078); pB(79.3, 0.1, z + 1.25, 0.04, 0.05, 2.5, 0, 0x6a7078);
        pan(79.3, 0.65, z + 1.25, 1, 1, 1, Math.PI / 2);
      }
      for (let z = -95; z < 95; z += 10) { if ((z > -68 && z < -52) || (z > 14 && z < 32)) continue; ob(79.3, z + 5, 0.15, 5); }
    }

    // --- Panneaux : stop, sens interdit, plan du parc ---
    {
      const gStop = new THREE.CircleGeometry(0.42, 8); gStop.rotateZ(Math.PI / 8);
      const tStop = cv(128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4181e'; g.fillRect(8, 8, w - 16, h - 16); g.fillStyle = '#fff'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', w / 2, h / 2 + 2); });
      const tSens = cv(128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4181e'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.46, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.fillRect(w * 0.2, h * 0.42, w * 0.6, h * 0.16); });
      const stop = lot(gStop, matT(tStop, 0xc4181e, { side: THREE.DoubleSide }));
      const sens = lot(new THREE.CircleGeometry(0.42, 20), matT(tSens, 0xc4181e, { side: THREE.DoubleSide }));
      const tPlan = cv(256, 192, (g, w, h) => {
        g.fillStyle = '#e8e0c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a8a48'; g.fillRect(8, 24, w - 16, h - 32);
        g.fillStyle = '#18331f'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText('PLAN DU PARC', w / 2, 17);
        g.fillStyle = '#4a90b8'; g.beginPath(); g.arc(8 + (ETANG.x + 80) / 160 * (w - 16), 24 + (ETANG.z + 80) / 160 * (h - 32), 9, 0, 6.3); g.fill();
        g.strokeStyle = '#e8e0c0'; g.lineWidth = 3;
        pts.forEach(P => { g.beginPath(); P.forEach((p, i) => { const x = 8 + (p.x + 80) / 160 * (w - 16), y = 24 + (p.z + 80) / 160 * (h - 32); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); });
        g.fillStyle = '#d02020'; g.beginPath(); g.arc(w / 2, h / 2 + 8, 5, 0, 6.3); g.fill();
      });
      const plan = lot(gB, matT(tPlan, 0x4a8a48));
      const poteau = (x, z, ry, m, h = 2.3) => { pC(x, h / 2, z, 0.07, h, 0.07, 0, 0x5a5f66); m(x + Math.sin(ry) * 0.06, h - 0.2, z + Math.cos(ry) * 0.06, 1, 1, 1, ry); ob(x, z, 0.2, 0.2); };
      poteau(79.5, 56, 0, stop); poteau(89.7, -50, Math.PI, stop);
      poteau(79.5, -20, 0, sens); poteau(89.7, 30, Math.PI, sens);
      const e = bord(3.5, 0.6); if (e) poteau(e.x, e.z, e.f, sens);
      for (let j = 0; j < 2; j++) {
        const e2 = bord(3.7, 1.2); if (!e2) continue;
        const [a1, a2] = loc(e2.x, e2.z, e2.f, -0.55, 0), [b1, b2] = loc(e2.x, e2.z, e2.f, 0.55, 0);
        pC(a1, 1, a2, 0.07, 2, 0.07, 0, 0x5a5f66); pC(b1, 1, b2, 0.07, 2, 0.07, 0, 0x5a5f66);
        plan(e2.x, 1.6, e2.z, 1.4, 1, 0.07, e2.f); pB(e2.x, 2.2, e2.z, 1.5, 0.12, 0.1, e2.f, 0x3a3f46);
        ob(e2.x, e2.z, 0.8, 0.8);
        ombres.push({ x: e2.x + 0.4, z: e2.z - 0.2, rx: 1, rz: 0.6 });
      }
    }

    // --- Poubelles : corbeilles grillagées, poubelles à couvercle, tri sélectif, poubelles renversées ---
    {
      const corb = lot(new THREE.CylinderGeometry(0.23, 0.19, 0.75, 12, 1, true), mGrille(8, 3));
      for (let j = 0; j < 10; j++) { const e = bord(3.3, 0.6); if (!e) continue;
        corb(e.x, 0.42, e.z, 1, 1, 1, 0); pC(e.x, 0.04, e.z, 0.4, 0.08, 0.4, 0, 0x3a3f46); pC(e.x, 0.8, e.z, 0.5, 0.04, 0.5, 0, 0x3a3f46); pC(e.x, 0.1, e.z, 0.34, 0.12, 0.34, 0, 0x242830);
        ob(e.x, e.z, 0.3, 0.3); ombres.push({ x: e.x + 0.2, z: e.z - 0.1, rx: 0.4, rz: 0.4 }); }
      for (let j = 0; j < 8; j++) { const e = bord(3.4, 0.6); if (!e) continue;
        pC(e.x, 0.43, e.z, 0.5, 0.86, 0.5, 0, hasard([0x2c4a3a, 0x3a3f46, 0x1f3a5a]));
        pC(e.x, 0.9, e.z, 0.56, 0.08, 0.56, 0, 0x181a1c); pB(e.x, 0.97, e.z, 0.18, 0.05, 0.06, e.f, 0x181a1c);
        ob(e.x, e.z, 0.32, 0.32); ombres.push({ x: e.x + 0.2, z: e.z - 0.1, rx: 0.45, rz: 0.45 }); }
      for (let j = 0; j < 3; j++) { const e = bord(4.4, 2); if (!e) continue;
        [0x2a5ab0, 0xe0b020, 0x2f8a3a].forEach((c, n) => {
          const [x, z] = loc(e.x, e.z, e.f, (n - 1) * 1.1, 0);
          pB(x, 0.6, z, 1, 1.1, 0.85, e.f, c); pB(x, 1.17, z, 1.04, 0.07, 0.9, e.f, 0x202428);
          const [sx, sz] = loc(x, z, e.f, 0, 0.44); pB(sx, 0.85, sz, 0.5, 0.1, 0.03, e.f, 0x101214);
          ob(x, z, 0.65, 0.65);
        });
        ombres.push({ x: e.x + 0.5, z: e.z - 0.3, rx: 2, rz: 0.9 }); }
      const dech = [0xeeeeee, 0x7aa0d0, 0xd04040, 0xd8c040, 0x6a4a2a];
      for (let j = 0; j < 4; j++) { const e = bord(3.9, 1); if (!e) continue;
        const ry = alea(0, 6.28);
        pC(e.x, 0.26, e.z, 0.5, 0.8, 0.5, ry, 0x3a3f46, 0, Math.PI / 2);
        const [lx, lz] = loc(e.x, e.z, ry, 0.9, 0.25); pC(lx, 0.03, lz, 0.56, 0.06, 0.56, 0, 0x181a1c);
        for (let n = 0; n < 11; n++) { const a = alea(0, 6.28), r = alea(0.3, 1.5);
          if (n < 4) pC(e.x + Math.cos(a) * r, 0.05, e.z + Math.sin(a) * r, 0.07, 0.2, 0.07, alea(0, 6), hasard(dech), 0, Math.PI / 2);
          else pB(e.x + Math.cos(a) * r, 0.025, e.z + Math.sin(a) * r, alea(0.08, 0.2), 0.02, alea(0.06, 0.16), alea(0, 6), hasard(dech)); }
        ob(e.x, e.z, 0.45, 0.45); }
    }

    // --- Fontaines à boire et bornes d'incendie ---
    for (let j = 0; j < 3; j++) { const e = bord(3.9, 1); if (!e) continue;
      bC(e.x, 0.1, e.z, 0.7, 0.2, 0.7, 0, 0xc8c8c0); bC(e.x, 0.55, e.z, 0.34, 0.9, 0.34, 0, 0xb8bab6); bC(e.x, 1.02, e.z, 0.62, 0.1, 0.62, 0, 0xc8c8c0);
      pC(e.x, 1.12, e.z, 0.06, 0.12, 0.06, 0, 0xc0c4c8); vB(e.x, 1.2, e.z, 0.5, 0.04, 0.5, 0);
      const [tx, tz] = loc(e.x, e.z, e.f, 0, 0.2); pC(tx, 1.17, tz, 0.03, 0.18, 0.03, 0, 0x9fd8ff);
      ob(e.x, e.z, 0.4, 0.4); ombres.push({ x: e.x + 0.3, z: e.z - 0.2, rx: 0.6, rz: 0.6 }); }
    {
      const pos = [[78.4, -30], [78.4, 48]];
      for (let j = 0; j < 4; j++) { const e = bord(3.5, 0.6); if (e) pos.push([e.x, e.z]); }
      pos.forEach(([x, z]) => { pC(x, 0.32, z, 0.26, 0.64, 0.26, 0, 0xc42a22); pC(x, 0.68, z, 0.34, 0.08, 0.34, 0, 0xa81e18); pC(x, 0.78, z, 0.14, 0.12, 0.14, 0, 0xa81e18);
        pC(x, 0.4, z, 0.1, 0.5, 0.1, 0, 0xe0c030, 0, Math.PI / 2); ob(x, z, 0.25, 0.25); });
    }

    // --- Abribus avec vitre et banc (bord est du parc, ouvert vers la route) ---
    {
      const cx = 76.6, cz = 24, ry = Math.PI / 2, P = (lx, lz) => loc(cx, cz, ry, lx, lz);
      const tAff = cv(128, 192, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#2a9a5a'); d.addColorStop(1, '#0f4a6a'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('RESPIRE', w / 2, 50); g.font = '14px sans-serif'; g.fillText('Un arbre filtre', w / 2, 80); g.fillText('l\'air de la ville', w / 2, 100); g.fillStyle = '#c8f0a0'; g.beginPath(); g.arc(w / 2, 150, 24, 0, 6.3); g.fill(); });
      const aff = lot(gB, matT(tAff, 0x1f7a52));
      let [x, z] = P(0, 0); pB(x, 2.45, z, 3.7, 0.1, 1.9, ry, 0x3a4a5a);
      [[-1.7, 0.75], [1.7, 0.75], [-1.7, -0.75], [1.7, -0.75]].forEach(([lx, lz]) => { const [x, z] = P(lx, lz); pC(x, 1.2, z, 0.07, 2.4, 0.07, 0, 0x3a4a5a); });
      [x, z] = P(0, -0.78); vB(x, 1.2, z, 3.4, 2.2, 0.04, ry);
      [-1.7, 1.7].forEach(lx => { [x, z] = P(lx, 0); vB(x, 1.2, z, 0.04, 2.2, 1.5, ry); });
      [x, z] = P(0, -0.5); wB(x, 0.5, z, 2.4, 0.06, 0.45, ry);
      [-1.1, 1.1].forEach(lx => { [x, z] = P(lx, -0.5); pB(x, 0.25, z, 0.06, 0.5, 0.4, ry, 0x3a4a5a); });
      [x, z] = P(2.0, 0.1); aff(x, 1.1, z, 1.0, 1.5, 0.1, ry + Math.PI / 2);
      [x, z] = P(-2.1, 0.6); pC(x, 1.5, z, 0.06, 3, 0.06, 0, 0x5a5f66); pB(x, 3.0, z, 0.06, 0.5, 0.5, ry, 0x2060c0); pB(x, 3.0, z, 0.07, 0.3, 0.3, ry, 0xffffff);
      ob(cx, cz, 1, 1.8); ombres.push({ x: cx + 0.3, z: cz, rx: 1.1, rz: 2 });
      // arceaux à vélos devant l'abribus
      rackSite = { x: 76.4, z: 40, ry: Math.PI / 2 };
    }

    // --- Arceaux à vélos + vélos (2 dans le parc, 1 sur le trottoir) ---
    {
      const arc = lot(new THREE.TorusGeometry(0.4, 0.025, 6, 14, Math.PI), new THREE.MeshStandardMaterial({ color: 0xaab0b8, roughness: 0.4, metalness: 0.6 }));
      const roue = lot(new THREE.TorusGeometry(0.34, 0.03, 6, 16), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 }));
      const rack = (cx, cz, ry) => {
        for (let k = 0; k < 4; k++) {
          const lz = (k - 1.5), [ax, az] = loc(cx, cz, ry, 0, lz); arc(ax, 0, az, 1, 1.6, 1, ry);
          if (Math.random() < 0.8) {
            const bz = lz + (k % 2 ? -0.18 : 0.18), co = hasard([0xd03030, 0x2a6ad0, 0xe0b020, 0x30a060, 0x8a8a90, 0x202020]);
            const B = (lx, y, sx, sy, sz, rz) => { const [x, z] = loc(cx, cz, ry, lx, bz); pB(x, y, z, sx, sy, sz, ry, co, 0, rz || 0); };
            [-0.55, 0.55].forEach(lx => { const [x, z] = loc(cx, cz, ry, lx, bz); roue(x, 0.34, z, 1, 1, 1, ry); });
            B(0, 0.38, 1.1, 0.035, 0.035); B(-0.1, 0.72, 0.7, 0.035, 0.035); B(-0.38, 0.55, 0.035, 0.4, 0.035); B(0.45, 0.6, 0.035, 0.6, 0.035, -0.25); B(0.5, 0.92, 0.04, 0.04, 0.42); B(-0.4, 0.78, 0.22, 0.04, 0.1);
          }
        }
        const al = Math.abs(Math.sin(ry)) > 0.5;
        ob(cx, cz, al ? 2.1 : 0.8, al ? 0.8 : 2.1);
      };
      for (let j = 0; j < 2; j++) { const q = pres2(4.3, 7, 2.6, 0, 0, 55); if (q) { const ry = Math.random() < 0.5 ? 0 : Math.PI / 2; rack(q.x, q.z, ry); } }
      if (rackSite) rack(rackSite.x, rackSite.z, rackSite.ry);
    }

    // --- Chariots de vendeur près du carrefour : hot-dog (rouge) et glaces (turquoise), parasol rayé ---
    {
      const tRaye = cv(320, 16, (g, w, h) => { for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#fff' : '#9a9a9a'; g.fillRect(i * 32, 0, 32, h); } });
      const para = lot(new THREE.ConeGeometry(1.5, 0.55, 10, 1, true), matT(tRaye, 0xdddddd, { side: THREE.DoubleSide }));
      [[0xc03a2a, 0xe03030], [0x2a9ab0, 0x30b8d0]].forEach(([cc, cp], n) => {
        const q = pres2(4.4, 9, 1.8, n ? -4 : 3, n ? -7 : -6, 16) || pres2(4.4, 12, 1.8, 0, 0, 30); if (!q) return;
        const ry = vers(q.x, q.z), P = (lx, lz) => loc(q.x, q.z, ry, lx, lz);
        pB(q.x, 0.75, q.z, 1.7, 0.9, 0.9, ry, cc); pB(q.x, 1.22, q.z, 1.8, 0.06, 1, ry, 0xc8ccd0);
        let [x, z] = P(0.3, 0.1); vB(x, 1.5, z, 1.2, 0.4, 0.6, ry);
        [-0.9, 0.9].forEach(lx => { [x, z] = P(lx, 0); pC(x, 0.25, z, 0.5, 0.08, 0.5, ry, 0x1a1a1a, 0, Math.PI / 2); });
        [x, z] = P(0, -0.9); pB(x, 0.7, z, 0.05, 0.05, 0.9, ry, 0x6a6e74);
        [x, z] = P(-0.6, -0.3); pC(x, 1.8, z, 0.04, 1.2, 0.04, 0, 0x8a8e94); para(x, 2.4, z, 1, 1, 1, 0, cp);
        [x, z] = P(0.1, 0.5); pB(x, 1.0, z, 0.9, 0.4, 0.04, ry, 0xf0e0b0);
        ob(q.x, q.z, 1, 1); ombres.push({ x: q.x + 0.4, z: q.z - 0.2, rx: 1.4, rz: 1.1 });
      });
    }

    // --- Feux tricolores et feux piétons au passage piéton ---
    [[79.6, -56.8, 0], [79.6, -63.4, Math.PI], [89.6, -56.8, 0], [89.6, -63.4, Math.PI]].forEach(([x, z, ry]) => {
      pC(x, 1.7, z, 0.1, 3.4, 0.1, 0, 0x2a2d32);
      const [hx, hz] = loc(x, z, ry, 0, 0.2); pB(hx, 3.0, hz, 0.3, 0.9, 0.28, ry, 0x16181a);
      const [lx, lz] = loc(x, z, ry, 0, 0.35);
      lB(lx, 3.3, lz, 0.16, 0.16, 0.04, ry, 0x401010); lB(lx, 3.0, lz, 0.16, 0.16, 0.04, ry, 0x4a3410); lB(lx, 2.7, lz, 0.16, 0.16, 0.04, ry, 0x30e060);
      const [px, pz] = loc(x, z, ry + Math.PI / 2, 0, 0.2); pB(px, 2.1, pz, 0.26, 0.3, 0.2, ry + Math.PI / 2, 0x16181a);
      const [qx, qz] = loc(x, z, ry + Math.PI / 2, 0, 0.32); lB(qx, 2.15, qz, 0.14, 0.18, 0.03, ry + Math.PI / 2, 0xff3a2a);
      ob(x, z, 0.2, 0.2);
    });

    // --- Lampadaires de rue, poteaux électriques et fils lointains ---
    for (let z = -84; z <= 84; z += 24) { pC(90.2, 3.6, z, 0.12, 7.2, 0.12, 0, 0x5a5f66); pB(89.4, 7.2, z, 1.7, 0.08, 0.1, 0, 0x5a5f66); lB(88.7, 7.12, z, 0.5, 0.08, 0.22, 0, 0xfff2c0); ob(90.2, z, 0.15, 0.15); }
    {
      const wires = [], east = [], west = [];
      for (let z = -88; z <= 88; z += 22) east.push({ x: 92.8, z });
      for (let z = -80; z <= 80; z += 26) west.push({ x: -88, z });
      [east, west].forEach(row => {
        row.forEach(p => { wC(p.x, 4.75, p.z, 0.24, 9.5, 0.24, 0); wB(p.x, 9.2, p.z, 2.2, 0.12, 0.12, 0); ob(p.x, p.z, 0.2, 0.2); });
        for (let i = 0; i < row.length - 1; i++) [-0.9, 0, 0.9].forEach(o => {
          for (let j = 0; j < 8; j++) { const t0 = j / 8, t1 = (j + 1) / 8, a = row[i], b = row[i + 1];
            wires.push(a.x + o, 9.2 - 3.6 * t0 * (1 - t0), a.z + (b.z - a.z) * t0, a.x + o, 9.2 - 3.6 * t1 * (1 - t1), a.z + (b.z - a.z) * t1); }
        });
      });
      const gw = new THREE.BufferGeometry(); gw.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
      s.add(new THREE.LineSegments(gw, new THREE.LineBasicMaterial({ color: 0x1a1a1e })));
    }

    // --- Panneaux d'affichage au-delà de la route ---
    {
      const affiche = (w, h, c1, c2, titre, sous) => cv(512, 230, (g, W, H) => { const d = g.createLinearGradient(0, 0, W, H); d.addColorStop(0, c1); d.addColorStop(1, c2); g.fillStyle = d; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 64px sans-serif'; g.fillText(titre, W / 2, 110); g.font = '28px sans-serif'; g.fillText(sous, W / 2, 165); });
      [[-35, 'AIR PUR 2046', 'Un Poumon-Filtre par quartier', '#1f8a5a', '#0f3a6a'], [45, 'VILLE QUI RESPIRE', 'Plantons, filtrons, respirons', '#e08a2a', '#a02a4a']].forEach(([z, t1, t2, c1, c2]) => {
        const t = affiche(8, 3.6, c1, c2, t1, t2);
        const m = new THREE.Mesh(new THREE.BoxGeometry(8, 3.6, 0.25), [0, 1, 2, 3, 4, 5].map(i => i === 4 ? matT(t, 0x2a8a5a) : new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.6, metalness: 0.4 })));
        m.position.set(97, 7.2, z); m.rotation.y = -Math.PI / 2; s.add(m);
        pC(97, 2.7, z - 2.5, 0.25, 5.4, 0.25, 0, 0x5a5f66); pC(97, 2.7, z + 2.5, 0.25, 5.4, 0.25, 0, 0x5a5f66); ob(97, z, 0.4, 3);
      });
    }

    // --- Mur de béton bas et mur graffité ---
    {
      const tGraf = cv(512, 128, (g, w, h) => {
        g.fillStyle = '#8c8c88'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(' + ((Math.random() * 60) | 0) + ',' + ((Math.random() * 60) | 0) + ',' + ((Math.random() * 60) | 0) + ',0.1)'; g.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 60, 10 + Math.random() * 20); }
        g.textAlign = 'center'; g.font = 'italic bold 70px Impact, sans-serif'; g.lineWidth = 8; g.strokeStyle = '#1a1a2a';
        [['AIR', 90, 0xff3aa0], ['LIBRE', 280, 0x30d0ff], ['2046', 450, 0xf0e030]].forEach(([tx, x, c]) => { g.strokeText(tx, x, 85); g.fillStyle = '#' + c.toString(16).padStart(6, '0'); g.fillText(tx, x, 85); g.fillStyle = g.strokeStyle; g.fillRect(x - 40, 90, 3, 25); });
        g.strokeStyle = '#7ad04a'; g.lineWidth = 5; g.beginPath(); g.moveTo(10, 120); g.bezierCurveTo(120, 100, 200, 125, 300, 108); g.bezierCurveTo(380, 95, 450, 120, 502, 104); g.stroke();
      });
      const q = pres2(5.5, 10, 5, 0, 0, 70);
      if (q) {
        const p = (() => { let b = null, d = 1e9; for (const P of pts) for (let i = 0; i < P.length; i += 2) { const e = Math.hypot(P[i].x - q.x, P[i].z - q.z); if (e < d) { d = e; b = P[i]; } } return b; })();
        const dx = p.x - q.x, dz = p.z - q.z, along = Math.abs(dx) > Math.abs(dz);
        const ry = along ? (dx > 0 ? Math.PI / 2 : -Math.PI / 2) : (dz > 0 ? 0 : Math.PI);
        const g1 = new THREE.Mesh(new THREE.BoxGeometry(8, 1.5, 0.3), matT(tGraf, 0x8c8c88, { roughness: 0.9 }));
        g1.position.set(q.x, 0.75, q.z); g1.rotation.y = ry; s.add(g1);
        ob(q.x, q.z, along ? 0.25 : 4, along ? 4 : 0.25); ombres.push({ x: q.x + 0.4, z: q.z - 0.3, rx: along ? 0.6 : 4.2, rz: along ? 4.2 : 0.6 });
        const [wx, wz] = along ? [q.x, q.z + 6] : [q.x + 6, q.z];
        if (bonB(wx, wz, 2.5)) {
          const w2 = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 0.4), pbr('beton', 2, 1, { couleur: 0xd0d0c8, repli: 0x9b9a96, relief: 1.5 }));
          w2.position.set(wx, 0.5, wz); w2.rotation.y = ry; s.add(w2);
          ob(wx, wz, along ? 0.3 : 2, along ? 2 : 0.3);
        }
      }
    }

    // matérialisation des lots instanciés
    lots.forEach(Lt => {
      if (!Lt.a.length) return;
      const im = inst(Lt.geo, Lt.m, Lt.a.length);
      Lt.a.forEach((e, i) => { poser(im, i, e[0], e[1], e[2], e[3], e[4], e[5], e[8], e[6], e[9]); if (e[7] !== undefined) im.setColorAt(i, col.setHex(e[7])); });
      s.add(im);
    });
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
  const imm = [];
  for (let i = 0; i < 16; i++) {
    const ang = -Math.PI * 0.95 + i * (Math.PI * 1.9 / 15) + alea(-0.05, 0.05);
    const R = alea(105, 135), w = alea(14, 26), h = alea(35, 85), d = alea(14, 24);
    const b = boite(w, h, d, i % 3 === 2 ? matImmBeton : matVerre, Math.cos(ang) * R, h / 2, Math.sin(ang) * R - 20, s);
    b.rotation.y = alea(0, 1); imm.push({ x: b.position.x, z: b.position.z, m: Math.max(w, d) });
    boite(w * 0.6, 3, d * 0.6, matToit, b.position.x, h + 1.5, b.position.z, s).rotation.y = b.rotation.y;
  }

  // Immeubles supplémentaires, plus proches et plus nombreux (mêmes textures de fenêtres), en 3 InstancedMesh
  {
    const gb = new THREE.BoxGeometry(1, 1, 1), nv = [], ng = [], res = [];
    for (let n = 0; n < 2500 && nv.length + ng.length < 30; n++) {
      const ang = alea(0, 6.2832), w = alea(14, 26), h = alea(28, 78), d = alea(14, 24), R = alea(92, 125), m = Math.max(w, d);
      const x = Math.cos(ang) * R, z = Math.sin(ang) * R - 10;
      if (Math.max(Math.abs(x), Math.abs(z)) - 0.75 * m < 86 || (x > 60 && x - 0.8 * m < 99)) continue;
      if (imm.some(o => Math.hypot(o.x - x, o.z - z) < 0.55 * (o.m + m))) continue;
      imm.push({ x, z, m });
      (res.length % 3 === 2 ? ng : nv).push({ x, z, w, h, d, ry: alea(0, 1.5) }); res.push(1);
    }
    [[nv, matVerre], [ng, matImmBeton]].forEach(([L, mt]) => {
      if (!L.length) return;
      const im = inst(gb, mt, L.length), toit = inst(gb, matToit, L.length);
      L.forEach((b, i) => {
        poser(im, i, b.x, b.h / 2, b.z, b.w, b.h, b.d, 0, b.ry, 0); im.setColorAt(i, col.setScalar(0.75 + Math.random() * 0.25));
        poser(toit, i, b.x, b.h + 1.5, b.z, b.w * 0.6, 3, b.d * 0.6, 0, b.ry, 0);
      });
      s.add(im, toit);
    });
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
          if (Math.abs(nx) < RAYON && Math.abs(nz) < RAYON && distChemin(nx, nz) > 2.5 && horsEtang(nx, nz, 1) && libre(nx, nz, 1)) { tx = nx; tz = nz; }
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
    evitePos: posFiltres.map(f => ({ x: f[0], z: f[1], r: RF + 1 })),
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
    borne(...pres(f0[0], f0[1], RF + 2.5), 'pub', 'POUMON-FILTRE · A');
    borne(...pres(ETANG.x, ETANG.z, ETANG.r + 1.5), 'air', 'ÉTANG · AIR FRAIS');       // sur la berge, côté chemin
    borne(...pres(f1[0], f1[1], RF + 2.5), 'air', 'POUMON-FILTRE · B');
  }

  return {
    nom: 'Mi-urbain', s, obstacles, arbres, mobiles,
    spawn: new THREE.Vector3(2, 0, 22),
    rayon: RAYON, pmBase: 24, tauxPic: 0.008, fogBase: 0.0025, fogParPm: 0.00012,
  };
}
