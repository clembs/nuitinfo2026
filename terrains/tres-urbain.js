// Terrain « Très urbain » : ruelle de marché dense, nuit bleu-violet (réf. Sleeping Dogs, Hong Kong).
// Axe de la ruelle = z (de -62 à 62), allée libre de 8,6 m (|x| < 4,3) + étals jusqu'à |x| = 7.
// Deux élargissements (places) : A autour de z = -38, B autour de z = 8, chacun avec un Poumon-Filtre.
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
  const sd1 = () => (Math.random() < 0.5 ? -1 : 1);
  const pick = (a) => a[Math.floor(alea(0, a.length)) % a.length];
  const PLACES = [{ z: -38, h: 14 }, { z: 8, h: 10 }]; // demi-longueur des élargissements
  const enPlace = (z, marge = 0) => PLACES.some((p) => Math.abs(z - p.z) < p.h + marge);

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
  const reflet = (x, z, hex, sz) => put(lReflet, x, Math.abs(x) <= 7.6 && Math.abs(x) > 4.85 ? 0.125 : 0.03, z, sz, 1, sz, new THREE.Color(hex).multiplyScalar(0.5).getHex()); // lueur colorée au sol sous un néon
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

  // ---------- Sol ----------
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), T ? T.pbr('asphalte', 220 / 3.5, 220 / 3.5, { couleur: 0xb4b4cc, rugosite: 0.42, relief: 1.5, repli: 0x2b2b38 }) : mat(0x2b2b38, 0.5));
  sol.rotation.x = -Math.PI / 2; s.add(sol);

  // Trottoirs en pavé + bordures, de chaque côté (haut. 0,10 m) ; caniveau contre la bordure
  for (const sd of [-1, 1]) {
    put(lPave, sd * 6.225, 0.05, 0, 2.75, 0.1, 124, 0xb4b4c4);
    put(lBeton, sd * 4.75, 0.08, 0, 0.2, 0.16, 124, 0xa8a8b8);
    for (let z = -58; z < 58; z += 6 + alea(0, 5)) put(lBox, sd * 4.75, 0.17, z, 0.22, 0.02, alea(0.5, 1.4), 0x14141a); // détail : trace sombre de pneu sur la bordure
  }
  // Marquages usés : passages piétons + lignes jaunes de bord en tirets
  for (const zc of [-18, 28]) for (let i = -4; i <= 4; i++) put(lMarq, i * 0.9, 0.012, zc, 0.45, 1, 3, 0xc8c8d4, alea(-0.03, 0.03));
  for (const sd of [-1, 1]) for (let z = -59; z < 59; z += 3) put(lMarq, sd * 4.15, 0.012, z + 1.2, 0.1, 1, 2.4, 0xb8a030);
  // Grilles d'évacuation métalliques
  for (const sd of [-1, 1]) {
    put(lBox, sd * 4.45, 0.005, 0, 0.4, 0.01, 120, 0x0e0e16);
    for (let z = -59; z < 59; z += 0.7) put(lMetal, sd * 4.45, 0.03, z, 0.38, 0.03, 0.07, 0x8a8e9c);
  }
  // Bouches d'égout fumantes
  for (const [mx, mz] of [[-2, -50], [2.4, -22], [-2.6, 18], [1.8, 44]]) {
    put(lCyl, mx, 0.02, mz, 0.5, 0.04, 0.5, 0x4a4a58); put(lCyl, mx, 0.045, mz, 0.34, 0.01, 0.34, 0x2a2a32);
    put(lFlaque, mx + 0.6, 0.025, mz + 0.3, 0.7, 1, 0.5, 0x3b4a85, alea(0, 3));
    emet('egout', 0.9, mx, 0.15, mz);
  }
  // Flaques
  for (let i = 0; i < 26; i++) put(lFlaque, alea(-4.2, 4.2), 0.02, alea(-57, 57), alea(0.8, 2.4), 1, alea(0.7, 2), pick([0x3b4a85, 0x6a3b7a, 0x3b6a7a, 0x4a4a90]), alea(0, 3));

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

  function enseigneLame(x, y, z, w, h, hex) { // plaque perpendiculaire à la façade (vue en marchant) : fond sombre + tubes néon
    const gi = Math.random() < 0.4 ? Math.floor(alea(0, 3)) % 3 : -1, L = gi < 0 ? lLit : lFl[gi];
    put(lBox, x, y, z, w, h, 0.2, sombre(hex));
    if (halos.length < 8) halo(x, y, z, hex, gi, 4.5);
    reflet(x + (x < 0 ? 2.2 : -2.2), z, hex, 4.5);
    const rows = Math.max(2, Math.floor(h / 0.45));
    for (const f of [-1, 1]) {
      const zz = z + f * 0.115;
      put(L, x, y + h / 2 - 0.04, zz, w, 0.06, 0.04, hex); put(L, x, y - h / 2 + 0.04, zz, w, 0.06, 0.04, hex);
      put(L, x - w / 2 + 0.04, y, zz, 0.06, h, 0.04, hex); put(L, x + w / 2 - 0.04, y, zz, 0.06, h, 0.04, hex);
      for (let r = 0; r < rows; r++) {
        const gy = y - h / 2 + (r + 0.5) * h / rows, gw = w * alea(0.35, 0.7), gx = x + alea(-1, 1) * (w - gw - 0.3) / 2;
        put(L, gx, gy, zz, gw, 0.06, 0.03, hex); put(L, gx - gw / 2, gy, zz, 0.06, 0.3, 0.03, hex);
      }
    }
  }
  function enseigneFace(x, y, z, len, h, hex, sd) { // plaque à plat sur la façade, tubes néon
    const gi = Math.random() < 0.4 ? Math.floor(alea(0, 3)) % 3 : -1, L = gi < 0 ? lLit : lFl[gi], xt = x - sd * 0.115;
    put(lBox, x, y, z, 0.2, h, len, sombre(hex));
    if (halos.length < 8) halo(x - sd * 0.8, y, z, hex, gi, 4);
    reflet(x - sd * 3.2, z, hex, 5);
    put(L, xt, y + h / 2 - 0.04, z, 0.04, 0.06, len, hex); put(L, xt, y - h / 2 + 0.04, z, 0.04, 0.06, len, hex);
    put(L, xt, y, z - len / 2 + 0.04, 0.04, h, 0.06, hex); put(L, xt, y, z + len / 2 - 0.04, 0.04, h, 0.06, hex);
    const n = Math.floor(len / 0.6);
    for (let i = 0; i < n; i++) put(L, xt, y + alea(-0.1, 0.1), z - len / 2 + (i + 0.5) * len / n, 0.03, alea(0.3, 0.65) * h, 0.06, hex);
  }

  const blocs = []; // façades : pour poser les grands écrans publicitaires
  let nToit = 0, nClim = 0, nGoutte = 0;
  for (const sd of [-1, 1]) {
    let z = -62;
    while (z < 62) {
      const w = alea(9, 15);
      const wz = Math.min(w, 62 - z);
      const zm = z + wz / 2;
      const xf = enPlace(zm) ? 15 : 7.6;
      const h = alea(16, 42), cx = sd * (xf + 7);
      const fac = pick(FAC);
      const bloc = { sd, xf, zm, wz, h, lz: zm }; blocs.push(bloc);
      put(fac[0], cx, h / 2, zm, 14, h, wz - 0.2, pick(fac[1]));
      put(lTole, cx, h + 0.06, zm, 14.2, 0.12, wz, pick(COUL_ROUILLE)); // toit en tôle ondulée
      obstacles.push({ x: cx, z: zm, w: 7, d: wz / 2 });
      if (Math.random() < 0.5) put(lTole, cx, h + 0.8, zm, alea(2, 4), 1.6, alea(2, 4), pick(COUL_ROUILLE)); // réservoir de toit
      // rez-de-chaussée : rideau métallique en tôle rouillée + bandeau lumineux
      put(lTole, sd * (xf - 0.05), 1.4, zm, 0.1, 2.8, wz - 1.5, pick(COUL_RIDEAU));
      put(lLit, sd * (xf - 0.06), 3.05, zm, 0.1, 0.14, wz - 2, pick(FEN_ALLUMEE));
      // gouttière de toit, descente d'eau et tuyau horizontal
      put(lMetal, sd * (xf - 0.12), h - 0.1, zm, 0.14, 0.14, wz - 0.4, 0xa0a4b0);
      for (const e of [-1, 1]) if (Math.random() < 0.6) put(lCyl, sd * (xf - 0.1), h / 2, zm + e * (wz / 2 - 0.35), 0.07, h, 0.07, pick(COUL_TUYAU));
      put(lCyl, sd * (xf - 0.14), alea(3.3, 3.6), zm, 0.05, wz - 1, 0.05, pick(COUL_TUYAU), 0, Math.PI / 2);
      if (nToit < 5 && Math.random() < 0.55) { // cheminée / bouche d'extraction qui fume
        const tx = sd * (xf + alea(1, 3)), tz = zm + alea(-wz / 3, wz / 3), th = alea(1.8, 3.2);
        put(lBox, tx, h + th / 2, tz, 0.9, th, 0.9, 0x4a4a55); put(lBox, tx, h + th + 0.1, tz, 1.1, 0.2, 1.1, 0x2a2a32);
        emet(Math.random() < 0.5 ? 'chem' : 'vap', alea(0.4, 0.6), tx, h + th + 0.4, tz); nToit++;
      }
      // fenêtres (vitres réfléchissantes ou allumées avec rideaux), climatiseurs, balcons
      const cols = Math.max(2, Math.floor((wz - 1.5) / 2.6));
      for (let k = 0; 4.4 + 3.2 * k < h - 1.5; k++) {
        const wy = 4.4 + 3.2 * k;
        for (let c = 0; c < cols; c++) {
          const wzc = zm - (cols - 1) * 1.3 + c * 2.6;
          const r = Math.random(), xw = sd * (xf - 0.03);
          if (r < 0.35) {
            put(lLit, xw, wy, wzc, 0.08, 1.5, 1.3, pick(FEN_ALLUMEE));
            const rc = pick(COUL_RIDEAUX_FEN);
            put(lBox, sd * (xf - 0.09), wy + 0.55, wzc, 0.03, 0.4, 1.3, rc);                    // cantonnière
            put(lBox, sd * (xf - 0.09), wy - 0.1, wzc - 0.52, 0.03, 1.3, 0.28, rc);            // rideau gauche
            put(lBox, sd * (xf - 0.09), wy - 0.1, wzc + 0.52, 0.03, 1.3, 0.28, rc);            // rideau droit
          } else put(lVitre, xw, wy, wzc, 0.08, 1.5, 1.3, r < 0.4 ? 0xb0d0ff : pick([0xffffff, 0xc0c8ff, 0x90a0e0]));
          put(lBox, sd * (xf - 0.1), wy, wzc, 0.03, 1.5, 0.05, 0x1a1a24); put(lBox, sd * (xf - 0.1), wy - 0.75, wzc, 0.12, 0.05, 1.5, 0x4a4a58); // meneau + appui
          if (Math.random() < 0.3) {
            put(lMetal, sd * (xf - 0.25), wy - 0.7, wzc + 0.95, 0.5, 0.45, 0.8, pick([0xb8bcc4, 0x9aa0a8, 0xcfcfd4])); // climatiseur métal brossé
            put(lBox, sd * (xf - 0.25), wy - 0.7, wzc + 0.95, 0.52, 0.2, 0.6, 0x20242c);                                // grille du ventilateur
            if (nGoutte < 10 && Math.random() < 0.4) { // tuyau d'évacuation qui coule jusqu'au sol, trace humide, flaque
              nGoutte++;
              put(lCyl, sd * (xf - 0.3), (wy - 0.93) / 2, wzc + 1.3, 0.025, wy - 0.93, 0.025, 0xc8ccd4);
              put(lBox, sd * (xf - 0.05), (wy - 0.93) / 2, wzc + 1.3, 0.01, wy - 0.93, 0.2, 0x14161e);
              put(lFlaque, sd * (xf - 0.45), 0.125, wzc + 1.3, 0.45, 1, 0.35, 0x4a5a95);
            }
            if (nClim < 3 && Math.random() < 0.25) { emet('vap', 0.5, sd * (xf - 0.6), wy - 0.5, wzc + 0.95); nClim++; }
          }
          if (k >= 1 && k <= 3 && Math.random() < 0.2) {
            put(lBox, sd * (xf - 0.6), wy - 0.85, wzc, 1.2, 0.15, 1.9, 0x2a2a38);
            put(lBox, sd * (xf - 1.18), wy - 0.4, wzc, 0.05, 0.85, 1.9, 0x1c1c28);
          }
        }
      }
      // graffitis et affiches déchirées sur les rideaux et les murs bas
      for (let i = Math.floor(alea(0, 3)); i > 0; i--) put(lAffiche, sd * (xf - 0.13), alea(1.2, 2.5), zm + alea(-wz / 2 + 1.5, wz / 2 - 1.5), 1, alea(0.8, 1.3), alea(0.7, 1.4), pick([0xffffff, 0xe8e0d0, 0xd0d8f0]), 0, 0, alea(-0.05, 0.05));
      for (let i = Math.floor(alea(0, 3)); i > 0; i--) put(lGraff, sd * (xf - 0.13), alea(0.9, 2), zm + alea(-wz / 2 + 2, wz / 2 - 2), 1, alea(0.8, 1.2), alea(1.6, 2.6), pick(NEON), 0, 0, alea(-0.1, 0.1));
      // câble longitudinal qui pend le long de la façade
      cable(sd * (xf - 0.35), alea(8, 12), zm - wz / 2 + 0.2, sd * (xf - 0.35), alea(8, 12), zm + wz / 2 - 0.2, alea(0.4, 0.9), 0.025);
      // enseignes
      bloc.lz = zm + alea(-wz / 3, wz / 3);
      if (Math.random() < 0.8) enseigneLame(sd * (xf - 0.8), alea(5, 10), bloc.lz, 1.4, alea(1.6, 3), pick(NEON));
      if (Math.random() < 0.8) enseigneFace(sd * (xf - 0.2), alea(3.6, 4.4), zm + alea(-1, 1), Math.min(alea(2.5, 4.2), wz - 2), 0.9, pick(NEON), sd);
      z += w;
    }
  }
  // murs de bout de ruelle + cheminées d'usine au loin
  for (const sz of [-1, 1]) {
    put(lBeton, 0, 15, sz * 63.5, 60, 30, 2, 0x8a8aa8);
    put(lBrique, 16, 24, sz * 74, 4, 48, 4, 0x907880); put(lBox, 16, 40, sz * 74, 4.4, 2, 4.4, 0x8a2a2a);
    emet('usine', 0.5, 16, 48.5, sz * 74);
  }

  // ---------- Étals ----------
  const COUL_COMPT = [0xd0a070, 0x8aa0d0, 0x90c0a0, 0xd09090];
  const COUL_FRUIT = [0xe8a020, 0xc82820, 0x58b030, 0xe8d040, 0xf07020];
  const COUL_LINGE = [0xe84a4a, 0xf0c030, 0x4a8ae8, 0x58c878, 0xe86ab8, 0xf0f0f0];
  const COUL_SAC = [0xe8e8f0, 0x3a6ad8, 0xd83a3a, 0x20202a, 0xe8c030];
  const COUL_CAISSE = [0xe8d8b8, 0xc8a060, 0x88a8c8];
  const TYPES = ['nourriture', 'fruits', 'poisson', 'linge', 'electro', 'nourriture', 'fruits', 'poisson'];
  const occ = [[], []]; // intervalles z occupés par les étals (pour placer poubelles et cartons dans les trous)
  const vendeurs = []; let nVend = 0, nLamp = 0;
  for (const sd of [-1, 1]) {
    let z = -58;
    while (z < 58) {
      const W = alea(3.2, 4);
      const zc = z + W / 2;
      if (enPlace(zc, W / 2 + 0.5)) { z += 5; continue; }
      const bx = sd * 5.2, type = pick(TYPES);
      obstacles.push({ x: sd * 5.8, z: zc, w: 1.3, d: W / 2 });
      occ[(sd + 1) / 2].push([zc - W / 2 - 0.3, zc + W / 2 + 0.9]);
      put(lBois, bx, 0.475, zc, 0.9, 0.95, W - 0.4, pick(COUL_COMPT));
      for (const pz of [-1, 1]) for (const px of [4.8, 6.7]) put(lMetal, sd * px, 1.3, zc + pz * (W / 2 - 0.1), 0.06, 2.6, 0.06, 0x9a9eaa);
      // bâche inclinée (rayures le long de la pente) + frange + paroi arrière parfois
      const b = pick(lBache);
      put(b, sd * 5.65, 2.55, zc, W + 0.4, 0.05, 2.4, 0xffffff, Math.PI / 2, -sd * 0.2);
      put(pick(lBache), sd * 4.55, 2.2, zc, W + 0.4, 0.22, 0.04, 0xffffff, Math.PI / 2);
      if (Math.random() < 0.5) put(pick(lBache), sd * 6.7, 1.5, zc, W - 0.2, 2.2, 0.05, 0xffffff, Math.PI / 2);
      // marchandise selon le type d'étal
      const cz3 = (i) => zc - W / 2 + 0.7 + i * (W - 1.4) / 2;
      if (type === 'fruits') {
        for (let i = 0; i < 3; i++) {
          put(lBois, bx, 1.09, cz3(i), 0.55, 0.28, 0.5, pick(COUL_CAISSE));
          for (let f = 0; f < 4; f++) put(lFruit, bx + alea(-0.15, 0.15), 1.28, cz3(i) + alea(-0.17, 0.17), 0.09, 0.09, 0.09, pick(COUL_FRUIT));
        }
      } else if (type === 'poisson') {
        for (let i = 0; i < 3; i++) {
          put(lMetal, bx, 1.0, cz3(i), 0.75, 0.1, 0.6, 0xc8e0f0);
          for (let f = 0; f < 6; f++) put(lFruit, bx + alea(-0.25, 0.25), 1.08, cz3(i) + alea(-0.22, 0.22), 0.14, 0.04, 0.05, pick([0xc0c8d0, 0xe8a0a0, 0x90a0b0]), alea(0, 3));
        }
        put(lBox, sd * 4.7, 0.2, zc + W / 2 - 0.4, 0.5, 0.4, 0.5, 0x2f6a9a);
        for (let i = 0; i < 5; i++) put(lFruit, sd * 6.5, alea(1.6, 2.1), zc + alea(-W / 2 + 0.3, W / 2 - 0.3), 0.05, 0.28, 0.04, 0xb89a68);
      } else if (type === 'linge') {
        put(lBox, sd * 6.4, 1.95, zc, 0.04, 0.04, W - 0.4, 0x7a7e8a);
        for (let i = 0; i < 9; i++) put(lBox, sd * 6.4, alea(1.4, 1.85), zc + alea(-W / 2 + 0.3, W / 2 - 0.3), 0.03, 0.6, 0.4, pick(COUL_LINGE));
        for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) put(lBox, bx, 1.0 + k * 0.1, cz3(i), 0.55, 0.09, 0.45, pick(COUL_LINGE));
      } else if (type === 'electro') {
        for (let i = 0; i < 3; i++) {
          put(lBox, bx, 1.2, cz3(i), 0.5, 0.5, 0.55, 0x20202a);
          put(lLit, bx - sd * 0.26, 1.25, cz3(i), 0.02, 0.35, 0.42, pick([0x3ac8ff, 0xff3ac8, 0x7aff7a, 0xffd02a]));
        }
        for (let i = 0; i < 4; i++) put(lBox, sd * 6.5, alea(1.3, 2.0), zc + alea(-W / 2 + 0.3, W / 2 - 0.3), 0.03, 0.5, 0.03, 0x15151c);
      } else { // nourriture : grill, woks, marmite, fumées
        put(lBox, bx, 1.05, zc - 0.8, 0.7, 0.2, 0.8, 0x222228);
        put(lLit, bx, 1.17, zc - 0.8, 0.55, 0.03, 0.65, 0xff5a1a);
        for (let i = 0; i < 5; i++) put(lBox, bx + alea(-0.2, 0.2), 1.2, zc - 0.8 + alea(-0.25, 0.25), 0.03, 0.03, 0.45, 0x8a5a30, alea(0, 3));
        put(lFruit, bx, 1.12, zc + 0.8, 0.3, 0.12, 0.3, 0x2a2a30);
        put(lFruit, bx, 1.22, zc, 0.24, 0.24, 0.24, 0xb8bcc4);
        emet('grill', 1.0, bx, 1.4, zc - 0.8); emet('wok', 0.7, bx, 1.35, zc + 0.8);
      }
      for (let i = 0; i < 3; i++) put(lBox, sd * 6.55, alea(1.5, 2.1), zc + alea(-W / 2 + 0.3, W / 2 - 0.3), 0.03, 0.4, 0.3, pick(COUL_LINGE)); // linge au fond
      put(lLit, sd * 5.6, 2.35, zc, 0.15, 0.1, 0.5, pick([0xffd58a, 0xfff0c0]));
      if (nLamp < 4 && type !== 'linge') { halo(sd * 5.6, 2.3, zc, 0xffc070, -1, 3.2, 0.1, 0.4); nLamp++; }
      // vendeur derrière l'étal (piéton quasi immobile)
      if (nVend < 6 && Math.random() < 0.7) {
        const vx = sd * 6.1;
        vendeurs.push(...foule(1, { x0: vx - 0.15, x1: vx + 0.15, z0: zc - 0.5, z1: zc + 0.5 }, s, { vitesse: [0.1, 0.25], couleurs: [0xe8e8f0, 0xd0a030, 0xc8302a, 0x3a5a7a] }));
        nVend++;
      }
      // pile de caisses au sol à côté
      if (Math.random() < 0.6) {
        const cz = zc + W / 2 + 0.45, n = 1 + Math.floor(alea(0, 3));
        for (let i = 0; i < n; i++) put(lBois, sd * 5.6, 0.22 + i * 0.44 + 0.1, cz, 0.55, 0.42, 0.5, pick(COUL_CAISSE), alea(-0.1, 0.1));
        obstacles.push({ x: sd * 5.6, z: cz, w: 0.3, d: 0.28 });
      }
      z += W + alea(0.6, 1.6);
    }
  }
  const libre = (sd, z, m) => !occ[(sd + 1) / 2].some(([a, b]) => z > a - m && z < b + m) && !enPlace(z, 1);
  // ---------- Écrans du futur (10 : 3 pubs de façade, 3 totems 'air', 2 pylônes 'mesures', 2 suspendus) ----------
  // Chaque écran = 1 appel de dessin ; cadre, liseré néon, fond et lueur sont instanciés dans les lots existants (+1 lot de lueur).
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
  const ryVers = (sd) => (sd > 0 ? -Math.PI / 2 : Math.PI / 2); // plan +z local tourné vers le centre de l'allée
  // 3 grands panneaux publicitaires 3 x 1,8 m sur les façades (hors places), côté opposé à l'enseigne en lame
  for (const [sd, zt] of [[1, 32], [-1, 22], [-1, -8]]) {
    const b = blocs.filter((q) => q.sd === sd && q.xf < 10 && q.wz >= 7 && q.h >= 14).sort((p, q) => Math.abs(p.zm - zt) - Math.abs(q.zm - zt))[0];
    if (!b) continue;
    const zs = b.zm - Math.sign(b.lz - b.zm || 1) * b.wz * 0.25, y = alea(6.3, 10), hex = pick(NEON);
    poseEcran('pub', 3, 1.8, sd * (b.xf - 0.25), y, zs, ryVers(sd), hex);
    reflet(sd * 1, zs, hex, 6);
  }
  // 3 totems 'air' (poteau + cadre acier + LED) au bord de l'allée, dans les trous entre étals ou sur les places (hors bancs), centre à y = 2,2 m
  for (const [sd, zt] of [[1, 26], [-1, 42], [1, -18]]) {
    let z = null;
    for (let d = 0; d < 60 && z === null; d += 0.5) for (const zz of [zt + d, zt - d]) if (Math.abs(zz) < 56 && !occ[(sd + 1) / 2].some(([lo, hi]) => zz > lo - 0.9 && zz < hi + 0.9) && PLACES.every((p) => Math.abs(zz - p.z) > 2)) { z = zz; break; }
    if (z === null) continue;
    const hex = pick(NEON);
    occ[(sd + 1) / 2].push([z - 0.9, z + 0.9]);
    poseEcran('air', 1.4, 1, sd * 4.6, 2.2, z, ryVers(sd), hex);
    put(lMetal, sd * 4.76, 1.55, z, 0.1, 3.1, 0.1, 0x9aa0ae); put(lMetal, sd * 4.72, 0.03, z, 0.5, 0.06, 0.5, 0x6a6e7c);
    put(lLit, sd * 4.62, 3.0, z, 0.1, 0.1, 0.1, 0x6dffb0); // LED d'état
    reflet(sd * 3.2, z, hex, 3.5);
    obstacles.push({ x: sd * 4.7, z, w: 0.3, d: 0.3 });
  }
  // 2 pylônes 'mesures' 2 x 3 m, un par place du Poumon-Filtre
  PLACES.forEach((pl, i) => {
    const sd = i ? -1 : 1, z = pl.z + 2.5, hex = 0x6dffb0;
    poseEcran('mesures', 2, 3, sd * 6.4, 3.3, z, ryVers(sd), hex);
    put(lMetal, sd * 6.71, 2.7, z, 0.4, 5.4, 0.4, 0x9aa0ae); put(lBeton, sd * 6.71, 0.15, z, 1, 0.3, 1, 0x8a8aa8);
    reflet(sd * 4.6, z, hex, 5);
    obstacles.push({ x: sd * 6.7, z, w: 0.55, d: 0.55 });
  });
  // 2 écrans suspendus au-dessus de l'allée par des câbles (tournés vers +z, côté du joueur au départ)
  for (const [type, w, h, z] of [['pub', 2.8, 1.6, 44], ['air', 2.2, 1.6, -14]]) {
    const hex = pick(NEON);
    poseEcran(type, w, h, 0, 7.2, z, 0, hex);
    put(lMetal, 0, 7.2 + h / 2 + 0.2, z, w + 0.2, 0.06, 0.06, 0x9aa0ae);
    for (const v of [-1, 1]) cable(v * (w / 2 + 0.05), 7.2 + h / 2 + 0.2, z, v * 7.4, 11.5, z, 0.25, 0.025);
    reflet(0, z + 3, hex, 7);
  }
  // voitures garées sur les trottoirs (x = ±5,5 : bord à 4,45 > allée libre 4,3), parallèles à l'allée, dans les trous entre étals
  if (ctx.voiture) for (let n = 0, essais = 0; n < 4 && essais < 200; essais++) {
    const sd = n % 2 ? 1 : -1, z = alea(-52, 52);
    if (!libre(sd, z, 2.6) || enPlace(z, 3.5)) continue;
    const g = ctx.voiture(n + 1); if (!g) break;
    g.position.set(sd * 5.5, 0.1, z); g.rotation.y = Math.random() < 0.5 ? 0 : Math.PI; s.add(g);
    occ[(sd + 1) / 2].push([z - 2.4, z + 2.4]);
    obstacles.push({ x: sd * 5.5, z, w: 1.05, d: 2.35 });
    n++;
  }
  // poubelles débordantes et cartons empilés contre les façades, dans les trous entre étals
  for (const sd of [-1, 1]) {
    for (let k = 0; k < 16; k++) {
      const z = alea(-56, 56), x = sd * 7.1;
      if (!libre(sd, z, 0.8)) continue;
      occ[(sd + 1) / 2].push([z - 0.5, z + 0.5]);
      if (k % 2) { // poubelle
        put(lMetal, x, 0.55, z, 0.8, 1.0, 0.8, 0x4f7a62); put(lMetal, x, 1.08, z, 0.86, 0.06, 0.86, 0x2c3c34);
        for (let i = 0; i < 4; i++) put(lFruit, x + alea(-0.2, 0.2), alea(1.15, 1.35), z + alea(-0.2, 0.2), 0.25, 0.2, 0.25, pick(COUL_SAC));
        obstacles.push({ x, z, w: 0.45, d: 0.45 });
      } else { // cartons
        const n = 2 + Math.floor(alea(0, 3));
        for (let i = 0; i < n; i++) put(lBois, x + alea(-0.05, 0.05), 0.35 + i * 0.5, z + alea(-0.05, 0.05), alea(0.7, 1), 0.48, alea(0.7, 1), pick([0xd8b888, 0xc8a870, 0xe0c898]), alea(-0.2, 0.2));
        obstacles.push({ x, z, w: 0.5, d: 0.5 });
      }
    }
  }
  // sacs plastiques et ordures au sol
  for (let i = 0; i < 45; i++) put(lFruit, sd1() * alea(3.8, 7.2), 0.07, alea(-58, 58), alea(0.12, 0.25), 0.08, alea(0.12, 0.22), pick(COUL_SAC), alea(0, 3));
  for (let i = 0; i < 90; i++) put(lBox, sd1() * alea(3.2, 7.2), 0.03, alea(-58, 58), alea(0.08, 0.3), alea(0.02, 0.07), alea(0.08, 0.3), pick([0x8a7a5a, 0xc8c4b8, 0x3a6a8a, 0x5a3a2a, 0x7a7a6a]), alea(0, 3));

  // ---------- Fils en chaînette, lampions rouges, linge ----------
  for (let zl = -58; zl < 58; zl += 12) {
    if (enPlace(zl, 1)) continue;
    const y = alea(5.4, 6.4), dz = alea(-0.5, 0.5), sag = alea(0.7, 1.2);
    cable(-7.4, y, zl - dz, 7.4, y, zl + dz, sag);
    for (let x = -6.5; x <= 6.6; x += 2.6) {
      const lx = x + alea(-0.4, 0.4), p = catPt(-7.4, y, zl - dz, 7.4, y, zl + dz, sag, (lx + 7.4) / 14.8);
      put(lSph, lx, p[1] - 0.45, p[2], 0.3, 0.4, 0.3, pick([0xff2a1c, 0xff3a22, 0xff6a2a]));
      put(lBox, lx, p[1] - 0.2, p[2], 0.12, 0.08, 0.12, 0x222222);
    }
  }
  for (let i = 0; i < 10; i++) { // câbles électriques en travers
    const zl = alea(-58, 58);
    if (enPlace(zl, 1)) continue;
    cable(-7.4, alea(8, 13), zl, 7.4, alea(8, 13), zl + alea(-2, 2), alea(0.5, 1.3), 0.022);
  }
  for (let i = 0; i < 7; i++) { // linge qui sèche
    const zl = alea(-58, 58), y = alea(8.5, 13), sag = alea(0.4, 0.8);
    if (enPlace(zl, 1)) continue;
    cable(-7.4, y, zl, 7.4, y, zl, sag);
    for (let x = -6.4; x < 6.5; x += alea(0.8, 1.4)) { const p = catPt(-7.4, y, zl, 7.4, y, zl, sag, (x + 7.4) / 14.8); put(lBox, x, p[1] - 0.4, zl, alea(0.35, 0.55), alea(0.5, 0.9), 0.03, pick(COUL_LINGE)); }
  }

  // ---------- Places avec Poumon-Filtre ----------
  const lumVert = new THREE.MeshBasicMaterial({ color: 0x6dffb0 });
  const faisceau = new THREE.MeshBasicMaterial({ color: 0x7dffc0, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
  PLACES.forEach((pl, i) => {
    const tz = pl.z;
    const dalle = new THREE.Mesh(new THREE.CircleGeometry(6, 32), (() => { const m = T ? T.pbr('pave', 4, 4, { couleur: 0x9a98c8, rugosite: 0.7, relief: 2, repli: 0x4a4770 }) : mat(0x4a4770, 0.9); m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1; return m; })());
    dalle.rotation.x = -Math.PI / 2; dalle.position.set(0, 0.01, tz); s.add(dalle);
    const anneau = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.05, 6, 48), lumVert);
    anneau.rotation.x = Math.PI / 2; anneau.position.set(0, 0.06, tz); s.add(anneau);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 14, 20, 1, true), faisceau);
    f.position.set(0, 7, tz); s.add(f);
    halo(0, 2.8, tz, 0x6dffb0, -1, 8, 0.3, 0.35);
    const lum = new THREE.PointLight(0x9dffc0, 60, 22, 2); lum.position.set(0, 4.5, tz); s.add(lum);
    const a = arbreFiltre(0, tz, s);
    arbres.push(a); obstacles.push({ x: 0, z: tz, w: 1.7, d: 1.7 });
    for (const [bx, bz, bw, bd] of [[-5, 0, 0.3, 0.8], [5, 0, 0.3, 0.8], [0, i ? -5 : 5, 0.8, 0.3]]) {
      put(lBeton, bx, 0.25, tz + bz, bw * 2, 0.5, bd * 2, 0x8a8aa8);
      obstacles.push({ x: bx, z: tz + bz, w: bw, d: bd });
    }
  });
  for (const [z, hex] of [[-12, 0xff3a2a], [30, 0xff5030]]) { const l = new THREE.PointLight(hex, 45, 18, 2); l.position.set(0, 5.4, z); s.add(l); }
  const lb = new THREE.PointLight(0x4a7bff, 40, 18, 2); lb.position.set(0, 6, 20); s.add(lb);

  bake();
  if (cb.p.length) { // câbles fusionnés
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(cb.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(cb.n, 3)); g.setIndex(cb.i);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x14141a, roughness: 0.55, metalness: 0.2 })); m.frustumCulled = false; s.add(m);
  }

  // ---------- Véhicules lents ----------
  const gRoue = new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10); gRoue.rotateZ(Math.PI / 2);
  const mRoue = mat(0x15151a, 0.9), mFeu = new THREE.MeshBasicMaterial({ color: 0xffe9a0 }), mRouge = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  function roue(x, y, z, sc, p) { const r = new THREE.Mesh(gRoue, mRoue); r.position.set(x, y, z); r.scale.setScalar(sc); p.add(r); }
  function vehicule(g, x, vit, dirn, dz, rate) {
    emetteurs.push({ kind: 'ech', rate, g, dz, dirn, y: 0.35, acc: Math.random() });
    g.position.set(x, 0, alea(-55, 55)); g.rotation.y = dirn > 0 ? 0 : Math.PI;
    g.userData.maj = (dt) => { g.position.z += dirn * vit * dt; if (g.position.z > 58) g.position.z = -58; else if (g.position.z < -58) g.position.z = 58; };
    s.add(g); mobiles.push(g);
  }
  for (let i = 0; i < 5; i++) { // scooters avec pilote
    const g = new THREE.Group();
    boite(0.5, 0.4, 1.4, mat(pick([0xc02a2a, 0x2a5ac0, 0xd0d0d8, 0x2a8a4a]), 0.5), 0, 0.55, 0, g);
    boite(0.4, 0.1, 0.5, mat(0x111116), 0, 0.82, -0.2, g);
    boite(0.1, 0.5, 0.1, mat(0x555566), 0, 0.95, 0.6, g);
    boite(0.6, 0.06, 0.06, mat(0x555566), 0, 1.2, 0.6, g);
    boite(0.2, 0.12, 0.05, mFeu, 0, 0.8, 0.72, g);
    roue(0, 0.28, 0.5, 1, g); roue(0, 0.28, -0.55, 1, g);
    boite(0.4, 0.6, 0.25, mat(pick([0x30303a, 0x7a3a3a, 0x3a5a7a])), 0, 1.2, -0.2, g);
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), mat(0xe8c8a0)); t.position.set(0, 1.65, -0.2); g.add(t);
    vehicule(g, i % 2 ? 3.2 : -3.2, alea(2.2, 3.5), i % 2 ? 1 : -1, 0.8, 1.2);
  }
  const reel = ctx.voiture ? ctx.voiture(0) : null; // null si modèles pas chargés : repli camionnettes en boîtes
  const flotte = [];
  if (reel) { // 5 vraies voitures sur les deux voies (x = ±3,2), 3 à 5 m/s, ralentissent près du joueur et derrière une autre
    [[3.2, -1, -48, 0], [3.2, -1, -10, 1], [3.2, -1, 30, 2], [-3.2, 1, -30, 3], [-3.2, 1, 22, 2]].forEach(([x, dirn, z0, mi], k) => {
      const g = k ? ctx.voiture(mi) : reel;
      if (!g) return;
      g.position.set(x, 0, z0 + alea(-3, 3)); g.rotation.y = dirn > 0 ? 0 : Math.PI;
      emetteurs.push({ kind: 'ech', rate: 1.3, g, dz: 2.4, dirn, y: 0.4, acc: Math.random() });
      const c = { g, dirn, vit: alea(3, 5), cur: 1 };
      g.userData.maj = (dt) => {
        let f = 1;
        const pj = s.children[nbInit]; // le joueur est le premier enfant ajouté à la scène après la construction
        if (pj && pj.position) { const dz = (pj.position.z - g.position.z) * dirn; if (dz > 0 && dz < 10 && Math.abs(pj.position.x - x) < 2.6) f = 0.25 + 0.75 * Math.max(0, (dz - 3) / 7); }
        for (const o of flotte) if (o !== c && o.dirn === dirn) { const gap = ((o.g.position.z - g.position.z) * dirn + 116) % 116; if (gap < 9) f = Math.min(f, Math.max(0, (gap - 5.5) / 3.5)); }
        c.cur += (f - c.cur) * Math.min(1, dt * 2);
        g.position.z += dirn * c.vit * c.cur * dt; if (g.position.z > 58) g.position.z = -58; else if (g.position.z < -58) g.position.z = 58;
      };
      s.add(g); mobiles.push(g); flotte.push(c);
    });
  }
  for (let i = 0; i < (reel ? 0 : 2); i++) { // petites camionnettes (repli)
    const g = new THREE.Group();
    boite(1.7, 1.2, 3.6, mat(pick([0xd8d8e0, 0x2f5a8a, 0xb0b030]), 0.5), 0, 1.0, 0, g);
    boite(1.6, 0.55, 1.0, mat(0x14182a, 0.2, 0.5), 0, 1.4, 1.0, g);
    boite(1.5, 0.15, 0.06, mFeu, 0, 0.8, 1.82, g);
    boite(1.5, 0.15, 0.06, mRouge, 0, 0.8, -1.82, g);
    for (const [wx, wz] of [[-0.85, 1.1], [0.85, 1.1], [-0.85, -1.1], [0.85, -1.1]]) roue(wx, 0.35, wz, 1.25, g);
    vehicule(g, i ? 3 : -3, alea(1.8, 2.4), i ? -1 : 1, 1.9, 1.6);
  }

  // ---------- Foule ----------
  mobiles.push(...vendeurs);
  // ---------- Petits animaux : rats le long des façades, pigeons dans l'allée ----------
  const mRat = mat(0x3a3636, 0.9), mPig = mat(0x7a7a88, 0.9), mPigT = mat(0x4a5a6a, 0.9);
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(); boite(0.12, 0.1, 0.3, mRat, 0, 0.06, 0, g); boite(0.03, 0.03, 0.2, mRat, 0, 0.05, -0.24, g);
    const x0 = (i % 2 ? 1 : -1) * alea(4.4, 7), st = { v: 0, t: alea(0, 3), d: 1 };
    g.position.set(x0, 0, alea(-50, 50));
    g.userData.maj = (dt) => {
      st.t -= dt;
      if (st.t < 0) { st.v = Math.random() < 0.5 ? 0 : alea(1.5, 3); st.d = Math.random() < 0.5 ? 1 : -1; st.t = alea(0.6, 3); g.rotation.y = st.d > 0 ? 0 : Math.PI; }
      g.position.z += st.d * st.v * dt; if (g.position.z > 55) g.position.z = -55; else if (g.position.z < -55) g.position.z = 55;
    };
    s.add(g); mobiles.push(g);
  }
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(); boite(0.16, 0.14, 0.28, mPig, 0, 0.17, 0, g); boite(0.1, 0.1, 0.1, mPigT, 0, 0.29, 0.14, g);
    const st = { t: alea(0, 2), vx: 0, vz: 0, ph: alea(0, 6) };
    g.position.set(alea(-3.5, 3.5), 0, alea(-50, 50));
    g.userData.maj = (dt, now) => {
      st.t -= dt;
      if (st.t < 0) { const a = alea(0, 6.28), m = Math.random() < 0.5; st.vx = m ? Math.sin(a) * 0.4 : 0; st.vz = m ? Math.cos(a) * 0.4 : 0; st.t = alea(0.8, 3); if (m) g.rotation.y = Math.atan2(st.vx, st.vz); }
      g.position.x = Math.max(-4, Math.min(4, g.position.x + st.vx * dt)); g.position.z += st.vz * dt;
      g.position.y = (st.vx || st.vz) ? 0 : Math.max(0, Math.sin(now * 0.012 + st.ph)) * 0.03; // picore
    };
    s.add(g); mobiles.push(g);
  }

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
  const NP = 44, pool = []; let pIdx = 0;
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
  for (let i = 0; i < 14; i++) {
    const sp = spr(texNuage, pick([0x8a5a30, 0x6e4e34, 0x9a6a38, 0x7a5a46]), false), y = alea(3, 22), sz = alea(12, 34);
    sp.scale.set(sz, sz * alea(0.45, 0.8), 1); sp.position.set(alea(-16, 16), y, alea(-68, 68));
    Object.assign(sp.userData, { vz: alea(-0.6, 0.6), vx: alea(-0.15, 0.15), base: alea(0.3, 0.62) * (y < 6 ? 0.55 : y < 12 ? 0.85 : 1) }); // bas = discret, jouable
    s.add(sp); nuages.push(sp);
  }
  const plan = (y, hex, w) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = y; s.add(m); return m; };
  const brume = [plan(1.0, 0x8a6a48, 140), plan(2.3, 0x7a5c40, 140)], voile = plan(47, 0xb8903a, 240);
  const ND = 420, dPos = new Float32Array(ND * 3);
  for (let i = 0; i < ND; i++) { dPos[i * 3] = alea(-7, 7); dPos[i * 3 + 1] = alea(0.3, 7); dPos[i * 3 + 2] = alea(-60, 60); }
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
      if (c.position.x > 18) c.position.x = -18; else if (c.position.x < -18) c.position.x = 18;
      c.material.opacity = Math.min(0.55, u.base * dens) * fbN;
    }
    brume[0].material.opacity = 0.03 + 0.2 * dens; brume[1].material.opacity = 0.03 + 0.17 * dens;
    voile.material.opacity = 0.03 + 0.3 * dens;
    dMat.opacity = 0.2 + 0.55 * w;
    for (let i = 0; i < ND; i++) {
      dPos[i * 3 + 1] += Math.sin(t * 0.7 + i) * 0.1 * dt; dPos[i * 3 + 2] += 0.2 * dt;
      if (dPos[i * 3 + 2] > 60) dPos[i * 3 + 2] = -60;
    }
    dGeo.attributes.position.needsUpdate = true;
    // émetteurs
    for (const e of emetteurs) {
      e.acc += dt * e.rate * (e.g ? 1 : mul);
      for (let n = 0; e.acc >= 1 && n < 3; n++, e.acc--) e.g ? puff(e.kind, e.g.position.x, e.y, e.g.position.z - e.dirn * e.dz) : puff(e.kind, e.x, e.y, e.z);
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

  mobiles.push(...foule(20, { x0: -4.2, x1: 4.2, z0: -55, z1: 55 }, s, {
    vitesse: [0.7, 1.4],
    couleurs: [0x30303a, 0x7a3a3a, 0x3a5a7a, 0xe8e8f0, 0x2a8a8a, 0xd0a030, 0x6a3a7a, 0x3a3a6a],
    evitePos: PLACES.map((p) => ({ x: 0, z: p.z, r: 2.6 })),
  }));

  var nbInit = s.children.length; // var : lu dans les maj ci-dessus après construction
  return { nom: 'Très urbain', s, obstacles, arbres, mobiles, spawn: new THREE.Vector3(0, 0, 24), rayon: 60, pmBase: 55, tauxPic: 0.025, fogBase: 0.008, fogParPm: 0.00042 };
}
