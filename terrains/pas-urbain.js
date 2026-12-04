function terrainPasUrbain(ctx) {
  const { THREE, mat, boite, alea, arbreFiltre } = ctx;
  const s = new THREE.Scene();
  const obstacles = [], arbres = [], mobiles = [];
  const RAYON = 45;
  const DOM = typeof document !== 'undefined';
  const pmNow = ctx.pm || (() => 10);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const bruit = (x, z) => Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.05) + 0.5 * Math.sin(x * 0.11 + z * 0.09 + 2) + 0.25 * Math.sin(x * 0.23 - z * 0.19);
  const pick = a => a[Math.floor(alea(0, a.length)) % a.length];
  const rgb = (r, g, b) => new THREE.Color().setRGB(r, g, b);
  // matériau PBR texturé (toujours avec repli) ; ton() teinte la texture par multiplicateurs linéaires (peut dépasser 1)
  const pbr = (nom, rx, ry, o = {}) => ctx.tex ? ctx.tex.pbr(nom, rx, ry, o) : mat(o.repli !== undefined ? o.repli : 0x808080, o.rugosite !== undefined ? o.rugosite : 0.9);
  const ton = (m, r, g, b) => { if (m.map) m.color.setRGB(r, g, b); return m; };
  // textures canvas locales (null sans DOM)
  const canevas = (w, h, dessin, repete) => {
    if (!DOM) return null;
    const c = document.createElement('canvas'); c.width = w; c.height = h; dessin(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const radial = (n, stops) => canevas(n, n, (g, w) => { const d = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); stops.forEach(([o, c]) => d.addColorStop(o, c)); g.fillStyle = d; g.fillRect(0, 0, w, w); });
  const texOmbre = radial(64, [[0, 'rgba(0,0,0,0.9)'], [0.55, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]);
  const texSoleil = radial(128, [[0, 'rgba(255,255,245,1)'], [0.12, 'rgba(255,248,210,0.95)'], [0.3, 'rgba(255,225,150,0.35)'], [1, 'rgba(255,210,120,0)']]);
  const texHalo = radial(128, [[0, 'rgba(255,235,180,0.5)'], [0.4, 'rgba(255,225,160,0.14)'], [1, 'rgba(255,220,150,0)']]);
  const texBrume = radial(64, [[0, 'rgba(235,242,248,0.85)'], [0.5, 'rgba(235,242,248,0.4)'], [1, 'rgba(235,242,248,0)']]);
  const texRai = canevas(64, 256, (g, w, h) => {
    let d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(255,245,210,0)'); d.addColorStop(0.35, 'rgba(255,245,210,0.9)'); d.addColorStop(1, 'rgba(255,245,210,0)');
    g.fillStyle = d; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in';
    d = g.createLinearGradient(0, 0, w, 0); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(0.5, 'rgba(0,0,0,1)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, w, h);
  });
  const texHerbe = canevas(128, 128, (g, n) => {
    for (let i = 0; i < 22; i++) {
      const bx = 6 + alea(0, 1) * (n - 12), tx = bx + alea(-0.5, 0.5) * 34, ty = n * (0.05 + alea(0, 0.6)), my = (n + ty) / 2, w = 2 + alea(0, 3);
      const d = g.createLinearGradient(0, n, 0, ty); d.addColorStop(0, 'rgb(45,85,25)'); d.addColorStop(0.6, 'rgb(110,160,50)'); d.addColorStop(1, i % 7 === 0 ? 'rgb(200,190,100)' : 'rgb(170,210,90)');
      g.fillStyle = d; g.beginPath(); g.moveTo(bx - w, n); g.quadraticCurveTo(bx, my, tx, ty); g.quadraticCurveTo(bx + 1, my, bx + w, n); g.fill();
    }
  });
  const texEau = canevas(256, 256, (g, n) => {
    const d = g.createLinearGradient(0, 0, 0, n); d.addColorStop(0, '#6aa6d8'); d.addColorStop(1, '#d6ebf8'); g.fillStyle = d; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 14; i++) { const x = alea(0, n), y = alea(0, n), r = 14 + alea(0, 30), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,0.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    g.strokeStyle = 'rgba(40,80,120,0.25)'; g.lineWidth = 1; for (let y = 0; y < n; y += 6) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= n; x += 16) g.lineTo(x, y + Math.sin(x * 0.2 + y) * 1.5); g.stroke(); }
  }, true);

  // Clairières du Poumon-Filtre (buttes légèrement surélevées, sommet plat sous tout le bac de rayon RF)
  const RF = arbreFiltre.rayon || 1.6, HF = arbreFiltre.hauteur || 3.6;
  const filtres = [{ x: 8, z: 11, r: RF + 5 }, { x: -25, z: 23, r: RF + 4.5 }];   // le premier à ~28 m devant le spawn (0, 38)
  const bosse = (x, z) => { let m = 0; for (const f of filtres) m = Math.max(m, 0.25 * sm(f.r, RF + 0.5, Math.hypot(x - f.x, z - f.z))); return m; };
  // Terrain presque plat dans la zone jouable, collines au-delà (adoucies au bord du monde)
  const H = (x, z) => {
    const r = Math.hypot(x, z);
    const calme = 0.08 * bruit(x, z) * (1 - sm(40, 55, r));
    const coll = (sm(48, 130, r) * (6 + 9 * (bruit(x * 0.6 + 40, z * 0.6) + 1.2)) + sm(120, 260, r) * 30 * (1 + bruit(z * 0.3, x * 0.3)) + 40 * Math.exp(-(((x + 30) ** 2 + (z + 190) ** 2) / 9000))) * (1 - 0.65 * sm(190, 250, r));
    return calme + coll + bosse(x, z);
  };
  // zones plus sèches (grandes taches)
  const seche = (x, z) => sm(0.4, 0.85, 0.5 + 0.35 * Math.sin(x * 0.05 + 1) * Math.cos(z * 0.06) + 0.25 * Math.sin(x * 0.13 + z * 0.11));

  // Lumières, ciel, brouillard
  s.background = new THREE.Color(0x9ccbf0);
  s.fog = new THREE.FogExp2(0xbfdcf2, 0.0015);
  s.add(new THREE.HemisphereLight(0xcfe6ff, 0x5f8a3a, 1.0));
  const soleil = new THREE.DirectionalLight(0xfff2d8, 2.0);
  soleil.position.set(70, 100, 40);
  s.add(soleil);
  const sd = soleil.position.clone().normalize();

  // Dôme de ciel (rayon 600 < far 700) : dégradé, halo chaud autour du soleil, voile d'horizon
  {
    const R = 600, g = new THREE.SphereGeometry(R, 32, 20), p = g.attributes.position, c = new Float32Array(p.count * 3);
    const haut = new THREE.Color(0x2a6fc8), mid = new THREE.Color(0x6aa8e4), bas = new THREE.Color(0xcfe3f2), chaud = new THREE.Color(0xfff0c8), col = new THREE.Color(), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i), p.getY(i), p.getZ(i)).divideScalar(R); const t = Math.max(0, v.y);
      col.copy(bas).lerp(mid, sm(0, 0.35, t)).lerp(haut, sm(0.3, 1, t) * 0.9);
      col.lerp(chaud, Math.pow(Math.max(0, v.dot(sd)), 10) * 0.55 + Math.pow(Math.max(0, v.dot(sd)), 2) * 0.08);
      c.set([col.r, col.g, col.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const dome = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    dome.renderOrder = -2; s.add(dome);
    // soleil lumineux (sprite) + halo
    const mk = (map, taille, op) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: 0xfff1c8, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: op })); sp.position.copy(sd).multiplyScalar(540); sp.scale.set(taille, taille, 1); sp.renderOrder = -1; s.add(sp); };
    mk(texHalo, 380, 0.9); mk(texSoleil, 95, 1);
    // crête lointaine bleutée (masque le bord du monde)
    const N = 72, pos = [], col2 = [], idx = [], haze = new THREE.Color(0xc2dcee), crete = new THREE.Color(0x8fb0c8);
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2, hh = 38 + 28 * Math.sin(a * 3 + 1) + 14 * Math.sin(a * 7) + 8 * Math.sin(a * 13 + 2), x = Math.cos(a) * 540, z = Math.sin(a) * 540;
      pos.push(x, -12, z, x, hh, z); col2.push(haze.r, haze.g, haze.b, crete.r, crete.g, crete.b);
      if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(col2, 3)); rg.setIndex(idx);
    const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); ring.renderOrder = -1; s.add(ring);
  }

  // Sol vallonné : herbe texturée très répétée + teintes par sommets (taches vives, zones sèches, éloignement)
  {
    const g = new THREE.PlaneGeometry(500, 500, 128, 128); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, c = new Float32Array(p.count * 3), col = new THREE.Color();
    const lush = rgb(1.0, 1.7, 0.7), lush2 = rgb(1.5, 2.2, 0.9), sec = rgb(3.8, 2.0, 1.3), ombre = rgb(0.6, 1.1, 0.6), loin = rgb(1.3, 1.9, 1.7);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = H(x, z); p.setY(i, y);
      const n = 0.5 + 0.5 * Math.sin(x * 0.13 + Math.sin(z * 0.09) * 2) * Math.cos(z * 0.11 + 1);
      col.copy(lush).lerp(lush2, n).lerp(ombre, sm(0.3, 1, bruit(x * 1.7, z * 1.7) * 0.5 + 0.5) * 0.4).lerp(sec, seche(x, z) * 0.75).lerp(loin, sm(60, 250, Math.hypot(x, z)) * 0.55);
      for (const f of filtres) col.lerp(lush2, 0.5 * sm(f.r, 0, Math.hypot(x - f.x, z - f.z)));
      c.set([col.r, col.g, col.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
    const m = pbr('herbe', 166, 166, { rugosite: 1, relief: 0.8, repli: 0x4a8a2a }); m.vertexColors = true;
    s.add(new THREE.Mesh(g, m));
  }

  // Bandes posées sur le sol (chemins, ornières, ruisseau) : bords fondus par alpha de sommet
  const bande = (pts, larg, m, dy, cols, tile, dec = 0) => {
    const pos = [], uv = [], col = [], idx = [], nc = cols.length; let d = 0;
    pts.forEach((q, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      if (i) d += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]);
      cols.forEach(([k, al]) => { const o = larg / 2 * k + dec, x = q[0] - dz * o, z = q[1] + dx * o; pos.push(x, H(x, z) + dy, z); uv.push((k + 1) / 2, d / tile); col.push(1, 1, 1, al); });
      if (i) for (let j = 0; j < nc - 1; j++) { const p0 = (i - 1) * nc + j, n0 = i * nc + j; idx.push(p0, p0 + 1, n0, p0 + 1, n0 + 1, n0); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals();
    m.vertexColors = true; m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
    const o = new THREE.Mesh(g, m); s.add(o); return o;
  };
  const courbe = (pts, n) => { const cv = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(q[0], 0, q[1]))); return cv.getPoints(n).map(v => [v.x, v.z]); };
  const BORD = [[-1, 0], [-0.72, 1], [0.72, 1], [1, 0]];
  const terre = pbr('terre', 1, 1, { rugosite: 1, relief: 1.6, repli: 0x9a7a52 }); ton(terre, 1.6, 1.5, 1.4);
  const orniere = pbr('terre', 1, 1, { rugosite: 1, relief: 2.4, repli: 0x6a5238 }); ton(orniere, 0.9, 0.8, 0.75);
  const chemins = [courbe([[0, 40], [-5, 24], [-2, 8], [3, -2], [4, -9]], 30), courbe([[-4, 22], [-12, 14], [-18, 0], [-22, -14], [-26, -20]], 24), courbe([[-8, 18], [-12, 20], [-16, 21]], 8)];
  const largs = [2.2, 1.8, 1.4];
  chemins.forEach((pts, i) => {
    bande(pts, largs[i], terre, 0.05, BORD, largs[i]);
    for (const sg of [-1, 1]) bande(pts, largs[i] * 0.16, orniere, 0.075, [[-1, 0], [-0.4, 1], [0.4, 1], [1, 0]], largs[i] * 0.5, sg * largs[i] * 0.27);
  });
  // cailloux le long des chemins
  {
    const n = 150, im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.07, 0), pbr('gravier', 1, 1, { rugosite: 1, relief: 1.5, repli: 0x8c8880 }), n), D = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const k = Math.floor(alea(0, 3)) % 3, pts = chemins[k], q = pts[Math.floor(alea(1, pts.length - 1))], x = q[0] + alea(-1, 1) * largs[k] * 0.55, z = q[1] + alea(-1, 1) * largs[k] * 0.55, e = alea(0.5, 1.5);
      D.position.set(x, H(x, z) + 0.04, z); D.rotation.set(alea(0, 3), alea(0, 3), 0); D.scale.set(e, e * 0.6, e * alea(0.8, 1.3)); D.updateMatrix(); im.setMatrixAt(i, D.matrix); im.setColorAt(i, rgb(alea(0.7, 1.2), alea(0.7, 1.1), alea(0.6, 1)));
    }
    s.add(im);
  }

  // Mare réfléchissante + ruisseau (plan lisse, rugosité 0, reflet de ciel factice qui glisse)
  const MARE = { x: 18, z: 22, r: 4.5 };
  const ruisseau = courbe([[21, 20], [27, 16], [31, 9], [37, 6], [44, 4], [52, 0]], 22);
  const eau = new THREE.MeshStandardMaterial({ color: 0x9fd0e6, roughness: 0.25, metalness: 0, map: texEau, emissive: 0x2b7a9a, emissiveIntensity: 0.9 });   // l'eau garde sa couleur : sans reflet d'environnement un plan lisse paraîtrait noir
  if (texEau) texEau.repeat.set(1.5, 1.5);
  if (!texEau) eau.color.set(0x4a86a0);
  {
    let y = -1; for (let k = 0; k < 24; k++) y = Math.max(y, H(MARE.x + Math.cos(k / 24 * 6.28) * MARE.r * 1.2, MARE.z + Math.sin(k / 24 * 6.28) * MARE.r * 1.2));
    y += 0.04;
    const g = new THREE.CircleGeometry(MARE.r, 32); g.rotateX(-Math.PI / 2);
    const pl = new THREE.Mesh(g, eau); pl.position.set(MARE.x, y, MARE.z); s.add(pl);
    const boue = pbr('terre', 3, 3, { rugosite: 1, relief: 1.5, repli: 0x4a3a28 }); ton(boue, 0.7, 0.62, 0.55); boue.polygonOffset = true; boue.polygonOffsetFactor = -1;
    const rg = new THREE.RingGeometry(MARE.r * 0.9, MARE.r * 1.3, 32, 1); rg.rotateX(-Math.PI / 2);
    const rm = new THREE.Mesh(rg, boue); rm.position.set(MARE.x, y - 0.02, MARE.z); s.add(rm);
    obstacles.push({ x: MARE.x, z: MARE.z, w: MARE.r * 0.8, d: MARE.r * 0.8 });
  }
  bande(ruisseau, 1.6, eau, 0.08, [[-1, 0], [-0.6, 1], [0.6, 1], [1, 0]], 3);
  {
    const m = new THREE.Object3D(); m.userData.maj = (dt) => { if (texEau) { texEau.offset.x += dt * 0.012; texEau.offset.y += dt * 0.02; } };
    mobiles.push(m);
  }

  // Poumon-Filtre
  filtres.forEach(f => {
    // posé au point le plus bas du sol sous le bac : aucun bord ne flotte
    let y = H(f.x, f.z); for (let k = 0; k < 16; k++) y = Math.min(y, H(f.x + Math.cos(k * 0.3927) * RF, f.z + Math.sin(k * 0.3927) * RF));
    const a = arbreFiltre(f.x, f.z, s); a.position.y = y;
    arbres.push(a); obstacles.push({ x: f.x, z: f.z, w: RF + 0.1, d: RF + 0.1 });
  });

  // Zones à garder dégagées (cercles)
  const garde = [[0, 32, 6], ...filtres.map(f => [f.x, f.z, RF + 7]), [-27, -24, 9], [-26, 3, 14], [-18, -18, 6], [-2, 8, 4], [-10, 17, 5], [-20, -5, 4],
    [MARE.x, MARE.z, 7], [27, 16, 3], [31, 9, 3], [40, -30, 2.5], [40, -18, 2.5], [40, -6, 2.5], [-21, -27, 3]];
  const libre = (x, z, m = 0) => garde.every(g => Math.hypot(x - g[0], z - g[1]) > g[2] + m);
  const surChemin = (x, z, m = 0) => chemins.some(c => c.some(q => Math.hypot(x - q[0], z - q[1]) < 1.6 + m)) || ruisseau.some(q => Math.hypot(x - q[0], z - q[1]) < 1.4 + m) || Math.hypot(x - MARE.x, z - MARE.z) < MARE.r * 1.3 || filtres.some(f => Math.hypot(x - f.x, z - f.z) < RF + 0.5 + m);

  // Ombres factices (disques doux) : arbres, grange, Poumon-Filtre ; décalées à l'opposé du soleil
  const ombres = [];
  const discG = new THREE.CircleGeometry(1, 16); discG.rotateX(-Math.PI / 2);
  const ombreMat = new THREE.MeshBasicMaterial({ map: texOmbre, color: 0x000000, transparent: true, opacity: texOmbre ? 0.6 : 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  filtres.forEach(f => ombres.push([f.x - 0.06 * HF, f.z - 0.04 * HF, RF * 2.25, RF * 2.25]));

  // Arbres : troncs en écorce + feuillus texturés en plusieurs teintes (InstancedMesh, 2 draw calls)
  {
    const t = [], cim = [];
    const centres = [[22, 10], [30, -20], [-8, -32], [14, 30], [38, 28], [-35, 36], [10, -38], [-40, -10]];
    const pts = [];
    for (let i = 0; i < 9; i++) { let x, z, k = 0; do { x = alea(-42, 42); z = alea(-42, 42); } while (!libre(x, z, 2) && ++k < 30); pts.push([x, z, alea(0.8, 1.3)]); }
    for (const [cx, cz] of centres) for (let j = 0, n = Math.round(alea(3, 6)); j < n; j++) { const x = cx + alea(-5, 5), z = cz + alea(-5, 5); if (Math.abs(x) < 43 && Math.abs(z) < 43 && libre(x, z, 1)) pts.push([x, z, alea(0.8, 1.2)]); }
    for (let i = 0, k = 0; i < 260 && k < 4000; k++) { const x = alea(-260, 260), z = alea(-260, 260), r = Math.hypot(x, z); if (r < 58 || r > 245) continue; const y = H(x, z); if (y < 3 || Math.sin(x * 0.05) * Math.cos(z * 0.04) + alea(-0.5, 0.5) < -0.1) continue; pts.push([x, z, alea(1.8, 3.2)]); i++; }
    const D = new THREE.Object3D(), vert = [rgb(1.3, 2.0, 0.9), rgb(1.6, 2.3, 0.9), rgb(2.0, 2.3, 0.8), rgb(1.0, 1.6, 1.0), rgb(1.4, 1.8, 1.3), rgb(1.2, 1.9, 0.7)], auto = rgb(2.8, 1.9, 0.6), brume = rgb(1.2, 1.7, 1.9);
    for (const [x, z, k] of pts) {
      const y = H(x, z), th = 2.2 * k, r0 = Math.hypot(x, z), loin = sm(60, 250, r0), proche = r0 < 58;
      D.position.set(x, y + th / 2 - 0.1, z); D.rotation.set(0, alea(0, 6), 0); D.scale.set(k, th, k); D.updateMatrix(); t.push(D.matrix.clone());
      const col = (Math.random() < 0.05 ? auto : pick(vert)).clone().lerp(brume, loin * 0.55);
      const nb = proche ? 3 : 2;
      for (let b = 0; b < nb; b++) {
        const r = (b === 0 ? 2.2 : b === 1 ? 1.5 : 1.3) * k;
        D.position.set(x + (b ? alea(-0.8, 0.8) * k : 0), y + th + r * (b ? 1.1 : 0.55) + (b === 2 ? 0.4 * k : 0), z + (b ? alea(-0.8, 0.8) * k : 0));
        D.rotation.set(alea(0, 3), alea(0, 3), 0); D.scale.set(r, r * 0.85, r); D.updateMatrix(); cim.push([D.matrix.clone(), col.clone().multiplyScalar(b === 1 ? 1.12 : b === 2 ? 0.92 : 1)]);
      }
      if (proche) ombres.push([x - 1.4 * k, z - 0.9 * k, 2.6 * k, 2.4 * k]);
      if (Math.abs(x) < 46 && Math.abs(z) < 46) obstacles.push({ x, z, w: 0.3 * k, d: 0.3 * k });
    }
    const ecorce = pbr('ecorce', 1, 2, { rugosite: 1, relief: 2, repli: 0x6b4a2b }); ton(ecorce, 1.7, 1.6, 1.5);
    const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.24, 1, 6), ecorce, t.length); t.forEach((m, i) => tr.setMatrixAt(i, m)); tr.frustumCulled = false; s.add(tr);
    const feuille = pbr('feuillage', 2, 2, { rugosite: 0.9, relief: 1.5, repli: 0x3f7a2a });
    const cr = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), feuille, cim.length); cim.forEach(([m, c], i) => { cr.setMatrixAt(i, m); cr.setColorAt(i, c); }); cr.frustumCulled = false; s.add(cr);
    // buissons (touffes de feuillage bas)
    const nbuis = 38, bm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), feuille, nbuis * 3);
    for (let i = 0, c = 0; i < nbuis; i++) {
      let x, z, k = 0; do { x = alea(-43, 43); z = alea(-43, 43); } while ((!libre(x, z, 1) || surChemin(x, z, 1)) && ++k < 30);
      const base = pick(vert).clone().multiplyScalar(alea(0.75, 1));
      for (let b = 0; b < 3; b++) { const r = alea(0.4, 0.8); D.position.set(x + alea(-0.6, 0.6), H(x, z) + r * 0.5, z + alea(-0.6, 0.6)); D.rotation.set(alea(0, 3), alea(0, 3), 0); D.scale.set(r, r * 0.75, r); D.updateMatrix(); bm.setMatrixAt(c, D.matrix); bm.setColorAt(c++, base); }
      ombres.push([x - 0.4, z - 0.3, 1.1, 1.0]);
    }
    s.add(bm);
    // souches
    const ns = 7, sm2 = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.36, 0.5, 8), ecorce, ns);
    for (let i = 0; i < ns; i++) { let x, z, k = 0; do { x = alea(-42, 42); z = alea(-42, 42); } while ((!libre(x, z, 1) || surChemin(x, z, 1)) && ++k < 30); D.position.set(x, H(x, z) + 0.2, z); D.rotation.set(0, alea(0, 6), 0); const e = alea(0.8, 1.4); D.scale.set(e, alea(0.7, 1.3), e); D.updateMatrix(); sm2.setMatrixAt(i, D.matrix); obstacles.push({ x, z, w: 0.35 * e, d: 0.35 * e }); }
    s.add(sm2);
  }

  // Rochers moussus (sommets : gris en bas, mousse en haut)
  {
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, rc = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.8 + 0.3 * Math.sin(x * 3.1 + z * 2.3) * Math.cos(y * 2.7 + x), yy = Math.max(y * k, -0.35);
      p.setXYZ(i, x * k, yy, z * k);
      const mousse = sm(0.1, 0.6, y + 0.25 * Math.sin(x * 5 + z * 4)); rc.set([1 - 0.55 * mousse, 1 - 0.05 * mousse, 1 - 0.7 * mousse], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(rc, 3)); g.computeVertexNormals();
    const m = pbr('gravier', 2, 2, { rugosite: 1, relief: 2.2, repli: 0x8c8880 }); m.vertexColors = true;
    const n = 26, im = new THREE.InstancedMesh(g, m, n), D = new THREE.Object3D(), tons = [rgb(1, 1, 1), rgb(1.25, 1.1, 0.9), rgb(0.7, 0.72, 0.75)];
    for (let i = 0; i < n; i++) {
      let x, z, k = 0; const pres = i < 8;
      do { if (pres) { const a = alea(0, 6.28), r = MARE.r * alea(1.1, 1.5); x = MARE.x + Math.cos(a) * r; z = MARE.z + Math.sin(a) * r; } else { x = alea(-43, 43); z = alea(-43, 43); } } while ((!libre(x, z, 1) && !pres || surChemin(x, z, 0.5) && !pres) && ++k < 30);
      const e = pres ? alea(0.25, 0.6) : alea(0.4, 1.3);
      D.position.set(x, H(x, z) + e * 0.12, z); D.rotation.set(0, alea(0, 6), 0); D.scale.set(e * alea(1, 1.5), e * 0.8, e * alea(0.9, 1.3)); D.updateMatrix(); im.setMatrixAt(i, D.matrix); im.setColorAt(i, pick(tons));
      if (e > 0.8) obstacles.push({ x, z, w: e * 1.1, d: e * 1.0 }); ombres.push([x - 0.3 * e, z - 0.2 * e, e * 1.6, e * 1.4]);
    }
    s.add(im);
  }

  // Mur de pierres sèches
  {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pbr('beton', 1, 1, { rugosite: 1, relief: 2.5, repli: 0x9b9a96 }), 150), D = new THREE.Object3D(); let c = 0;
    for (let row = 0; row < 3; row++) for (let z = -32 + (row % 2 ? 0.45 : 0); z < -4 && c < 150;) {
      const lg = alea(0.55, 1.0), zc = z + lg / 2;
      D.position.set(40 + alea(-0.05, 0.05), H(40, zc) + 0.15 + row * 0.3, zc); D.rotation.set(alea(-0.05, 0.05), alea(-0.08, 0.08), 0); D.scale.set(alea(0.5, 0.62), alea(0.26, 0.33), lg); D.updateMatrix();
      im.setMatrixAt(c, D.matrix); im.setColorAt(c++, rgb(alea(0.55, 0.95), alea(0.52, 0.9), alea(0.48, 0.85))); z += lg + 0.03;
    }
    im.count = c; s.add(im); obstacles.push({ x: 40, z: -18, w: 0.45, d: 14.2 });
  }

  // Herbes hautes et touffes (plans croisés, texture d'herbe alpha) ; ondulent au vent par maj
  {
    const gs = [0, Math.PI / 3, 2 * Math.PI / 3].map(a => { const q = new THREE.PlaneGeometry(1, 1); q.translate(0, 0.5, 0); q.rotateY(a); return q; });
    const P = [], N = [], U = [], I = []; let o = 0;
    for (const q of gs) { P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); U.push(...q.attributes.uv.array); I.push(...Array.from(q.index.array, i => i + o)); o += q.attributes.position.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const vent = { value: 0 };
    const gm = new THREE.MeshStandardMaterial({ map: texHerbe, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });
    if (!texHerbe) gm.color.set(0x5a9a30);
    gm.onBeforeCompile = sh => {
      sh.uniforms.uT = vent;
      sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.27;
        float sw = sin(uT * 1.7 + ph) * 0.2 + sin(uT * 3.3 + ph * 1.7) * 0.06;
        transformed.x += sw * position.y * position.y; transformed.z += sw * 0.6 * position.y * position.y;`);
    };
    const n = 3400, im = new THREE.InstancedMesh(g, gm, n), D = new THREE.Object3D();
    const hautes = []; for (let i = 0; i < 14; i++) hautes.push([alea(-42, 42), alea(-42, 42)]);
    for (let i = 0; i < n; i++) {
      let x, z, k = 0, h, w;
      const haute = i < 420, pre = i < 70;     // 70 roseaux autour de la mare, 350 grandes herbes en touffes
      do {
        if (pre) { const a = alea(0, 6.28), r = MARE.r * alea(1.0, 1.4); x = MARE.x + Math.cos(a) * r; z = MARE.z + Math.sin(a) * r; }
        else if (haute) { const c = pick(hautes); x = c[0] + alea(-3.5, 3.5); z = c[1] + alea(-3.5, 3.5); }
        else { x = alea(-46, 46); z = alea(-46, 46); }
      } while (((!pre && surChemin(x, z)) || Math.abs(x) > 46 || Math.abs(z) > 46 || (!pre && Math.hypot(x + 27, z + 24) < 6.5)) && ++k < 20);
      h = pre ? alea(1.0, 1.6) : haute ? alea(0.9, 1.5) : alea(0.3, 0.8); w = alea(0.6, 1.0) * (haute ? 1.1 : 1);
      D.position.set(x, H(x, z) - 0.02, z); D.rotation.set(0, alea(0, 3), 0); D.scale.set(w, h, w); D.updateMatrix(); im.setMatrixAt(i, D.matrix);
      const se = seche(x, z); im.setColorAt(i, rgb(0.9 + 0.7 * se + alea(-0.1, 0.15), 1.0 + 0.1 * se + alea(-0.1, 0.2), 0.7 + 0.3 * se));
    }
    im.userData.maj = (dt, now) => { vent.value = now / 1000; };
    im.frustumCulled = false; s.add(im); mobiles.push(im);
  }

  // Fleurs sauvages : plaques de couleurs variées sur tiges
  {
    const n = 650, tetes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 5, 3), mat(0xffffff, 0.8), n), tiges = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.012, 1, 3), mat(0x4a7a2a, 1), n), D = new THREE.Object3D();
    const cols = [0xffffff, 0xffe14a, 0xff8fb8, 0xb58cff, 0xe8302a, 0x4a7cff, 0xff9a2a, 0xfff6a0].map(h => new THREE.Color(h));
    const taches = []; for (let i = 0; i < 28; i++) taches.push([alea(-43, 43), alea(-43, 43), pick(cols), pick(cols)]);
    for (let i = 0; i < n; i++) {
      let x, z, k = 0; const t = pick(taches), isole = i % 5 === 0;
      do { x = isole ? alea(-44, 44) : t[0] + alea(-3, 3); z = isole ? alea(-44, 44) : t[1] + alea(-3, 3); } while ((surChemin(x, z) || Math.abs(x) > 45 || Math.abs(z) > 45 || Math.hypot(x + 27, z + 24) < 6.5) && ++k < 15);
      const h = alea(0.2, 0.55), y = H(x, z), r = alea(0.045, 0.085);
      D.rotation.set(0, 0, 0); D.position.set(x, y + h / 2, z); D.scale.set(1, h, 1); D.updateMatrix(); tiges.setMatrixAt(i, D.matrix);
      D.position.set(x, y + h, z); D.scale.set(r, r * 0.6, r); D.updateMatrix(); tetes.setMatrixAt(i, D.matrix); tetes.setColorAt(i, isole ? pick(cols) : (Math.random() < 0.7 ? t[2] : t[3]));
    }
    s.add(tiges); s.add(tetes);
  }

  // Clôtures en bois vieilli
  {
    const posts = [], rails = [], D = new THREE.Object3D();
    const clot = (x1, z1, x2, z2) => {
      const len = Math.hypot(x2 - x1, z2 - z1), n = Math.round(len / 2.4), ang = Math.atan2(-(z2 - z1), x2 - x1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
      for (let i = 0; i <= n; i++) { const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n; D.position.set(x, H(x, z) + 0.6, z); D.rotation.set(0, 0, 0); D.scale.set(1, 1, 1); D.updateMatrix(); posts.push(D.matrix.clone()); }
      for (const hy of [0.5, 0.95]) { D.position.set(cx, H(cx, cz) + hy, cz); D.rotation.set(0, ang, 0); D.scale.set(len, 1, 1); D.updateMatrix(); rails.push(D.matrix.clone()); }
      obstacles.push({ x: cx, z: cz, w: Math.abs(x2 - x1) / 2 + 0.1, d: Math.abs(z2 - z1) / 2 + 0.1 });
    };
    clot(-42, -8, -16, -8); clot(-16, -8, -16, 14); clot(-42, 14, -16, 14); clot(26, -32, 26, -8);
    const bois = pbr('bois', 1, 1, { rugosite: 1, relief: 2, repli: 0x8a6a44 }); ton(bois, 1.7, 1.95, 2.3);
    const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 1.2, 0.14), bois, posts.length); posts.forEach((m, i) => pm.setMatrixAt(i, m)); s.add(pm);
    const rm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.08, 0.05), bois, rails.length); rails.forEach((m, i) => rm.setMatrixAt(i, m)); s.add(rm);
  }

  // Grange : planches rouges patinées, toit de tôle rouillée, pignons, balles de foin
  {
    const g = new THREE.Group(); g.position.set(-27, 0, -24); s.add(g);
    const rouge = pbr('bois', 4, 2, { rugosite: 0.9, relief: 1.8, repli: 0xa8281f }); ton(rouge, 2.7, 0.32, 0.4);
    const blanc = pbr('bois', 1, 1, { rugosite: 0.9, relief: 1, repli: 0xf1ece0 }); ton(blanc, 3.2, 3.0, 2.6);
    const toit = pbr('rouille', 4, 2, { rugosite: 0.7, metal: 0.3, relief: 1.5, repli: 0x4a4a50 }); ton(toit, 1.3, 1.15, 1.05);
    boite(10, 4.5, 7, rouge, 0, 2.25, 0, g);
    for (const sg of [-1, 1]) { const r = boite(10.6, 0.15, 4.4, toit, 0, 5.5, sg * 1.6, g); r.rotation.x = sg * -0.62; r.position.y = 5.5; }
    const sh = new THREE.Shape(); sh.moveTo(-3.5, 4.5); sh.lineTo(3.5, 4.5); sh.lineTo(0, 6.7); sh.closePath();
    const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }); pg.rotateY(Math.PI / 2);
    for (const sx of [-1, 1]) { const m = new THREE.Mesh(pg, rouge); m.position.x = sx * 5 - 0.06; g.add(m); }
    boite(2.6, 3.2, 0.1, blanc, 0, 1.6, 3.55, g);
    const x1 = boite(0.2, 3.7, 0.1, blanc, 0, 1.6, 3.62, g); x1.rotation.z = 0.7;
    const x2 = boite(0.2, 3.7, 0.1, blanc, 0, 1.6, 3.62, g); x2.rotation.z = -0.7;
    boite(1.4, 1.0, 0.1, blanc, 0, 4.3, 3.55, g);
    obstacles.push({ x: -27, z: -24, w: 5.1, d: 3.6 });
    ombres.push([-29.5, -25.5, 8.5, 6.3]);
    // balles de foin
    const bg = new THREE.CylinderGeometry(0.6, 0.6, 0.9, 12); bg.rotateZ(Math.PI / 2);
    const foin = pbr('tissu', 1, 1, { rugosite: 1, relief: 2.5, repli: 0xd9b84e }); ton(foin, 3.2, 2.4, 0.9);
    const bi = new THREE.InstancedMesh(bg, foin, 3), D = new THREE.Object3D();
    [[-21, -28, 0.6, 0.3], [-22.7, -27.2, 0.6, -0.4], [-21.8, -27.6, 1.45, 0.1]].forEach(([x, z, y, a], i) => { D.position.set(x, H(x, z) + y, z); D.rotation.set(0, a, 0); D.updateMatrix(); bi.setMatrixAt(i, D.matrix); });
    s.add(bi); obstacles.push({ x: -21.8, z: -27.5, w: 1.4, d: 1.0 });
    ombres.push([-22.6, -28.3, 2.4, 1.6]);
  }

  // Ombres au sol (un seul InstancedMesh)
  {
    const im = new THREE.InstancedMesh(discG, ombreMat, ombres.length), D = new THREE.Object3D();
    ombres.forEach(([x, z, rx, rz], i) => { D.position.set(x, H(x, z) + 0.06, z); D.rotation.set(0, 0, 0); D.scale.set(rx, 1, rz); D.updateMatrix(); im.setMatrixAt(i, D.matrix); });
    s.add(im);
  }

  // Animaux : un seul maillage fusionné par animal (laine fournie, taches des vaches par couleurs de sommets)
  const M = (x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), new THREE.Vector3(sx, sy, sz));
  const fusion = parts => {
    const P = [], N = [], U = [], C = [], v = new THREE.Vector3();
    for (const [g0, m, cf] of parts) {
      const g = (g0.index ? g0.toNonIndexed() : g0.clone()); g.applyMatrix4(m);
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u.getX(i), u.getY(i)); C.push(...cf(p.getX(i), p.getY(i), p.getZ(i))); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
  };
  const sph = new THREE.SphereGeometry(1, 10, 8), sph2 = new THREE.SphereGeometry(1, 6, 5), bx = new THREE.BoxGeometry(1, 1, 1);
  const lain = (k) => () => [k, k, k * 0.97], fixe = (r, g, b) => () => [r, g, b];
  const geoMouton = fusion([
    [sph, M(0, 0.72, 0, 0.55, 0.4, 0.4), lain(1)],
    ...Array.from({ length: 11 }, () => [sph2, M(alea(-0.45, 0.4), alea(0.62, 1.0), alea(-0.3, 0.3), 0.21, 0.19, 0.21), lain(alea(0.88, 1))]),
    ...[[0.28, 0.15], [0.28, -0.15], [-0.28, 0.15], [-0.28, -0.15]].map(([x, z]) => [bx, M(x, 0.2, z, 0.09, 0.42, 0.09), fixe(0.1, 0.09, 0.08)]),
  ]);
  const geoTeteMouton = fusion([[sph, M(0, 0, 0, 0.2, 0.17, 0.15), fixe(0.12, 0.1, 0.09)], [bx, M(-0.05, 0.1, 0.17, 0.12, 0.03, 0.08, 0, 0.4), fixe(0.15, 0.12, 0.1)], [bx, M(-0.05, 0.1, -0.17, 0.12, 0.03, 0.08, 0, 0.4), fixe(0.15, 0.12, 0.1)]]);
  const tacheV = (x, y, z) => { const n = Math.sin(x * 2.7 + 1) * Math.sin(y * 3.9 + 0.5) * Math.cos(z * 3.3 + 0.5) + 0.5 * Math.sin(x * 5 + z * 4); const t = sm(0.08, 0.3, n); return [1 - 0.93 * t, 1 - 0.93 * t, 0.97 - 0.9 * t]; };
  const geoVache = fusion([
    [new THREE.SphereGeometry(1, 14, 10), M(0, 1.0, 0, 0.95, 0.5, 0.45), tacheV],
    [sph2, M(-0.35, 0.62, 0, 0.16, 0.12, 0.16), fixe(1, 0.6, 0.6)],
    ...[[0.55, 0.22], [0.55, -0.22], [-0.55, 0.22], [-0.55, -0.22]].map(([x, z]) => [bx, M(x, 0.35, z, 0.13, 0.7, 0.13), (a, y) => y < 0.1 ? [0.1, 0.1, 0.1] : [0.95, 0.93, 0.9]]),
    [bx, M(-0.95, 0.95, 0, 0.04, 0.55, 0.04, 0, 0.15), fixe(0.1, 0.1, 0.1)],
  ]);
  const geoTeteVache = fusion([[bx, M(0, 0, 0, 0.34, 0.3, 0.3), fixe(0.95, 0.93, 0.9)], [bx, M(0.2, -0.06, 0, 0.16, 0.16, 0.26), fixe(1, 0.62, 0.62)], [bx, M(-0.1, 0.18, 0.16, 0.05, 0.12, 0.05), fixe(0.95, 0.9, 0.8)], [bx, M(-0.1, 0.18, -0.16, 0.05, 0.12, 0.05), fixe(0.95, 0.9, 0.8)]]);
  const matLaine = pbr('tissu', 2, 2, { rugosite: 1, relief: 2.5, repli: 0xf4f1e8 }); matLaine.vertexColors = true;
  const matVache = mat(0xffffff, 0.85); matVache.vertexColors = true;
  const matTete = mat(0xffffff, 1); matTete.vertexColors = true;
  const animal = (x, z, vache) => {
    const g = new THREE.Group(), e = alea(0.9, 1.1), L = vache ? 1.0 : 0.6;
    g.add(new THREE.Mesh(vache ? geoVache : geoMouton, vache ? matVache : matLaine));
    const tete = new THREE.Mesh(vache ? geoTeteVache : geoTeteMouton, matTete); const ty = vache ? 1.1 : 0.78; tete.position.set(vache ? 1.15 : 0.62, ty, 0); g.add(tete);
    const ds = new THREE.Mesh(discG, ombreMat); ds.scale.set(L * 1.5, 1, L * 0.9); ds.position.set(-0.15, 0.05, 0); g.add(ds);
    g.scale.setScalar(e); g.position.set(x, H(x, z), z); s.add(g);
    const ph = alea(0, 6), R = alea(1, 2.5), v = alea(0.06, 0.12);
    g.userData.maj = (dt, now) => {
      const t = now / 1000 * v + ph, nx = x + Math.cos(t) * R, nz = z + Math.sin(t * 1.3) * R;
      g.rotation.y = Math.atan2(-(nz - g.position.z), nx - g.position.x);
      g.position.set(nx, H(nx, nz), nz); tete.position.y = ty - 0.25 * Math.max(0, Math.sin(now / 1400 + ph));
    };
    mobiles.push(g);
  };
  for (let i = 0; i < 8; i++) animal(-36 + (i % 4) * 5.5 + alea(-1, 1), -2 + Math.floor(i / 4) * 7 + alea(-1, 1), false);
  for (let i = 0; i < 3; i++) animal(-20 + i * 3, -17 + alea(-2, 2), true);

  // Nuages : cumulus volumineux, base grise et sommets lumineux (un draw call chacun)
  {
    const sg = new THREE.SphereGeometry(1, 8, 6), cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x4a4e58 });
    const D = new THREE.Object3D(), blanc = new THREE.Color(0xffffff), gris = new THREE.Color(0x7d869a), chaud = new THREE.Color(0xfff4e0);
    for (let i = 0; i < 14; i++) {
      const n = 26, w = alea(26, 52), im = new THREE.InstancedMesh(sg, cm, n);
      for (let j = 0; j < n; j++) {
        const u = alea(-1, 1), h = Math.max(0, 1 - Math.pow(Math.abs(u), 1.5) * 0.9) * alea(0.15, 1), r = alea(7, 15) * (1 - Math.abs(u) * 0.3);
        D.position.set(u * w, h * 13, alea(-10, 10)); D.scale.set(r, r * 0.6, r); D.updateMatrix(); im.setMatrixAt(j, D.matrix);
        const lum = Math.min(1, Math.max(0, h * 0.95 + 0.12 + u * 0.08 + alea(-0.08, 0.08)));
        im.setColorAt(j, gris.clone().lerp(blanc, Math.pow(lum, 0.7)).lerp(chaud, lum * lum * 0.35));
      }
      const ang = alea(0, 6.28), d = alea(90, 230);
      im.position.set(Math.cos(ang) * d, alea(75, 125), Math.sin(ang) * d); im.frustumCulled = false;
      const v = alea(1.5, 3.5), premier = i === 0;
      im.userData.maj = (dt) => {
        im.position.x += v * dt; if (im.position.x > 260) im.position.x = -260;
        if (premier) cm.color.setScalar(1 - 0.35 * Math.min(1, Math.max(0, (pmNow() - 10) / 90)));   // ciel plus terne si l'air est pollué
      };
      s.add(im); mobiles.push(im);
    }
  }

  // Brume légère dans les creux (plans doux horizontaux)
  {
    const m = new THREE.MeshBasicMaterial({ map: texBrume, color: texBrume ? 0xdfeaf2 : 0xdfeaf2, transparent: true, opacity: texBrume ? 0.55 : 0.1, depthWrite: false });
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    for (let i = 0, k = 0; i < 8 && k < 200; k++) {
      const a = alea(0, 6.28), r = alea(58, 150), x = Math.cos(a) * r, z = Math.sin(a) * r, y = H(x, z); if (y > 6) continue;
      const q = new THREE.Mesh(g, m), e = alea(80, 150); q.scale.set(e, 1, e * alea(0.6, 1)); q.position.set(x, y + alea(1, 2.2), z); q.rotation.y = alea(0, 3); q.renderOrder = 2; s.add(q); i++;
    }
  }

  // Rais de lumière (plans additifs alignés sur la direction du soleil)
  {
    const m = new THREE.MeshBasicMaterial({ map: texRai, color: 0xfff0c8, transparent: true, opacity: texRai ? 0.16 : 0.03, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const g = new THREE.PlaneGeometry(1, 1), grp = new THREE.Object3D(), q0 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), sd);
    for (let i = 0; i < 9; i++) {
      const len = alea(55, 90), mesh = new THREE.Mesh(g, m), x = alea(-35, 25), z = alea(-35, 25);
      mesh.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(sd, alea(0, 3.14)).multiply(q0)); mesh.scale.set(alea(3, 8), len, 1);
      mesh.position.set(x, 0, z).addScaledVector(sd, len * 0.45); mesh.renderOrder = 3; grp.add(mesh);
    }
    grp.userData.maj = (dt, now) => { m.opacity = (texRai ? 0.12 : 0.03) * (0.75 + 0.25 * Math.sin(now / 2600)) * (0.7 + 0.3 * Math.min(2, pmNow() / 30)); };
    s.add(grp); mobiles.push(grp);
  }

  // Oiseaux : « V » simples, deux ailes qui battent (2 InstancedMesh)
  {
    const tri = sg => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0.18, 0, 0, -0.18, 0, 0, -0.5, 0, sg * 0.95, 0.18, 0, 0, -0.5, 0, sg * 0.95, -0.15, 0, sg * 0.95], 3));
    const mb = new THREE.MeshBasicMaterial({ color: 0x25262c, side: THREE.DoubleSide });
    const nb = 14, gauche = new THREE.InstancedMesh(tri(-1), mb, nb), droite = new THREE.InstancedMesh(tri(1), mb, nb), D = new THREE.Object3D();
    const vols = [[0, 0, 40, 22, 0.12], [-30, 25, 55, 32, -0.09], [20, -40, 35, 16, 0.15]], oi = [];
    for (let i = 0; i < nb; i++) oi.push({ f: vols[i % 3], dx: alea(-4, 4), dz: alea(-4, 4), dh: alea(-3, 3), ph: alea(0, 6.28), fr: alea(7, 10) });
    const maj = (dt, now) => {
      const t = now / 1000;
      for (let i = 0; i < nb; i++) {
        const o = oi[i], [cx, cz, R, h, sp] = o.f, th = t * sp + o.ph * 0.05, x = cx + Math.cos(th) * R + o.dx, z = cz + Math.sin(th) * R + o.dz, sg = sp > 0 ? 1 : -1;
        const ry = Math.atan2(-Math.cos(th) * sg, -Math.sin(th) * sg), a = (0.15 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.4 + o.ph))) * Math.sin(t * o.fr + o.ph);
        D.position.set(x, h + o.dh + Math.sin(t * 0.7 + o.ph) * 2, z); D.scale.set(1, 1, 1);
        D.rotation.set(a, ry, 0, 'YXZ'); D.updateMatrix(); gauche.setMatrixAt(i, D.matrix);
        D.rotation.set(-a, ry, 0, 'YXZ'); D.updateMatrix(); droite.setMatrixAt(i, D.matrix);
      }
      gauche.instanceMatrix.needsUpdate = droite.instanceMatrix.needsUpdate = true;
    };
    gauche.userData.maj = maj; droite.userData.maj = () => {};
    gauche.frustumCulled = droite.frustumCulled = false; maj(0, 0);
    s.add(gauche); s.add(droite); mobiles.push(gauche, droite);
  }

  // Papillons (un InstancedMesh, ailes qui battent)
  {
    const n = 18, g = new THREE.PlaneGeometry(0.22, 0.12); g.rotateX(-Math.PI / 2);
    const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n), D = new THREE.Object3D();
    const cols = [0xffd23a, 0xffffff, 0xff9ad0, 0x7fb6ff].map(h => new THREE.Color(h));
    const home = []; for (let i = 0; i < n; i++) { home.push([alea(-30, 30), alea(-30, 30), alea(0, 6), alea(0.5, 1.2)]); im.setColorAt(i, cols[i % 4]); }
    im.frustumCulled = false;
    im.userData.maj = (dt, now) => {
      const t = now / 1000;
      for (let i = 0; i < n; i++) {
        const [hx, hz, ph, sp] = home[i], x = hx + Math.sin(t * 0.4 * sp + ph) * 4, z = hz + Math.cos(t * 0.33 * sp + ph) * 4;
        D.position.set(x, H(x, z) + 1.1 + Math.sin(t * 2 + ph) * 0.3, z); D.rotation.set(0, t * 0.4 * sp + ph, 0);
        D.scale.set(0.4 + 0.6 * Math.abs(Math.sin(t * 14 + ph)), 1, 1); D.updateMatrix(); im.setMatrixAt(i, D.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    };
    s.add(im); mobiles.push(im);
  }

  return { nom: 'Pas urbain', hauteur: H, s, obstacles, arbres, mobiles, spawn: new THREE.Vector3(0, 0, 38), rayon: RAYON, pmBase: 10, tauxPic: 0.002, fogBase: 0.0015, fogParPm: 0.0002 };
}
