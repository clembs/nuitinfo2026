// Terrain « Très urbain » : marché de nuit futuriste autour d'un rond-point, nuit bleu-violet (réf. Sleeping Dogs, Hong Kong).
// Plan : Poumon-Filtre au centre (0,0) sur un îlot végétalisé (rayon RI), anneau de chaussée 2 voies (RI..RO), trottoir circulaire,
// 4 avenues radiales N/S/E/O (chaussée |off| < 5,8 : 2 voies + stationnement ; trottoirs de 6 m ; façades à |off| = 11,8),
// 4 places piétonnes de marché aux coins (jusqu'à |x|,|z| = 34). Trottoirs et places surélevés de 0,15 m.
function terrainTresUrbain(ctx) {
  const { THREE, mat, boite, alea, arbreFiltre, foule } = ctx;
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x1a1733);
  s.fog = new THREE.FogExp2(0x2a2550, 0.02);

  const hemi = new THREE.HemisphereLight(0x7a74c8, 0x1c1830, 1.15);
  s.add(hemi);
  const dir = new THREE.DirectionalLight(0x9a96e0, 0.85);
  dir.position.set(-20, 40, 10);
  s.add(dir);

  const obstacles = [], arbres = [], mobiles = [];
  const pick = (a) => a[Math.floor(alea(0, a.length)) % a.length];

  // ---------- Plan de la carte ----------
  const RA = arbreFiltre.rayon ?? 5.6, HA = arbreFiltre.hauteur ?? 12.6; // bac du Poumon-Filtre (rayon au sol), hauteur
  const RI = RA + 2;          // îlot central végétalisé
  const RO = RI + 7;          // bord extérieur de l'anneau (2 voies de 3,5 m)
  const AV = 5.8;             // demi-chaussée des avenues : voies |off| < 3,5, stationnement 3,5..5,8
  const FA = AV + 6;          // façades le long des avenues (trottoir de 6 m)
  const P = 34, D = 10;       // places de marché : coins [AV, P]² ; profondeur des immeubles
  const BORD = 64, HT = 0.15; // fin des trottoirs (rue transversale au-delà) ; hauteur des trottoirs
  const ZC = Math.sqrt(RO * RO - AV * AV);
  const QUADS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const BRAS = [[0, -1], [0, 1], [1, 0], [-1, 0]]; // direction sortante des avenues N, S, E, O
  const pt = (d, al, off) => [d[0] * al + d[1] * off, d[1] * al - d[0] * off]; // al le long de l'avenue, off en travers (+ = voie entrante)
  const surTrottoir = (x, z) => Math.abs(x) >= AV && Math.abs(z) >= AV && Math.hypot(x, z) >= RO;
  const ySol = (x, z) => (Math.hypot(x, z) < RI ? 0.22 : surTrottoir(x, z) ? HT : 0);
  const trott = new THREE.Group(); trott.position.y = HT; s.add(trott); // parent des piétons (sur les trottoirs)
  const evite = [{ x: 0, z: 0, r: RO + 1 }]; // zones que les piétons contournent (anneau, étals centraux, mobilier)

  // ---------- Instances : on empile des transformations, puis bake() crée un InstancedMesh par lot ----------
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const lots = [];
  const lot = (geo, m) => { const L = { geo, m, it: [] }; lots.push(L); return L; };
  const put = (L, x, y, z, sx, sy, sz, col, ry = 0, rx = 0, rz = 0) => L.it.push([x, y, z, sx, sy, sz, col, ry, rx, rz]);
  function bake() {
    const e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), p = new THREE.Vector3();
    const sc = new THREE.Vector3(), M = new THREE.Matrix4(), c = new THREE.Color();
    for (const L of lots) {
      if (!L.it.length) continue;
      const im = new THREE.InstancedMesh(L.geo, L.m, L.it.length);
      L.it.forEach((t, i) => {
        e.set(t[8], t[7], t[9]); q.setFromEuler(e);
        M.compose(p.set(t[0], t[1], t[2]), q, sc.set(t[3], t[4], t[5]));
        im.setMatrixAt(i, M); im.setColorAt(i, c.set(t[6]));
      });
      im.frustumCulled = false;
      s.add(im);
    }
  }

  // ---------- Textures canvas (gardées : le banc de test n'a pas de document) ----------
  function rayures(c1, c2) {
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    g.fillStyle = c2; g.fillRect(0, 0, 128, 128);
    g.fillStyle = c1; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 16, 128);
    const tis = T && T.carte('tissu', 1, 1); // trame du tissu (taches, fibres) multipliée sur les rayures
    if (tis && tis.image) { g.globalCompositeOperation = 'multiply'; g.drawImage(tis.image, 0, 0, 128, 128); g.globalCompositeOperation = 'source-over'; }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const bumpPlis = (() => { // relief : plis diagonaux + trame fine
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 9; i++) {
      const x = alea(0, 128), w = alea(6, 16), gr = g.createLinearGradient(x - w, 0, x + w, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, i % 2 ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.save(); g.translate(64, 64); g.rotate(alea(-0.6, 0.6)); g.translate(-64, -64); g.fillStyle = gr; g.fillRect(x - w, -64, 2 * w, 256); g.restore();
    }
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 128; i += 2) { g.fillRect(i, 0, 1, 128); g.fillRect(0, i, 128, 1); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
  })();
  function texBache(c1, c2) {
    const map = rayures(c1, c2);
    const m = new THREE.MeshStandardMaterial({ color: map ? 0xffffff : new THREE.Color(c1).getHex(), roughness: 0.9, side: THREE.DoubleSide });
    if (map) { m.map = map; m.emissiveMap = map; m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 0.22; if (bumpPlis) { m.bumpMap = bumpPlis; m.bumpScale = 2.4; } }
    return m;
  }
  // ---------- Lots ----------
  // Matériaux PBR texturés ; UV en mètres réels (triplanaire par axe dominant) pour que toute boîte instanciée garde une tuile de taille constante.
  const T = ctx.tex;
  function mondeUV(m) {
    if (!m.map) return m;
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      {
        vec4 wp = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        wp = modelMatrix * wp;
        vec3 an = abs(normal);
        vec2 wuv = an.x > 0.5 ? vec2(wp.z, wp.y) : (an.y > 0.5 ? wp.xz : wp.xy);
        #ifdef USE_MAP
          vMapUv = (mapTransform * vec3(wuv, 1.0)).xy;
        #endif
        #ifdef USE_BUMPMAP
          vBumpMapUv = (bumpMapTransform * vec3(wuv, 1.0)).xy;
        #endif
      }`);
    };
    return m;
  }
  const pb = (nom, tuileM, opt) => mondeUV(T ? T.pbr(nom, 1 / tuileM, 1 / tuileM, opt) : mat(opt.repli, opt.rugosite, opt.metal || 0));
  const lBox = lot(unit, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 })); // bâti sombre, mobilier, détails
  const lBrique = lot(unit, pb('brique', 2.4, { rugosite: 0.9, relief: 2, repli: 0x8a6a62 }));
  const lBeton = lot(unit, pb('beton', 4, { rugosite: 0.85, relief: 1.4, repli: 0x8c90a0 }));
  const lCrepi = lot(unit, pb('crepi', 3, { rugosite: 0.95, relief: 1.6, repli: 0x9a98a8 }));
  const lTole = lot(unit, pb('rouille', 2, { rugosite: 0.65, metal: 0.45, relief: 2.2, repli: 0x6d7377 }));  // rideaux, toits
  const lBois = lot(unit, pb('bois', 1, { rugosite: 0.8, relief: 1.8, repli: 0x9a7a4a }));                    // caisses, comptoirs
  const lMetal = lot(unit, pb('beton', 0.6, { rugosite: 0.3, metal: 0.85, relief: 0.6, repli: 0xb0b4bc }));   // clim, poteaux, bacs
  const lPave = lot(unit, pb('pave', 2.4, { rugosite: 0.7, relief: 2, repli: 0x5a5a66 }));                    // trottoirs
  const gCyl = new THREE.CylinderGeometry(1, 1, 1, 8);
  const lCyl = lot(gCyl, pb('rouille', 2.5, { rugosite: 0.5, metal: 0.6, relief: 1, repli: 0x777788 }));      // tuyaux, gouttières, bouches d'égout
  const lLit = lot(unit, new THREE.MeshBasicMaterial({ color: 0xffffff }));                      // fenêtres, néons, lampes
  function texCanvas(n, m, fn) { if (typeof document === 'undefined') return null; const cv = document.createElement('canvas'); cv.width = n; cv.height = m; fn(cv.getContext('2d'), n, m); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
  const texVitre = texCanvas(64, 64, (g, n) => { // ciel/ville reflétés + trait de reflet en biais
    const d = g.createLinearGradient(0, 0, 0, n); d.addColorStop(0, '#2a3470'); d.addColorStop(1, '#0c1030'); g.fillStyle = d; g.fillRect(0, 0, n, n);
    g.fillStyle = 'rgba(160,190,255,0.35)'; g.beginPath(); g.moveTo(8, 0); g.lineTo(26, 0); g.lineTo(6, n); g.lineTo(-12, n); g.fill();
    g.fillStyle = 'rgba(255,160,200,0.18)'; g.beginPath(); g.moveTo(34, 0); g.lineTo(42, 0); g.lineTo(22, n); g.lineTo(14, n); g.fill();
  });
  const mVitre = new THREE.MeshStandardMaterial({ color: texVitre ? 0xffffff : 0x20254a, roughness: 0.1, metalness: 0.5, map: texVitre });
  if (texVitre) { mVitre.emissive = new THREE.Color(0xffffff); mVitre.emissiveMap = texVitre; mVitre.emissiveIntensity = 0.5; }
  const lVitre = lot(unit, mVitre);
  const lMarq = lot((() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; })(), (() => {
    const t = texCanvas(128, 128, (g, n) => { // peinture usée : écaillée, rayée
      g.fillStyle = '#e8e8ee'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(0,0,0,' + alea(0.3, 1) + ')'; g.fillRect(alea(0, n), alea(0, n), alea(1, 7), alea(1, 5)); }
      g.strokeStyle = 'rgba(0,0,0,0.8)'; for (let i = 0; i < 9; i++) { g.lineWidth = alea(1, 3); g.beginPath(); g.moveTo(alea(0, n), alea(0, n)); g.lineTo(alea(0, n), alea(0, n)); g.stroke(); }
    });
    return new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, alphaTest: t ? 0.35 : 0, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  })());
  const plan2 = (rot) => { const g = new THREE.PlaneGeometry(1, 1); if (rot) g.rotateY(Math.PI / 2); return g; };
  const lAffiche = lot(plan2(true), (() => {
    const t = texCanvas(256, 256, (g, n) => { // collage d'affiches déchirées
      for (let i = 0; i < 11; i++) {
        const x = alea(0, n - 90), y = alea(0, n - 90), w = alea(70, 130), h = alea(90, 150), c = pick(['#e8c21c', '#d84a98', '#3a8ae8', '#e8e4d8', '#e8731c', '#58c878']);
        g.fillStyle = c; g.beginPath(); g.moveTo(x, y);
        for (let k = 1; k <= 6; k++) g.lineTo(x + w * k / 6, y + alea(-4, 4));
        g.lineTo(x + w + alea(-3, 3), y + h);
        for (let k = 5; k >= 0; k--) g.lineTo(x + w * k / 6, y + h + alea(-6, 6));
        g.closePath(); g.fill();
        g.fillStyle = 'rgba(20,20,30,0.8)'; g.fillRect(x + 8, y + 10, w * 0.7, 10); g.fillRect(x + 8, y + 28, w * 0.45, 6);
        g.fillStyle = 'rgba(255,255,255,0.6)'; for (let k = 0; k < 4; k++) g.fillRect(x + 8, y + h * 0.5 + k * 9, w * alea(0.4, 0.8), 4);
        g.globalCompositeOperation = 'destination-out'; g.beginPath(); const tx = x + alea(0, w), ty = y + alea(0, h); g.moveTo(tx, ty); for (let k = 0; k < 5; k++) g.lineTo(tx + alea(-30, 30), ty + alea(-30, 30)); g.fill(); g.globalCompositeOperation = 'source-over';
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + h * alea(0.3, 0.8), w, 2); // pli
      }
    });
    return new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, alphaTest: t ? 0.4 : 0, roughness: 0.8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  })());
  const lGraff = lot(plan2(true), (() => {
    const t = texCanvas(256, 128, (g, n, m) => { // tags : traits épais avec contour sombre et coulures
      g.lineCap = g.lineJoin = 'round';
      for (const [w, c] of [[22, '#101018'], [13, '#ffffff']]) {
        g.strokeStyle = c; g.lineWidth = w;
        for (let i = 0; i < 3; i++) { g.beginPath(); const y = 25 + i * 38; g.moveTo(15, y + alea(-8, 8)); g.bezierCurveTo(70, y - 40, 130, y + 40, 240, y + alea(-15, 15)); g.stroke(); }
      }
      g.strokeStyle = '#ffffff'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const x = alea(20, 230); g.beginPath(); g.moveTo(x, alea(30, 90)); g.lineTo(x + alea(-2, 2), alea(95, 125)); g.stroke(); }
    });
    return new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, alphaTest: t ? 0.4 : 0, roughness: 0.7, emissive: 0x111111, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  })());
  const lSph = lot(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); // lampions
  const lFruit = lot(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.05 }));
  const pg = new THREE.CircleGeometry(1, 14); pg.rotateX(-Math.PI / 2);
  const lFlaque = lot(pg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0.3, emissive: 0x101530, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const lBache = [
    lot(unit, texBache('#e8731c', '#e9e4d8')), lot(unit, texBache('#3a63b8', '#e4e8ee')),
    lot(unit, texBache('#c8302a', '#e9e4d8')), lot(unit, texBache('#2f9a5a', '#e4e8ee')),
    lot(unit, texBache('#e8c21c', '#e9e4d8')), lot(unit, texBache('#d84a98', '#e4e8ee')),
  ];
  // enseignes qui clignotent : 3 lots à matériau propre, modulé dans maj
  const lFl = [0, 1, 2].map(() => lot(unit, new THREE.MeshBasicMaterial({ color: 0xffffff })));
  const flk = [1, 1, 1];

  // ---------- Atmosphère : textures douces, sprites, émetteurs de fumée ----------
  function texDoux(blobs) {
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    for (let i = 0; i < blobs; i++) {
      const cx = blobs > 1 ? alea(46, 82) : 64, cy = blobs > 1 ? alea(46, 82) : 64, r = blobs > 1 ? alea(22, 40) : 64;
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      gr.addColorStop(0, 'rgba(255,255,255,' + (blobs > 1 ? 0.5 : 1) + ')');
      gr.addColorStop(blobs > 1 ? 0.5 : 0.25, 'rgba(255,255,255,' + (blobs > 1 ? 0.25 : 0.4) + ')');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    }
    return new THREE.CanvasTexture(cv);
  }
  const texNuage = texDoux(7), texPuff = texDoux(1);
  const lReflet = lot((() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; })(), new THREE.MeshBasicMaterial({ color: 0xffffff, map: texPuff, transparent: true, opacity: texPuff ? 1 : 0.12, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const reflet = (x, z, hex, sz) => put(lReflet, x, ySol(x, z) + 0.03, z, sz, 1, sz, new THREE.Color(hex).multiplyScalar(0.5).getHex()); // lueur colorée au sol sous un néon
  const lLueurV = lot(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, map: texPuff, transparent: true, opacity: texPuff ? 1 : 0.12, blending: THREE.AdditiveBlending, depthWrite: false })); // lueur d'écran sur façade (1 appel pour tous)
  const fbN = texNuage ? 1 : 0.35; // repli sans texture : carrés très peu opaques
  const spr = (tex, hex, add) => new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: hex, transparent: true, opacity: 0, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  const halos = []; // halos lumineux dans le smog
  function halo(x, y, z, hex, grp, size, a = 0.12, b = 0.5) {
    const sp = spr(texPuff, hex, true); sp.position.set(x, y, z); sp.scale.set(size, size, 1); s.add(sp);
    halos.push({ sp, a, b, grp });
  }
  // Câbles en chaînette : tous fusionnés dans un seul maillage (1 appel de dessin)
  const cb = { p: [], n: [], i: [] };
  function cable(x0, y0, z0, x1, y1, z1, sag, r = 0.02) {
    const pts = [];
    for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), z0 + (z1 - z0) * t)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 4, false), off = cb.p.length / 3;
    for (const v of g.attributes.position.array) cb.p.push(v);
    for (const v of g.attributes.normal.array) cb.n.push(v);
    for (const v of g.index.array) cb.i.push(v + off);
    g.dispose();
  }
  const catPt = (x0, y0, z0, x1, y1, z1, sag, t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), z0 + (z1 - z0) * t];
  const emetteurs = []; // fumées : { x,y,z | g,dz, kind, rate, acc }
  const emet = (kind, rate, x, y, z) => emetteurs.push({ kind, rate, x, y, z, acc: Math.random() });

  // Repères locaux de façade : origine sur la façade, x local vers l'intérieur du bâtiment (-x = vers la rue), z local le long.
  // (nx, nz) = normale sortante de la façade (multiple de 90°).
  const cadre = (ox, oz, nx, nz) => { const a = Math.atan2(nz, -nx); return { ox, oz, a, c: Math.cos(a), s: Math.sin(a) }; };
  const wF = (f, lx, lz) => [f.ox + lx * f.c + lz * f.s, f.oz - lx * f.s + lz * f.c];
  const pF = (f, L, lx, y, lz, sx, sy, sz, col, ry = 0, rx = 0, rz = 0) => { const [x, z] = wF(f, lx, lz); put(L, x, y + HT, z, sx, sy, sz, col, ry + f.a, rx, rz); };
  const obsF = (f, lx, lz, w, d) => { const [x, z] = wF(f, lx, lz); obstacles.push(Math.abs(f.s) > 0.5 ? { x, z, w: d, d: w } : { x, z, w, d }); };

  // ---------- Sol : asphalte partout, trottoirs/places extrudés (0,15 m), bordures, îlot central ----------
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), T ? T.pbr('asphalte', 220 / 3.5, 220 / 3.5, { couleur: 0xb4b4cc, rugosite: 0.42, relief: 1.5, repli: 0x2b2b38 }) : mat(0x2b2b38, 0.5));
  sol.rotation.x = -Math.PI / 2; s.add(sol);
  const formes = QUADS.map(([sx, sz]) => { // quart de trottoir : [AV, BORD]² moins le disque de l'anneau ; forme (x, -z) puis rotateX
    const sh = new THREE.Shape(), Q = (x, z) => [sx * x, -sz * z];
    sh.moveTo(...Q(AV, ZC)); sh.lineTo(...Q(AV, BORD)); sh.lineTo(...Q(BORD, BORD)); sh.lineTo(...Q(BORD, AV)); sh.lineTo(...Q(ZC, AV));
    const t0 = Math.atan2(AV, ZC), t1 = Math.atan2(ZC, AV);
    for (let k = 1; k < 24; k++) { const t = t0 + (t1 - t0) * k / 24; sh.lineTo(...Q(RO * Math.cos(t), RO * Math.sin(t))); }
    return sh;
  });
  const gT = new THREE.ExtrudeGeometry(formes, { depth: HT, bevelEnabled: false }); gT.rotateX(-Math.PI / 2);
  s.add(new THREE.Mesh(gT, pb('pave', 2.4, { couleur: 0xb4b4c4, rugosite: 0.7, relief: 2, repli: 0x5a5a66 })));
  // bordures en béton (légèrement en saillie sur la chaussée)
  const hB = HT + 0.02, cB = 0xb8b8c8;
  for (const [sx, sz] of QUADS) {
    put(lBeton, sx * (AV + 0.11), hB / 2, sz * (ZC + BORD) / 2, 0.24, hB, BORD - ZC, cB);
    put(lBeton, sx * (ZC + BORD) / 2, hB / 2, sz * (AV + 0.11), BORD - ZC, hB, 0.24, cB);
  }
  for (let k = 0; k < 96; k++) {
    const t = (k + 0.5) / 96 * Math.PI * 2, r = RO + 0.11, x = r * Math.cos(t), z = -r * Math.sin(t);
    if (Math.abs(x) > AV + 0.4 && Math.abs(z) > AV + 0.4) put(lBeton, x, hB / 2, z, 0.24, hB, r * Math.PI * 2 / 96 + 0.05, cB, Math.atan2(-Math.sin(t), -Math.cos(t)));
  }
  const gIlot = new THREE.CylinderGeometry(RI, RI + 0.05, 0.22, 64); gIlot.translate(0, 0.11, 0);
  s.add(new THREE.Mesh(gIlot, pb('beton', 2, { couleur: 0xb8b8c8, rugosite: 0.85, relief: 1.2, repli: 0x8c90a0 })));
  const gGaz = new THREE.CircleGeometry(RI - 0.3, 64); gGaz.rotateX(-Math.PI / 2); gGaz.translate(0, 0.225, 0);
  s.add(new THREE.Mesh(gGaz, pb('herbe', 1.5, { couleur: 0x7aa88a, rugosite: 0.95, relief: 1.5, repli: 0x2f5a3a })));
  for (let k = 0; k < 30; k++) { // massifs d'arbustes entre le bac et la bordure de l'îlot
    const t = k / 30 * Math.PI * 2 + alea(-0.05, 0.05), r = alea(RA + 0.5, RI - 0.7), sc = alea(0.35, 0.6);
    put(lFruit, r * Math.cos(t), 0.25 + sc * 0.4, r * Math.sin(t), sc, sc * 0.8, sc, pick([0x2f6a3a, 0x3a7a42, 0x2a5a36, 0x4a8a4a]));
  }
  obstacles.push({ x: 0, z: 0, w: RI, d: RI }); // îlot + bac du Poumon-Filtre

  // ---------- Marquages au sol ----------
  const marq = (x, z, w, l, ry, col = 0xc8c8d4) => put(lMarq, x, 0.012, z, w, 1, l, col, ry);
  const RL = RI + 3.5; // séparation des 2 voies de l'anneau
  for (let k = 0; k < 18; k++) { const t = k / 18 * Math.PI * 2; marq(RL * Math.cos(t), -RL * Math.sin(t), 0.12, 2, Math.atan2(-Math.sin(t), -Math.cos(t))); }
  for (let k = 0; k < 64; k++) {
    const t = (k + 0.5) / 64 * Math.PI * 2, ry = Math.atan2(-Math.sin(t), -Math.cos(t));
    for (const r of [RI + 0.3, RO - 0.3]) {
      const x = r * Math.cos(t), z = -r * Math.sin(t);
      if (r < RO - 1 || (Math.abs(x) > AV && Math.abs(z) > AV)) marq(x, z, 0.12, r * Math.PI * 2 / 64 + 0.02, ry);
    }
  }
  for (const d of BRAS) {
    const ry = Math.atan2(d[0], d[1]);
    marq(...pt(d, RO + 4.5, 0), 0.12, 7, ry);                                         // axe continu à l'approche
    for (let al = RO + 10; al < BORD - 1; al += 4) marq(...pt(d, al, 0), 0.12, 2.2, ry); // axe en tirets
    for (const sg of [-1, 1]) {
      marq(...pt(d, (22 + BORD) / 2, sg * 3.5), 0.1, BORD - 22, ry);                   // limite du stationnement
      for (let al = 22; al <= BORD; al += 5.5) marq(...pt(d, al, sg * 4.65), 2.3, 0.1, ry); // cases
    }
    for (let o = -5; o <= 5.01; o += 1) marq(...pt(d, 18, o), 0.5, 3, ry);             // passage piéton
    for (let o = 0.3; o < 3.5; o += 0.9) marq(...pt(d, RO + 0.6, o), 0.5, 0.25, ry);   // cédez-le-passage (voie entrante)
  }
  // bouches d'égout fumantes (chaussée) et flaques
  for (const [i, al, off] of [[0, 30, -0.5], [1, 45, 0.8], [2, 26, 0.2], [3, 52, -0.6], [1, 28, -2]]) {
    const [mx, mz] = pt(BRAS[i], al, off);
    put(lCyl, mx, 0.02, mz, 0.5, 0.04, 0.5, 0x4a4a58); put(lCyl, mx, 0.045, mz, 0.34, 0.01, 0.34, 0x2a2a32);
    put(lFlaque, mx + 0.6, 0.025, mz + 0.3, 0.7, 1, 0.5, 0x3b4a85, alea(0, 3));
    emet('egout', 0.9, mx, 0.15, mz);
  }
  for (let i = 0; i < 30; i++) {
    let x, z;
    if (i % 3) [x, z] = pt(pick(BRAS), alea(16, 62), alea(-5.3, 5.3)); else { const t = alea(0, 6.3), r = alea(RI + 0.8, RO - 0.8); x = r * Math.cos(t); z = r * Math.sin(t); }
    put(lFlaque, x, 0.02, z, alea(0.8, 2.4), 1, alea(0.7, 2), pick([0x3b4a85, 0x6a3b7a, 0x3b6a7a, 0x4a4a90]), alea(0, 3));
  }

  // ---------- Immeubles ----------
  const NEON = [0xff2a3a, 0x2aff7a, 0x2a7bff, 0xff3ac8, 0x2ae6ff, 0xffd02a, 0xff7a1a];
  const sombre = (hex) => new THREE.Color(hex).multiplyScalar(0.16).getHex();
  const FEN_ALLUMEE = [0xffcf70, 0xffe9a8, 0xffb060, 0xffd890];
  const FAC = [
    [lBrique, [0xc8a89a, 0xb89488, 0xa89098, 0xc0a090]],
    [lBeton, [0x9aa0c0, 0x8c94b0, 0xa8a4bc]],
    [lCrepi, [0xb0a8c0, 0xa8b0c4, 0xc0a8a8, 0xb8b0a0]],
  ];
  const COUL_RIDEAU = [0x8a98b8, 0x78a090, 0xb08898, 0xa0a0a8];
  const COUL_ROUILLE = [0xb09a8a, 0xa8a8b0, 0x9a8a80];
  const COUL_TUYAU = [0x8a8a98, 0x7a6a58, 0x6a7a70, 0x9a9aa8];
  const COUL_RIDEAUX_FEN = [0xe86a6a, 0xe8c070, 0x70a0e8, 0xd0d0e0, 0xb070d0];

  function enseigneLame(f, lx, y, lz, w, h, hex) { // plaque perpendiculaire à la façade (vue en marchant) : fond sombre + tubes néon
    const gi = Math.random() < 0.4 ? Math.floor(alea(0, 3)) % 3 : -1, L = gi < 0 ? lLit : lFl[gi];
    pF(f, lBox, lx, y, lz, w, h, 0.2, sombre(hex));
    const [x, z] = wF(f, lx, lz);
    if (halos.length < 8) halo(x, y + HT, z, hex, gi, 4.5);
    reflet(...wF(f, lx - 2.2, lz), hex, 4.5);
    const rows = Math.max(2, Math.floor(h / 0.45));
    for (const fz of [-1, 1]) {
      const zz = lz + fz * 0.115;
      pF(f, L, lx, y + h / 2 - 0.04, zz, w, 0.06, 0.04, hex); pF(f, L, lx, y - h / 2 + 0.04, zz, w, 0.06, 0.04, hex);
      pF(f, L, lx - w / 2 + 0.04, y, zz, 0.06, h, 0.04, hex); pF(f, L, lx + w / 2 - 0.04, y, zz, 0.06, h, 0.04, hex);
      for (let r = 0; r < rows; r++) {
        const gy = y - h / 2 + (r + 0.5) * h / rows, gw = w * alea(0.35, 0.7), gx = lx + alea(-1, 1) * (w - gw - 0.3) / 2;
        pF(f, L, gx, gy, zz, gw, 0.06, 0.03, hex); pF(f, L, gx - gw / 2, gy, zz, 0.06, 0.3, 0.03, hex);
      }
    }
  }
  function enseigneFace(f, lx, y, lz, len, h, hex) { // plaque à plat sur la façade, tubes néon
    const gi = Math.random() < 0.4 ? Math.floor(alea(0, 3)) % 3 : -1, L = gi < 0 ? lLit : lFl[gi], xt = lx - 0.115;
    pF(f, lBox, lx, y, lz, 0.2, h, len, sombre(hex));
    const [x, z] = wF(f, lx - 0.8, lz);
    if (halos.length < 8) halo(x, y + HT, z, hex, gi, 4);
    reflet(...wF(f, lx - 3.2, lz), hex, 5);
    pF(f, L, xt, y + h / 2 - 0.04, lz, 0.04, 0.06, len, hex); pF(f, L, xt, y - h / 2 + 0.04, lz, 0.04, 0.06, len, hex);
    pF(f, L, xt, y, lz - len / 2 + 0.04, 0.04, h, 0.06, hex); pF(f, L, xt, y, lz + len / 2 - 0.04, 0.04, h, 0.06, hex);
    const n = Math.floor(len / 0.6);
    for (let i = 0; i < n; i++) pF(f, L, xt, y + alea(-0.1, 0.1), lz - len / 2 + (i + 0.5) * len / n, 0.03, alea(0.3, 0.65) * h, 0.06, hex);
  }

  const blocs = []; // immeubles : pour poser les grands écrans publicitaires
  let nToit = 0, nClim = 0, nGoutte = 0;
  function immeuble(f, w, h) { // boîte derrière la façade (x local de 0 à D), toit en tôle
    const fac = pick(FAC);
    pF(f, fac[0], D / 2, h / 2, 0, D, h, w - 0.2, pick(fac[1]));
    pF(f, lTole, D / 2, h + 0.06, 0, D + 0.2, 0.12, w, pick(COUL_ROUILLE));
    obsF(f, D / 2, 0, D / 2, w / 2);
    if (Math.random() < 0.5) pF(f, lTole, D / 2 + alea(-2, 2), h + 0.8, alea(-w / 4, w / 4), alea(2, 4), 1.6, alea(2, 4), pick(COUL_ROUILLE)); // réservoir de toit
    if (nToit < 5 && Math.random() < 0.4) { // cheminée / bouche d'extraction qui fume
      const tx = alea(1, 3), tz = alea(-w / 3, w / 3), th = alea(1.8, 3.2);
      pF(f, lBox, tx, h + th / 2, tz, 0.9, th, 0.9, 0x4a4a55); pF(f, lBox, tx, h + th + 0.1, tz, 1.1, 0.2, 1.1, 0x2a2a32);
      const [x, z] = wF(f, tx, tz); emet(Math.random() < 0.5 ? 'chem' : 'vap', alea(0.4, 0.6), x, h + th + 0.4 + HT, z); nToit++;
    }
    const b = { f, w, h, lz: 0 }; blocs.push(b); return b;
  }
  function decoFacade(f, wz, h, b) {
    const q = (L, lx, y, lz, ...r) => pF(f, L, lx, y, lz, ...r);
    // rez-de-chaussée : rideau métallique en tôle rouillée + bandeau lumineux ; gouttière, descentes, tuyau horizontal
    q(lTole, -0.05, 1.4, 0, 0.1, 2.8, wz - 1.5, pick(COUL_RIDEAU));
    q(lLit, -0.06, 3.05, 0, 0.1, 0.14, wz - 2, pick(FEN_ALLUMEE));
    q(lMetal, -0.12, h - 0.1, 0, 0.14, 0.14, wz - 0.4, 0xa0a4b0);
    for (const e of [-1, 1]) if (Math.random() < 0.6) q(lCyl, -0.1, h / 2, e * (wz / 2 - 0.35), 0.07, h, 0.07, pick(COUL_TUYAU));
    q(lCyl, -0.14, alea(3.3, 3.6), 0, 0.05, wz - 1, 0.05, pick(COUL_TUYAU), 0, Math.PI / 2);
    // fenêtres (vitres réfléchissantes ou allumées avec rideaux), climatiseurs, balcons
    const cols = Math.max(2, Math.floor((wz - 1.5) / 2.6));
    for (let k = 0; 4.4 + 3.2 * k < h - 1.5; k++) {
      const wy = 4.4 + 3.2 * k;
      for (let c = 0; c < cols; c++) {
        const wzc = -(cols - 1) * 1.3 + c * 2.6, r = Math.random();
        if (r < 0.35) {
          q(lLit, -0.03, wy, wzc, 0.08, 1.5, 1.3, pick(FEN_ALLUMEE));
          const rc = pick(COUL_RIDEAUX_FEN);
          q(lBox, -0.09, wy + 0.55, wzc, 0.03, 0.4, 1.3, rc);          // cantonnière
          q(lBox, -0.09, wy - 0.1, wzc - 0.52, 0.03, 1.3, 0.28, rc);  // rideau gauche
          q(lBox, -0.09, wy - 0.1, wzc + 0.52, 0.03, 1.3, 0.28, rc);  // rideau droit
        } else q(lVitre, -0.03, wy, wzc, 0.08, 1.5, 1.3, r < 0.4 ? 0xb0d0ff : pick([0xffffff, 0xc0c8ff, 0x90a0e0]));
        q(lBox, -0.1, wy, wzc, 0.03, 1.5, 0.05, 0x1a1a24); q(lBox, -0.1, wy - 0.75, wzc, 0.12, 0.05, 1.5, 0x4a4a58); // meneau + appui
        if (Math.random() < 0.3) {
          q(lMetal, -0.25, wy - 0.7, wzc + 0.95, 0.5, 0.45, 0.8, pick([0xb8bcc4, 0x9aa0a8, 0xcfcfd4])); // climatiseur métal brossé
          q(lBox, -0.25, wy - 0.7, wzc + 0.95, 0.52, 0.2, 0.6, 0x20242c);                                // grille du ventilateur
          if (nGoutte < 10 && Math.random() < 0.4) { // tuyau d'évacuation qui coule jusqu'au sol, trace humide, flaque
            nGoutte++;
            q(lCyl, -0.3, (wy - 0.93) / 2, wzc + 1.3, 0.025, wy - 0.93, 0.025, 0xc8ccd4);
            q(lBox, -0.05, (wy - 0.93) / 2, wzc + 1.3, 0.01, wy - 0.93, 0.2, 0x14161e);
            q(lFlaque, -0.45, 0.01, wzc + 1.3, 0.45, 1, 0.35, 0x4a5a95);
          }
          if (nClim < 3 && Math.random() < 0.25) { const [x, z] = wF(f, -0.6, wzc + 0.95); emet('vap', 0.5, x, wy - 0.5 + HT, z); nClim++; }
        }
        if (k >= 1 && k <= 3 && Math.random() < 0.2) {
          q(lBox, -0.6, wy - 0.85, wzc, 1.2, 0.15, 1.9, 0x2a2a38);
          q(lBox, -1.18, wy - 0.4, wzc, 0.05, 0.85, 1.9, 0x1c1c28);
        }
      }
    }
    // graffitis et affiches déchirées sur les rideaux et les murs bas
    for (let i = Math.floor(alea(0, 3)); i > 0; i--) q(lAffiche, -0.13, alea(1.2, 2.5), alea(-wz / 2 + 1.5, wz / 2 - 1.5), 1, alea(0.8, 1.3), alea(0.7, 1.4), pick([0xffffff, 0xe8e0d0, 0xd0d8f0]), 0, 0, alea(-0.05, 0.05));
    for (let i = Math.floor(alea(0, 3)); i > 0; i--) q(lGraff, -0.13, alea(0.9, 2), alea(-wz / 2 + 2, wz / 2 - 2), 1, alea(0.8, 1.2), alea(1.6, 2.6), pick(NEON), 0, 0, alea(-0.1, 0.1));
    // câble qui pend le long de la façade
    const c0 = wF(f, -0.35, -wz / 2 + 0.2), c1 = wF(f, -0.35, wz / 2 - 0.2);
    cable(c0[0], alea(8, 12), c0[1], c1[0], alea(8, 12), c1[1], alea(0.4, 0.9), 0.025);
    // enseignes
    b.lz = alea(-wz / 3, wz / 3);
    if (Math.random() < 0.8) enseigneLame(f, -0.8, alea(5, 10), b.lz, 1.4, alea(1.6, 3), pick(NEON));
    if (Math.random() < 0.8) enseigneFace(f, -0.2, alea(3.6, 4.4), alea(-1, 1), Math.min(alea(2.5, 4.2), wz - 2), 0.9, pick(NEON));
  }

  // ---------- Étals (contre les façades, sur les trottoirs et les places) ----------
  const COUL_COMPT = [0xd0a070, 0x8aa0d0, 0x90c0a0, 0xd09090];
  const COUL_FRUIT = [0xe8a020, 0xc82820, 0x58b030, 0xe8d040, 0xf07020];
  const COUL_LINGE = [0xe84a4a, 0xf0c030, 0x4a8ae8, 0x58c878, 0xe86ab8, 0xf0f0f0];
  const COUL_SAC = [0xe8e8f0, 0x3a6ad8, 0xd83a3a, 0x20202a, 0xe8c030];
  const COUL_CAISSE = [0xe8d8b8, 0xc8a060, 0x88a8c8];
  const TYPES = ['nourriture', 'fruits', 'poisson', 'linge', 'electro', 'nourriture', 'fruits', 'poisson'];
  const vendeurs = []; let nVend = 0, nLamp = 0, nCuisine = 0;
  function etal(f, zc, W) { // repère de façade ; étal de x local -3,05 (client) à -0,9 (fond)
    const q = (L, X, y, z, ...r) => pF(f, L, X - 7.6, y, z, ...r); // X : ancienne abscisse (façade à 7,6)
    const em = (k, r, X, y, z) => { const [x, zz] = wF(f, X - 7.6, z); emet(k, r, x, y + HT, zz); };
    const bx = 5.2, type = pick(TYPES);
    obsF(f, -1.8, zc, 1.3, W / 2);
    q(lBois, bx, 0.475, zc, 0.9, 0.95, W - 0.4, pick(COUL_COMPT));
    for (const pz of [-1, 1]) for (const px of [4.8, 6.7]) q(lMetal, px, 1.3, zc + pz * (W / 2 - 0.1), 0.06, 2.6, 0.06, 0x9a9eaa);
    // bâche inclinée (rayures le long de la pente) + frange + paroi arrière parfois
    q(pick(lBache), 5.65, 2.55, zc, W + 0.4, 0.05, 2.4, 0xffffff, Math.PI / 2, -0.2);
    q(pick(lBache), 4.55, 2.2, zc, W + 0.4, 0.22, 0.04, 0xffffff, Math.PI / 2);
    if (Math.random() < 0.5) q(pick(lBache), 6.7, 1.5, zc, W - 0.2, 2.2, 0.05, 0xffffff, Math.PI / 2);
    const cz3 = (i) => zc - W / 2 + 0.7 + i * (W - 1.4) / 2;
    if (type === 'fruits') {
      for (let i = 0; i < 3; i++) {
        q(lBois, bx, 1.09, cz3(i), 0.55, 0.28, 0.5, pick(COUL_CAISSE));
        for (let k = 0; k < 4; k++) q(lFruit, bx + alea(-0.15, 0.15), 1.28, cz3(i) + alea(-0.17, 0.17), 0.09, 0.09, 0.09, pick(COUL_FRUIT));
      }
    } else if (type === 'poisson') {
      for (let i = 0; i < 3; i++) {
        q(lMetal, bx, 1.0, cz3(i), 0.75, 0.1, 0.6, 0xc8e0f0);
        for (let k = 0; k < 6; k++) q(lFruit, bx + alea(-0.25, 0.25), 1.08, cz3(i) + alea(-0.22, 0.22), 0.14, 0.04, 0.05, pick([0xc0c8d0, 0xe8a0a0, 0x90a0b0]), alea(0, 3));
      }
      q(lBox, 4.7, 0.2, zc + W / 2 - 0.4, 0.5, 0.4, 0.5, 0x2f6a9a);
      for (let i = 0; i < 5; i++) q(lFruit, 6.5, alea(1.6, 2.1), zc + alea(-W / 2 + 0.3, W / 2 - 0.3), 0.05, 0.28, 0.04, 0xb89a68);
    } else if (type === 'linge') {
      q(lBox, 6.4, 1.95, zc, 0.04, 0.04, W - 0.4, 0x7a7e8a);
      for (let i = 0; i < 9; i++) q(lBox, 6.4, alea(1.4, 1.85), zc + alea(-W / 2 + 0.3, W / 2 - 0.3), 0.03, 0.6, 0.4, pick(COUL_LINGE));
      for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) q(lBox, bx, 1.0 + k * 0.1, cz3(i), 0.55, 0.09, 0.45, pick(COUL_LINGE));
    } else if (type === 'electro') {
      for (let i = 0; i < 3; i++) {
        q(lBox, bx, 1.2, cz3(i), 0.5, 0.5, 0.55, 0x20202a);
        q(lLit, bx - 0.26, 1.25, cz3(i), 0.02, 0.35, 0.42, pick([0x3ac8ff, 0xff3ac8, 0x7aff7a, 0xffd02a]));
      }
      for (let i = 0; i < 4; i++) q(lBox, 6.5, alea(1.3, 2.0), zc + alea(-W / 2 + 0.3, W / 2 - 0.3), 0.03, 0.5, 0.03, 0x15151c);
    } else { // nourriture : grill, woks, marmite, fumées
      q(lBox, bx, 1.05, zc - 0.8, 0.7, 0.2, 0.8, 0x222228);
      q(lLit, bx, 1.17, zc - 0.8, 0.55, 0.03, 0.65, 0xff5a1a);
      for (let i = 0; i < 5; i++) q(lBox, bx + alea(-0.2, 0.2), 1.2, zc - 0.8 + alea(-0.25, 0.25), 0.03, 0.03, 0.45, 0x8a5a30, alea(0, 3));
      q(lFruit, bx, 1.12, zc + 0.8, 0.3, 0.12, 0.3, 0x2a2a30);
      q(lFruit, bx, 1.22, zc, 0.24, 0.24, 0.24, 0xb8bcc4);
      if (nCuisine++ < 12) { em('grill', 1.0, bx, 1.4, zc - 0.8); em('wok', 0.7, bx, 1.35, zc + 0.8); }
    }
    for (let i = 0; i < 3; i++) q(lBox, 6.55, alea(1.5, 2.1), zc + alea(-W / 2 + 0.3, W / 2 - 0.3), 0.03, 0.4, 0.3, pick(COUL_LINGE)); // linge au fond
    q(lLit, 5.6, 2.35, zc, 0.15, 0.1, 0.5, pick([0xffd58a, 0xfff0c0]));
    if (nLamp < 4 && type !== 'linge') { const [x, z] = wF(f, -2, zc); halo(x, 2.3 + HT, z, 0xffc070, -1, 3.2, 0.1, 0.4); nLamp++; }
    // vendeur derrière l'étal (piéton quasi immobile)
    if (nVend < 8 && Math.random() < 0.6) {
      const a = wF(f, -1.65, zc - 0.5), b = wF(f, -1.35, zc + 0.5);
      vendeurs.push(...foule(1, { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]) }, trott, { vitesse: [0.1, 0.25], couleurs: [0xe8e8f0, 0xd0a030, 0xc8302a, 0x3a5a7a] }));
      nVend++;
    }
    // pile de caisses au sol à côté
    if (Math.random() < 0.6) {
      const cz = zc + W / 2 + 0.45, n = 1 + Math.floor(alea(0, 3));
      for (let i = 0; i < n; i++) q(lBois, 5.6, 0.22 + i * 0.44 + 0.1, cz, 0.55, 0.42, 0.5, pick(COUL_CAISSE), alea(-0.1, 0.1));
      obsF(f, -2, cz, 0.3, 0.28);
    }
  }
  function dechets(f, zc) { // poubelle débordante + cartons empilés contre la façade
    pF(f, lMetal, -0.5, 0.55, zc - 0.6, 0.8, 1.0, 0.8, 0x4f7a62); pF(f, lMetal, -0.5, 1.08, zc - 0.6, 0.86, 0.06, 0.86, 0x2c3c34);
    for (let i = 0; i < 4; i++) pF(f, lFruit, -0.5 + alea(-0.2, 0.2), alea(1.15, 1.35), zc - 0.6 + alea(-0.2, 0.2), 0.25, 0.2, 0.25, pick(COUL_SAC));
    obsF(f, -0.5, zc - 0.6, 0.45, 0.45);
    const n = 2 + Math.floor(alea(0, 3));
    for (let i = 0; i < n; i++) pF(f, lBois, -0.55 + alea(-0.05, 0.05), 0.35 + i * 0.5, zc + 0.7 + alea(-0.05, 0.05), alea(0.7, 1), 0.48, alea(0.7, 1), pick([0xd8b888, 0xc8a870, 0xe0c898]), alea(-0.2, 0.2));
    obsF(f, -0.55, zc + 0.7, 0.5, 0.5);
    for (let i = 0; i < 4; i++) pF(f, lFruit, alea(-2.5, -0.3), 0.07, zc + alea(-1.5, 1.5), alea(0.12, 0.25), 0.08, alea(0.12, 0.22), pick(COUL_SAC), alea(0, 3)); // sacs au sol
  }
  function etals(f, len) {
    for (let z = -len / 2 + 0.5; ;) {
      const W = alea(3.2, 4);
      if (z + W > len / 2 - 0.5) break;
      if (Math.random() < 0.72) etal(f, z + W / 2, W); else dechets(f, z + W / 2);
      z += W + alea(1, 1.8);
    }
  }
  function rangee(x0, z0, x1, z1, nx, nz, tag) { // immeubles alignés sur une façade, de (x0,z0) à (x1,z1)
    const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, out = [];
    for (let t = 0; t < len - 0.1;) {
      let w = alea(9, 14); if (len - t - w < 6) w = len - t;
      const f = cadre(x0 + ux * (t + w / 2), z0 + uz * (t + w / 2), nx, nz);
      const b = immeuble(f, w, alea(16, 40)); b.tag = tag;
      decoFacade(f, w, b.h, b); etals(f, w);
      out.push(b); t += w;
    }
    return out;
  }
  for (const [sx, sz] of QUADS) {
    // avenue N/S (façade x = ±FA) ; le pignon du premier immeuble donne sur la place
    const rS = rangee(sx * FA, sz * P, sx * FA, sz * BORD, -sx, 0, 'av');
    const fS = cadre(sx * (FA + D / 2), sz * P, 0, -sz); decoFacade(fS, D, rS[0].h, rS[0]); etals(fS, D);
    rangee(sx * (FA + D), sz * P, sx * P, sz * P, 0, -sz, 'place');
    // avenue E/O (façade z = ±FA) ; pignon sur la place
    const rE = rangee(sx * P, sz * FA, sx * BORD, sz * FA, 0, -sz, 'av');
    const fE = cadre(sx * P, sz * (FA + D / 2), -sx, 0); decoFacade(fE, D, rE[0].h, rE[0]); etals(fE, D);
    rangee(sx * P, sz * (FA + D), sx * P, sz * P, -sx, 0, 'place');
    const hc = alea(18, 34); // bloc d'angle (caché)
    put(lBeton, sx * (P + D / 2), hc / 2, sz * (P + D / 2), D, hc, D, 0x8c94b0); put(lTole, sx * (P + D / 2), hc + 0.06, sz * (P + D / 2), D + 0.2, 0.12, D + 0.2, pick(COUL_ROUILLE));
    obstacles.push({ x: sx * (P + D / 2), z: sz * (P + D / 2), w: D / 2, d: D / 2 });
    // îlot de marché au centre de la place : deux étals dos à dos
    const cx = sx * 23, cz = sz * 23;
    for (const nx of [-1, 1]) etal(cadre(cx, cz, nx, 0), 0, 3.8);
    put(lTole, cx, 2.9 + HT, cz, 2.2, 0.08, 4.4, pick(COUL_ROUILLE));
    evite.push({ x: cx, z: cz, r: 3.8 });
  }
  // fond de chaque avenue : rue transversale (y circulent les voitures) puis rangée d'immeubles, trottoir
  for (const d of BRAS) {
    const ry = Math.atan2(d[0], d[1]);
    const [tx, tz] = pt(d, 75, 0); put(lPave, tx, HT / 2, tz, 90, HT, 3, 0xb4b4c4, ry);
    for (let o = -42; o < 42; o += 12) {
      const h = alea(18, 42), [x, z] = pt(d, 82, o + 6), fac = pick(FAC);
      put(fac[0], x, h / 2, z, 11.8, h, 10, pick(fac[1]), ry);
      for (let k = 0; 4.4 + 3.2 * k < h - 1.5; k++) for (let c = 0; c < 4; c++) if (Math.random() < 0.45) {
        const [wx, wz] = pt(d, 76.95, o + 1.5 + c * 3); put(Math.random() < 0.5 ? lLit : lVitre, wx, 4.4 + 3.2 * k, wz, 1.3, 1.5, 0.08, pick(FEN_ALLUMEE), ry);
      }
    }
  }

  // ---------- Mobilier : lampadaires, bancs ----------
  function lampadaire(x, z, ry) { // ry : bras vers la chaussée
    const y0 = ySol(x, z), ax = Math.sin(ry), az = Math.cos(ry);
    put(lMetal, x, y0 + 0.3, z, 0.3, 0.6, 0.3, 0x4a4e5c);
    put(lMetal, x, y0 + 3, z, 0.12, 6, 0.12, 0x6a6e7c);
    put(lMetal, x + ax * 0.7, y0 + 5.9, z + az * 0.7, 0.08, 0.08, 1.4, 0x6a6e7c, ry);
    put(lLit, x + ax * 1.3, y0 + 5.8, z + az * 1.3, 0.25, 0.08, 0.5, 0xd8f0ff, ry);
    reflet(x + ax * 1.6, z + az * 1.6, 0xb0d8ff, 4);
    obstacles.push({ x, z, w: 0.2, d: 0.2 }); evite.push({ x, z, r: 0.4 });
  }
  function banc(x, z, ry) {
    const c = Math.cos(ry), sn = Math.sin(ry), y0 = ySol(x, z);
    const b = (lx, y, lz, w, h, d, L, col) => put(L, x + lx * c + lz * sn, y0 + y, z - lx * sn + lz * c, w, h, d, col, ry);
    b(0, 0.45, 0, 1.8, 0.08, 0.5, lBois, 0x9a7048); b(0, 0.75, -0.22, 1.8, 0.4, 0.06, lBois, 0x9a7048);
    for (const e of [-0.75, 0.75]) b(e, 0.22, 0, 0.08, 0.44, 0.45, lMetal, 0x5a5e6a);
    obstacles.push({ x, z, w: 0.8, d: 0.8 }); evite.push({ x, z, r: 1 });
  }
  for (const d of BRAS) for (const sg of [-1, 1]) for (let al = 24; al < 62; al += 12) {
    const [x, z] = pt(d, al, sg * (AV + 0.6)); lampadaire(x, z, Math.atan2(-sg * d[1], sg * d[0]));
  }
  for (const [sx, sz] of QUADS) {
    for (const da of [-18, 18]) {
      const t = (45 + da) * Math.PI / 180, x = sx * (RO + 0.8) * Math.cos(t), z = sz * (RO + 0.8) * Math.sin(t);
      lampadaire(x, z, Math.atan2(-x, -z));
    }
    for (const da of [-8, 8]) { // bancs face à l'arbre
      const t = (45 + da) * Math.PI / 180, x = sx * (RO + 3.2) * Math.cos(t), z = sz * (RO + 3.2) * Math.sin(t);
      banc(x, z, Math.atan2(-x, -z));
    }
    for (const o of [-1, 1]) banc(sx * (23 + o * 5.5), sz * (23 - o * 5.5), Math.atan2(-sx * o, sz * o)); // bancs face à l'îlot de marché
  }

  // ---------- Écrans du futur (10 : 4 pubs de façade, 2 totems 'air', 2 pylônes 'mesures', 2 suspendus) ----------
  // Chaque écran = 1 appel de dessin ; cadre, liseré néon, fond et lueur sont instanciés dans les lots existants.
  function poseEcran(type, w, h, x, y, z, ry, hex) {
    const sc = ctx.ecran(w, h, type); sc.position.set(x, y, z); sc.rotation.y = ry; s.add(sc);
    const c = Math.cos(ry), sn = Math.sin(ry);
    const bar = (lo, dx, dy, dz, sx, sy, sz, col) => put(lo, x + dx * c + dz * sn, y + dy, z - dx * sn + dz * c, sx, sy, sz, col, ry);
    for (const v of [-1, 1]) {
      bar(lMetal, 0, v * (h / 2 + 0.025), 0, w + 0.1, 0.05, 0.08, 0x9aa0ae); bar(lMetal, v * (w / 2 + 0.025), 0, 0, 0.05, h + 0.1, 0.08, 0x9aa0ae);
      bar(lLit, 0, v * (h / 2 + 0.07), 0.02, w + 0.16, 0.03, 0.04, hex); bar(lLit, v * (w / 2 + 0.07), 0, 0.02, 0.03, h + 0.16, 0.04, hex);
    }
    bar(lBox, 0, 0, -0.06, w + 0.1, h + 0.1, 0.1, 0x15151c); // boîtier sombre derrière
    bar(lLueurV, 0, 0, -0.13, w * 2.4, h * 2.4, 1, new THREE.Color(hex).multiplyScalar(0.5).getHex());
    return sc;
  }
  // grands panneaux publicitaires 3 x 1,8 m : un par place, sur une façade côté place
  for (const [sx, sz] of QUADS) {
    const b = blocs.filter((q) => q.tag === 'place' && q.h >= 14 && Math.sign(q.f.ox) === sx && Math.sign(q.f.oz) === sz).sort((p, q) => q.w - p.w)[0];
    if (!b) continue;
    const lz = -Math.sign(b.lz || 1) * b.w * 0.25, hex = pick(NEON), [x, z] = wF(b.f, -0.25, lz);
    poseEcran('pub', 3, 1.8, x, alea(6.3, 10) + HT, z, b.f.a - Math.PI / 2, hex);
    reflet(...wF(b.f, -4, lz), hex, 6);
  }
  // diagonales du trottoir circulaire : 2 pylônes 'mesures' (2 x 3 m) et 2 totems 'air', tournés vers l'arbre
  for (const [sx, sz, type] of [[1, 1, 'mesures'], [-1, -1, 'mesures'], [1, -1, 'air'], [-1, 1, 'air']]) {
    const r = RO + 2.5, x = sx * r * Math.SQRT1_2, z = sz * r * Math.SQRT1_2, ux = x / r, uz = z / r, ry = Math.atan2(-x, -z), hex = type === 'air' ? pick(NEON) : 0x6dffb0;
    if (type === 'mesures') {
      poseEcran('mesures', 2, 3, x, 3.3 + HT, z, ry, hex);
      put(lMetal, x + ux * 0.31, 2.7 + HT, z + uz * 0.31, 0.4, 5.4, 0.4, 0x9aa0ae, ry); put(lBeton, x + ux * 0.31, 0.15 + HT, z + uz * 0.31, 1, 0.3, 1, 0x8a8aa8, ry);
      obstacles.push({ x: x + ux * 0.31, z: z + uz * 0.31, w: 0.55, d: 0.55 });
    } else {
      poseEcran('air', 1.4, 1, x, 2.2 + HT, z, ry, hex);
      put(lMetal, x + ux * 0.16, 1.55 + HT, z + uz * 0.16, 0.1, 3.1, 0.1, 0x9aa0ae); put(lMetal, x + ux * 0.12, 0.03 + HT, z + uz * 0.12, 0.5, 0.06, 0.5, 0x6a6e7c);
      put(lLit, x + ux * 0.02, 3.0 + HT, z + uz * 0.02, 0.1, 0.1, 0.1, 0x6dffb0); // LED d'état
      obstacles.push({ x, z, w: 0.3, d: 0.3 });
    }
    reflet(x - ux * 2, z - uz * 2, hex, 4.5);
    evite.push({ x, z, r: 0.9 });
  }
  // 2 écrans suspendus au-dessus des avenues N et S, face au rond-point
  for (const [i, type, w, h] of [[0, 'pub', 2.8, 1.6], [1, 'air', 2.2, 1.6]]) {
    const d = BRAS[i], [x, z] = pt(d, 40, 0), ry = Math.atan2(-d[0], -d[1]), hex = pick(NEON), y = 7.2;
    poseEcran(type, w, h, x, y, z, ry, hex);
    put(lMetal, x, y + h / 2 + 0.2, z, w + 0.2, 0.06, 0.06, 0x9aa0ae, ry);
    for (const v of [-1, 1]) { const a = pt(d, 40, v * (w / 2 + 0.05)), b = pt(d, 40, v * (FA - 0.4)); cable(a[0], y + h / 2 + 0.2, a[1], b[0], 11.5, b[1], 0.25, 0.025); }
    reflet(...pt(d, 37, 0), hex, 7);
  }

  // ---------- Fils en chaînette, lampions rouges, linge ----------
  function guirlande(a, b, y, sag, pas) {
    cable(a[0], y, a[1], b[0], y, b[1], sag);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let u = 0.9; u < L - 0.9; u += pas) {
      const p = catPt(a[0], y, a[1], b[0], y, b[1], sag, Math.min(1, Math.max(0, (u + alea(-0.4, 0.4)) / L)));
      put(lSph, p[0], p[1] - 0.45, p[2], 0.3, 0.4, 0.3, pick([0xff2a1c, 0xff3a22, 0xff6a2a]));
      put(lBox, p[0], p[1] - 0.2, p[2], 0.12, 0.08, 0.12, 0x222222);
    }
  }
  for (const d of BRAS) {
    for (const al of [39, 47, 55]) { const dz = alea(-0.5, 0.5); guirlande(pt(d, al - dz, -FA + 0.4), pt(d, al + dz, FA - 0.4), alea(5.6, 6.6), alea(0.7, 1.2), 2.6); }
    for (let i = 0; i < 2; i++) { const al = alea(36, 62); const a = pt(d, al, -FA + 0.4), b = pt(d, al + alea(-2, 2), FA - 0.4); cable(a[0], alea(8, 13), a[1], b[0], alea(8, 13), b[1], alea(0.5, 1.3), 0.022); }
    { // linge qui sèche
      const al = alea(42, 60), y = alea(8.5, 13), sag = alea(0.4, 0.8), a = pt(d, al, -FA + 0.4), b = pt(d, al, FA - 0.4);
      cable(a[0], y, a[1], b[0], y, b[1], sag);
      for (let o = -FA + 1.4; o < FA - 1.3; o += alea(0.8, 1.4)) { const p = catPt(a[0], y, a[1], b[0], y, b[1], sag, (o + FA - 0.4) / (2 * FA - 0.8)), [lx, lz] = pt(d, al, o); put(lBox, lx, p[1] - 0.4, lz, alea(0.35, 0.55), alea(0.5, 0.9), 0.03, pick(COUL_LINGE), Math.atan2(d[0], d[1])); }
    }
  }
  for (const [sx, sz] of QUADS) { // guirlandes au-dessus des places, d'une façade à l'autre
    guirlande([sx * (FA + D + 3), sz * (P - 0.4)], [sx * (P - 0.4), sz * (FA + D + 3)], alea(6.4, 7), 1.4, 2.4);
    guirlande([sx * (FA + 3), sz * (P - 0.4)], [sx * (P - 0.4), sz * (FA + 3)], alea(6.8, 7.4), 1.8, 2.4);
  }

  // ---------- Rond-point : Poumon-Filtre sur l'îlot, mis en valeur ----------
  const lumVert = new THREE.MeshBasicMaterial({ color: 0x6dffb0 });
  const faisceau = new THREE.MeshBasicMaterial({ color: 0x7dffc0, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(RA + 0.35, 0.05, 6, 64), lumVert);
  anneau.rotation.x = Math.PI / 2; anneau.position.y = 0.27; s.add(anneau);
  const anneau2 = new THREE.Mesh(new THREE.TorusGeometry(RI - 0.15, 0.04, 6, 96), lumVert);
  anneau2.rotation.x = Math.PI / 2; anneau2.position.y = 0.24; s.add(anneau2);
  const fsc = new THREE.Mesh(new THREE.CylinderGeometry(RA * 0.5, RA * 0.5, HA * 1.15, 24, 1, true), faisceau);
  fsc.position.y = HA * 0.575; s.add(fsc);
  halo(0, HA * 0.3, 0, 0x6dffb0, -1, RA * 2.5, 0.3, 0.35);
  const lum = new THREE.PointLight(0x9dffc0, 60 * (HA * 0.1) ** 2, HA * 2.2, 2); lum.position.set(0, HA * 0.45, 0); s.add(lum);
  arbres.push(arbreFiltre(0, 0, s));
  // éclairage coloré des 4 places (4 PointLight + celle de l'arbre = 5)
  QUADS.forEach(([sx, sz], i) => { const l = new THREE.PointLight([0xff3a2a, 0x4a7bff, 0xff5030, 0xff3ac8][i], 45, 20, 2); l.position.set(sx * 23, 5.4, sz * 23); s.add(l); });

  for (const [x, z] of [[16, -84], [-30, 86], [86, 20]]) { // cheminées d'usine au loin
    put(lBrique, x, 24, z, 4, 48, 4, 0x907880); put(lBox, x, 40, z, 4.4, 2, 4.4, 0x8a2a2a);
    emet('usine', 0.5, x, 48.5, z);
  }
  bake();
  if (cb.p.length) { // câbles fusionnés
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(cb.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(cb.n, 3)); g.setIndex(cb.i);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x14141a, roughness: 0.55, metalness: 0.2 })); m.frustumCulled = false; s.add(m);
  }

  // ---------- Voitures : chaussée uniquement ----------
  // Trajet : rue transversale (cachée) -> voie entrante d'une avenue -> anneau (sens antihoraire vu du dessus) -> voie sortante d'une autre avenue -> rue transversale.
  const flotte = [];
  const angBras = (d) => Math.atan2(-d[1], d[0]); // position sur l'anneau : (r cos t, -r sin t), t croissant = antihoraire
  function trajet() {
    const ia = Math.floor(alea(0, 4)) % 4, ib = (ia + 1 + Math.floor(alea(0, 3)) % 3) % 4, da = BRAS[ia], db = BRAS[ib];
    const rl = pick([RI + 1.75, RO - 1.75]), dt = Math.asin(1.75 / rl) + 0.3;
    const pts = [pt(da, 67.5, 36), pt(da, 67.5, 1.75), pt(da, RO + 1, 1.75)];
    const t0 = angBras(da) + dt; let t1 = angBras(db) - dt;
    while (t1 < t0 + 0.3) t1 += Math.PI * 2;
    const n = Math.ceil((t1 - t0) / 0.15);
    for (let k = 0; k <= n; k++) { const t = t0 + (t1 - t0) * k / n; pts.push([rl * Math.cos(t), -rl * Math.sin(t)]); }
    pts.push(pt(db, RO + 1, -1.75), pt(db, 72.5, -1.75), pt(db, 72.5, 36));
    return pts;
  }
  function rouleur(g, depart) {
    const c = { g, pts: trajet(), i: 0, v: alea(5, 7), cur: 1, bloque: 0, force: 0 };
    c.i = Math.min(c.pts.length - 2, Math.floor(depart * (c.pts.length - 1)));
    g.position.set(c.pts[c.i][0], 0, c.pts[c.i][1]);
    g.rotation.y = Math.atan2(c.pts[c.i + 1][0] - c.pts[c.i][0], c.pts[c.i + 1][1] - c.pts[c.i][1]);
    emetteurs.push({ kind: 'ech', rate: 1.3, g, dz: 2.4, y: 0.4, acc: Math.random() });
    g.userData.maj = (dt) => {
      dt = Math.min(Math.max(dt || 0, 0), 0.1);
      const fx = Math.sin(g.rotation.y), fz = Math.cos(g.rotation.y), p = g.position;
      const devant = (x, z, dmax) => { const rx = x - p.x, rz = z - p.z, dd = Math.hypot(rx, rz); return dd < dmax && rx * fx + rz * fz > 0.8 * dd ? dd : Infinity; };
      let f = 1;
      const pj = s.children[nbInit]; // le joueur est le premier enfant ajouté à la scène après la construction
      if (pj && pj.position) { const dd = devant(pj.position.x, pj.position.z, 10); if (dd < Infinity) f = 0.2 + 0.8 * Math.max(0, (dd - 3) / 7); }
      for (const o of flotte) if (o !== c) { const dd = devant(o.g.position.x, o.g.position.z, 9); if (dd < Infinity) f = Math.min(f, Math.max(0, (dd - 5.5) / 3.5)); }
      if (f < 0.1) { c.bloque += dt; if (c.bloque > 2.5) { c.force = 1.5; c.bloque = 0; } } else c.bloque = 0;
      if (c.force > 0) { c.force -= dt; f = Math.max(f, 0.6); } // évite les blocages mutuels à l'insertion
      c.cur += (f - c.cur) * Math.min(1, dt * 3);
      let pas = c.v * c.cur * dt, cible = g.rotation.y;
      while (pas > 0) {
        const q = c.pts[c.i + 1], dx = q[0] - p.x, dz = q[1] - p.z, dd = Math.hypot(dx, dz);
        if (dd > 1e-6) cible = Math.atan2(dx, dz);
        if (dd <= pas) {
          p.x = q[0]; p.z = q[1]; pas -= dd; c.i++;
          if (c.i >= c.pts.length - 1) { c.pts = trajet(); c.i = 0; p.set(c.pts[0][0], 0, c.pts[0][1]); g.rotation.y = cible = Math.atan2(c.pts[1][0] - c.pts[0][0], c.pts[1][1] - c.pts[0][1]); break; }
        } else { p.x += dx / dd * pas; p.z += dz / dd * pas; pas = 0; }
      }
      const da = ((cible - g.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      g.rotation.y += da * Math.min(1, dt * 7);
    };
    s.add(g); mobiles.push(g); flotte.push(c);
  }
  const gRoue = new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10); gRoue.rotateZ(Math.PI / 2);
  const mRoue = mat(0x15151a, 0.9), mFeu = new THREE.MeshBasicMaterial({ color: 0xffe9a0 }), mRouge = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  function camionnette() { // repli si les modèles de voitures ne sont pas chargés
    const g = new THREE.Group();
    boite(1.7, 1.2, 3.6, mat(pick([0xd8d8e0, 0x2f5a8a, 0xb0b030]), 0.5), 0, 1.0, 0, g);
    boite(1.6, 0.55, 1.0, mat(0x14182a, 0.2, 0.5), 0, 1.4, 1.0, g);
    boite(1.5, 0.15, 0.06, mFeu, 0, 0.8, 1.82, g);
    boite(1.5, 0.15, 0.06, mRouge, 0, 0.8, -1.82, g);
    for (const [wx, wz] of [[-0.85, 1.1], [0.85, 1.1], [-0.85, -1.1], [0.85, -1.1]]) { const r = new THREE.Mesh(gRoue, mRoue); r.position.set(wx, 0.35, wz); r.scale.setScalar(1.25); g.add(r); }
    return g;
  }
  const NV = 5;
  for (let k = 0; k < NV; k++) {
    const g = (ctx.voiture && ctx.voiture(k)) || (k < 3 ? camionnette() : null);
    if (g) rouleur(g, k / NV);
  }
  // voitures garées dans les cases de stationnement des avenues (obstacles)
  if (ctx.voiture) {
    const prises = new Set();
    for (let n = 0, essais = 0; n < 6 && essais < 60; essais++) {
      const i = Math.floor(alea(0, 4)) % 4, sg = Math.random() < 0.5 ? -1 : 1, kb = Math.floor(alea(0, 7)) % 7, cle = i + ':' + sg + ':' + kb;
      if (prises.has(cle)) continue;
      const g = ctx.voiture(n + 1); if (!g) break;
      prises.add(cle);
      const d = BRAS[i], [x, z] = pt(d, 22 + 5.5 * (kb + 0.5), sg * 4.65);
      g.position.set(x, 0, z); g.rotation.y = Math.atan2(-sg * d[0], -sg * d[1]); s.add(g); // garée dans le sens de circulation de sa voie
      obstacles.push(d[0] ? { x, z, w: 2.35, d: 1.05 } : { x, z, w: 1.05, d: 2.35 });
      n++;
    }
  }

  // ---------- Petits animaux : rats le long des façades des avenues, pigeons sur les places ----------
  mobiles.push(...vendeurs);
  const mRat = mat(0x3a3636, 0.9), mPig = mat(0x7a7a88, 0.9), mPigT = mat(0x4a5a6a, 0.9);
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(); boite(0.12, 0.1, 0.3, mRat, 0, 0.06, 0, g); boite(0.03, 0.03, 0.2, mRat, 0, 0.05, -0.24, g);
    const d = BRAS[i], off = (i % 2 ? 1 : -1) * (FA - 0.3), st = { v: 0, t: alea(0, 3), dd: 1, al: alea(P + 2, 60) };
    const place = () => { const [x, z] = pt(d, st.al, off); g.position.set(x, HT, z); };
    place();
    g.userData.maj = (dt) => {
      st.t -= dt;
      if (st.t < 0) { st.v = Math.random() < 0.5 ? 0 : alea(1.5, 3); st.dd = Math.random() < 0.5 ? 1 : -1; st.t = alea(0.6, 3); g.rotation.y = Math.atan2(st.dd * d[0], st.dd * d[1]); }
      st.al += st.dd * st.v * dt; if (st.al > 62) st.al = P + 1; else if (st.al < P + 1) st.al = 62;
      place();
    };
    s.add(g); mobiles.push(g);
  }
  QUADS.forEach(([sx, sz]) => {
    const g = new THREE.Group(); boite(0.16, 0.14, 0.28, mPig, 0, 0.17, 0, g); boite(0.1, 0.1, 0.1, mPigT, 0, 0.29, 0.14, g);
    const hx = sx * 17, hz = sz * 29, st = { t: alea(0, 2), vx: 0, vz: 0, ph: alea(0, 6) };
    g.position.set(hx, HT, hz);
    g.userData.maj = (dt, now) => {
      st.t -= dt;
      if (st.t < 0) { const a = alea(0, 6.28), m = Math.random() < 0.5; st.vx = m ? Math.sin(a) * 0.4 : 0; st.vz = m ? Math.cos(a) * 0.4 : 0; st.t = alea(0.8, 3); if (m) g.rotation.y = Math.atan2(st.vx, st.vz); }
      g.position.x = Math.max(hx - 2.5, Math.min(hx + 2.5, g.position.x + st.vx * dt)); g.position.z = Math.max(hz - 1.5, Math.min(hz + 1.5, g.position.z + st.vz * dt));
      g.position.y = HT + ((st.vx || st.vz) ? 0 : Math.max(0, Math.sin(now * 0.012 + st.ph)) * 0.03); // picore
    };
    s.add(g); mobiles.push(g);
  });

  // ---------- Fumées : pool de sprites recyclés ----------
  const KINDS = {
    ech:   { c: [0x2a2a2e, 0x46464c], s: [0.3, 1.5], life: [1.6, 2.6], vy: [0.5, 0.9], op: 0.55 },
    grill: { c: [0x6a6a74, 0x84848c], s: [0.3, 1.9], life: [2.2, 3.4], vy: [0.8, 1.3], op: 0.5 },
    wok:   { c: [0x8a8a92, 0x9a9aa0], s: [0.3, 1.6], life: [1.8, 2.8], vy: [0.9, 1.4], op: 0.4 },
    vap:   { c: [0x9a9aa8, 0xaaaab6], s: [0.4, 2.3], life: [2.5, 3.8], vy: [0.7, 1.2], op: 0.4 },
    egout: { c: [0xb0b0c0, 0xc8c8d8], s: [0.5, 2.8], life: [3, 4.5], vy: [0.5, 0.9], op: 0.38 },
    chem:  { c: [0x3a3632, 0x4a4440], s: [0.9, 5], life: [4, 6], vy: [1, 1.6], op: 0.5 },
    usine: { c: [0x2e2a28, 0x3e3834], s: [3, 15], life: [7, 10], vy: [1.5, 2.3], op: 0.6 },
  };
  const NP = 48, pool = []; let pIdx = 0;
  for (let i = 0; i < NP; i++) { const sp = spr(texPuff, 0x888888, false); sp.visible = false; s.add(sp); pool.push({ sp, on: false, age: 0, life: 1, vx: 0, vy: 0, vz: 0, s0: 1, s1: 1, op: 0 }); }
  function puff(k, x, y, z) {
    const K = KINDS[k];
    for (let j = 0; j < NP; j++) {
      const p = pool[(pIdx + j) % NP];
      if (p.on) continue;
      pIdx = (pIdx + j + 1) % NP;
      p.on = true; p.age = 0; p.life = alea(K.life[0], K.life[1]); p.vy = alea(K.vy[0], K.vy[1]);
      p.vx = alea(-0.15, 0.15); p.vz = alea(0.05, 0.4); p.s0 = K.s[0]; p.s1 = K.s[1] * alea(0.8, 1.2); p.op = K.op;
      p.sp.material.color.setHex(pick(K.c)); p.sp.position.set(x + alea(-0.08, 0.08), y, z + alea(-0.08, 0.08)); p.sp.visible = true;
      return;
    }
  }

  // ---------- Smog : nuages, brume basse, voile haut, poussière ----------
  const nuages = [];
  for (let i = 0; i < 16; i++) {
    const sp = spr(texNuage, pick([0x8a5a30, 0x6e4e34, 0x9a6a38, 0x7a5a46]), false), y = alea(3, 22), sz = alea(12, 34);
    sp.scale.set(sz, sz * alea(0.45, 0.8), 1); sp.position.set(alea(-60, 60), y, alea(-68, 68));
    Object.assign(sp.userData, { vz: alea(-0.6, 0.6), vx: alea(-0.4, 0.4), base: alea(0.3, 0.62) * (y < 6 ? 0.55 : y < 12 ? 0.85 : 1) }); // bas = discret, jouable
    s.add(sp); nuages.push(sp);
  }
  const plan = (y, hex, w) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = y; s.add(m); return m; };
  const brume = [plan(1.0, 0x8a6a48, 150), plan(2.3, 0x7a5c40, 150)], voile = plan(47, 0xb8903a, 240);
  const ND = 600, dPos = new Float32Array(ND * 3);
  for (let i = 0; i < ND; i++) { dPos[i * 3] = alea(-55, 55); dPos[i * 3 + 1] = alea(0.3, 7); dPos[i * 3 + 2] = alea(-55, 55); }
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dMat = new THREE.PointsMaterial({ color: 0xc8b898, size: 0.1, transparent: true, opacity: 0.2, depthWrite: false });
  const poussiere = new THREE.Points(dGeo, dMat); poussiere.frustumCulled = false; s.add(poussiere);

  // teintes dépendantes du smog
  const C = (h) => new THREE.Color(h);
  const cDirA = C(0x9a96e0), cDirB = C(0xd0884c), cHemA = C(0x7a74c8), cHemB = C(0xa8786a), cFogA = C(0x2a2550), cFogB = C(0x4a3426);
  let dens = 0.5;
  const maj = new THREE.Object3D();
  maj.userData.maj = (dt, now) => {
    const pm = ctx.pm ? ctx.pm() : 55;
    dens += (Math.min(1.15, Math.max(0, (pm - 10) / 70)) - dens) * Math.min(1, dt * 1.5);
    const w = Math.min(1, dens), mul = 0.6 + pm / 150;
    dir.color.copy(cDirA).lerp(cDirB, w); hemi.color.copy(cHemA).lerp(cHemB, w);
    if (s.fog) { s.fog.color.copy(cFogA).lerp(cFogB, w); s.background.copy(s.fog.color); }
    // enseignes qui clignotent
    const t = now / 1000;
    for (let i = 0; i < 3; i++) { flk[i] = Math.sin(t * (9 + i * 4) + i * 2) * Math.sin(t * (2.1 + i * 0.7)) > 0.9 ? 0.12 : 1; lFl[i].m.color.setScalar(flk[i]); }
    for (const h of halos) h.sp.material.opacity = (h.a + h.b * dens) * (h.grp >= 0 ? flk[h.grp] : 1);
    faisceau.opacity = 0.1 + 0.14 * dens;
    // nuages
    for (const c of nuages) {
      const u = c.userData; c.position.z += u.vz * dt; c.position.x += u.vx * dt;
      if (c.position.z > 70) c.position.z = -70; else if (c.position.z < -70) c.position.z = 70;
      if (c.position.x > 62) c.position.x = -62; else if (c.position.x < -62) c.position.x = 62;
      c.material.opacity = Math.min(0.55, u.base * dens) * fbN;
    }
    brume[0].material.opacity = 0.03 + 0.2 * dens; brume[1].material.opacity = 0.03 + 0.17 * dens;
    voile.material.opacity = 0.03 + 0.3 * dens;
    dMat.opacity = 0.2 + 0.55 * w;
    for (let i = 0; i < ND; i++) {
      dPos[i * 3 + 1] += Math.sin(t * 0.7 + i) * 0.1 * dt; dPos[i * 3 + 2] += 0.2 * dt;
      if (dPos[i * 3 + 2] > 55) dPos[i * 3 + 2] = -55;
    }
    dGeo.attributes.position.needsUpdate = true;
    // émetteurs (véhicules : fumée derrière, selon leur orientation)
    for (const e of emetteurs) {
      e.acc += dt * e.rate * (e.g ? 1 : mul);
      for (let n = 0; e.acc >= 1 && n < 3; n++, e.acc--) e.g ? puff(e.kind, e.g.position.x - Math.sin(e.g.rotation.y) * e.dz, e.y, e.g.position.z - Math.cos(e.g.rotation.y) * e.dz) : puff(e.kind, e.x, e.y, e.z);
      if (e.acc > 3) e.acc = 0;
    }
    for (const p of pool) {
      if (!p.on) continue;
      p.age += dt; const k = p.age / p.life;
      if (k >= 1) { p.on = false; p.sp.visible = false; continue; }
      p.sp.position.x += p.vx * dt; p.sp.position.y += p.vy * dt; p.sp.position.z += p.vz * dt;
      const sz = p.s0 + (p.s1 - p.s0) * k; p.sp.scale.set(sz, sz, 1);
      p.sp.material.opacity = p.op * mul * Math.min(1, k * 8) * (1 - k) * fbN;
    }
  };
  s.add(maj); mobiles.push(maj);

  // ---------- Foule : uniquement sur les trottoirs et les places (zones rectangulaires hors chaussée) ----------
  const OPT = { vitesse: [0.7, 1.4], couleurs: [0x30303a, 0x7a3a3a, 0x3a5a7a, 0xe8e8f0, 0x2a8a8a, 0xd0a030, 0x6a3a7a, 0x3a3a6a], evitePos: evite };
  const rect = (sx, sz, a0, a1, b0, b1) => ({ x0: Math.min(sx * a0, sx * a1), x1: Math.max(sx * a0, sx * a1), z0: Math.min(sz * b0, sz * b1), z1: Math.max(sz * b0, sz * b1) });
  for (const [sx, sz] of QUADS) {
    mobiles.push(...foule(3, rect(sx, sz, AV + 0.6, P - 3.5, AV + 0.6, P - 3.5), trott, OPT)); // place + trottoir circulaire (l'anneau est évité)
    mobiles.push(...foule(1, rect(sx, sz, AV + 0.5, FA - 3.3, P - 2, 60), trott, OPT));       // trottoir de l'avenue N/S
    mobiles.push(...foule(1, rect(sx, sz, P - 2, 60, AV + 0.5, FA - 3.3), trott, OPT));       // trottoir de l'avenue E/O
  }

  var nbInit = s.children.length; // var : lu dans les maj ci-dessus après construction
  // hauteur du sol pour le joueur : trottoirs et places à HT, chaussées (anneau, avenues, rue transversale) à 0
  const hauteur = (x, z) => { const r = Math.hypot(x, z), ax = Math.abs(x), az = Math.abs(z); if (r < RO || ax < AV || az < AV || ax > BORD || az > BORD) return 0; return HT; };
  return { nom: 'Très urbain', hauteur, s, obstacles, arbres, mobiles, spawn: new THREE.Vector3(AV + 1.7, 0, RI + 7 + 2), rayon: 60, pmBase: 55, tauxPic: 0.025, fogBase: 0.008, fogParPm: 0.00042 };
}
