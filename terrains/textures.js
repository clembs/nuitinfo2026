function fabriqueTextures(THREE) {
  // Textures procédurales (canvas 256 ou 512 px) avec carte de relief. Sans DOM (banc de test) : matériau uni, sans carte.
  const DOM = typeof document !== 'undefined';
  const cache = {};
  let graine = 7;
  const rnd = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  const hex = c => '#' + new THREE.Color(c).getHexString();
  const teinte = (c, k) => { const o = new THREE.Color(c); o.multiplyScalar(k); return '#' + o.getHexString(); };
  const toile = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  function tuile(canvas, rx, ry, couleur) {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
    if (couleur) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  // grain : parsème de points clairs et sombres
  function grain(g, n, nb, k, taille) {
    for (let i = 0; i < nb; i++) {
      const v = rnd() < 0.5 ? 0 : 255;
      g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (rnd() * k) + ')';
      const s = 0.6 + rnd() * taille; g.fillRect(rnd() * n, rnd() * n, s, s);
    }
  }
  // taches douces de grande échelle (variations de couleur)
  function taches(g, n, couleur, nb, rMax, a) {
    for (let i = 0; i < nb; i++) {
      const x = rnd() * n, y = rnd() * n, r = 8 + rnd() * rMax, d = g.createRadialGradient(x, y, 0, x, y, r);
      d.addColorStop(0, couleur.replace('A', a * (0.4 + rnd() * 0.6))); d.addColorStop(1, couleur.replace('A', 0));
      g.fillStyle = d; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }
  const GEN = {
    asphalte(g, n, h) {
      g.fillStyle = '#3b3b40'; g.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
      taches(g, n, 'rgba(20,20,24,A)', 40, 60, 0.5); taches(g, n, 'rgba(90,90,95,A)', 25, 50, 0.35);
      grain(g, n, n * 40, 0.5, 2.2); grain(h, n, n * 50, 0.7, 2.5);
      g.strokeStyle = 'rgba(10,10,12,0.7)'; h.strokeStyle = '#303030'; g.lineWidth = h.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) { let x = rnd() * n, y = rnd() * n; g.beginPath(); h.beginPath(); g.moveTo(x, y); h.moveTo(x, y);
        for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 50; y += (rnd() - 0.2) * 40; g.lineTo(x, y); h.lineTo(x, y); } g.stroke(); h.stroke(); }
    },
    herbe(g, n, h) {
      g.fillStyle = '#4f7d2f'; g.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
      taches(g, n, 'rgba(110,150,50,A)', 40, 70, 0.6); taches(g, n, 'rgba(30,70,25,A)', 40, 60, 0.5); taches(g, n, 'rgba(170,170,70,A)', 12, 40, 0.35);
      for (let i = 0; i < n * 70; i++) {                       // brins d'herbe
        const x = rnd() * n, y = rnd() * n, l = 3 + rnd() * 7, a = -1.57 + (rnd() - 0.5) * 0.9, c = 30 + rnd() * 90;
        g.strokeStyle = 'rgba(' + (c * 0.8 | 0) + ',' + (c + 70 | 0) + ',' + (c * 0.4 | 0) + ',' + (0.35 + rnd() * 0.5) + ')'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
        h.strokeStyle = 'rgba(' + (rnd() < 0.5 ? '255,255,255' : '0,0,0') + ',0.3)'; h.beginPath(); h.moveTo(x, y); h.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); h.stroke();
      }
    },
    terre(g, n, h) {
      g.fillStyle = '#7a6044'; g.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
      taches(g, n, 'rgba(60,40,25,A)', 40, 60, 0.55); taches(g, n, 'rgba(160,130,95,A)', 25, 50, 0.4);
      grain(g, n, n * 60, 0.6, 3); grain(h, n, n * 70, 0.8, 3.5);
      for (let i = 0; i < 90; i++) { const x = rnd() * n, y = rnd() * n, r = 1 + rnd() * 3; g.fillStyle = 'rgba(' + (120 + rnd() * 70 | 0) + ',' + (110 + rnd() * 60 | 0) + ',' + (95 + rnd() * 50 | 0) + ',0.8)'; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); h.fillStyle = '#c0c0c0'; h.beginPath(); h.arc(x, y, r, 0, 6.3); h.fill(); }
    },
    gravier(g, n, h) {
      g.fillStyle = '#8c8880'; g.fillRect(0, 0, n, n); h.fillStyle = '#707070'; h.fillRect(0, 0, n, n);
      for (let i = 0; i < n * 5; i++) { const x = rnd() * n, y = rnd() * n, r = 1.5 + rnd() * 4, c = 90 + rnd() * 110 | 0;
        g.fillStyle = 'rgb(' + c + ',' + (c - 5) + ',' + (c - 12) + ')'; g.beginPath(); g.ellipse(x, y, r, r * 0.75, rnd() * 3, 0, 6.3); g.fill();
        const hv = 140 + rnd() * 100 | 0; h.fillStyle = 'rgb(' + hv + ',' + hv + ',' + hv + ')'; h.beginPath(); h.ellipse(x, y, r, r * 0.75, rnd() * 3, 0, 6.3); h.fill(); }
    },
    pave(g, n, h) {                                          // pavés / dalles de trottoir
      g.fillStyle = '#56565a'; g.fillRect(0, 0, n, n); h.fillStyle = '#303030'; h.fillRect(0, 0, n, n);
      const L = n / 4, H = n / 8;
      for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
        const x = i * L + (j % 2 ? L / 2 : 0) + 2, y = j * H + 2, c = 105 + rnd() * 55 | 0;
        g.fillStyle = 'rgb(' + c + ',' + c + ',' + (c + 6) + ')'; g.fillRect(x, y, L - 4, H - 4); h.fillStyle = '#b0b0b0'; h.fillRect(x, y, L - 4, H - 4);
      }
      grain(g, n, n * 40, 0.4, 2);
    },
    brique(g, n, h) {
      g.fillStyle = '#6b6258'; g.fillRect(0, 0, n, n); h.fillStyle = '#303030'; h.fillRect(0, 0, n, n);
      const L = n / 6, H = n / 16;
      for (let j = 0; j < 16; j++) for (let i = -1; i < 6; i++) {
        const x = i * L + (j % 2 ? L / 2 : 0) + 1, y = j * H + 1, r = 125 + rnd() * 60 | 0;
        g.fillStyle = 'rgb(' + r + ',' + (r * 0.45 + rnd() * 18 | 0) + ',' + (r * 0.36 | 0) + ')'; g.fillRect(x, y, L - 2, H - 2); h.fillStyle = '#c4c4c4'; h.fillRect(x, y, L - 2, H - 2);
      }
      grain(g, n, n * 40, 0.5, 2.5); taches(g, n, 'rgba(15,12,10,A)', 18, 60, 0.4);
    },
    beton(g, n, h) {
      g.fillStyle = '#9b9a96'; g.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
      taches(g, n, 'rgba(60,60,60,A)', 40, 70, 0.4); taches(g, n, 'rgba(200,200,195,A)', 30, 60, 0.4);
      grain(g, n, n * 60, 0.45, 2.2); grain(h, n, n * 60, 0.6, 2.5);
      g.fillStyle = 'rgba(30,30,30,0.55)'; for (let i = 0; i < 18; i++) g.fillRect(rnd() * n, 0, 1 + rnd() * 2, n * (0.1 + rnd() * 0.6));  // coulures
    },
    bois(g, n, h) {
      g.fillStyle = '#7a5532'; g.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
      for (let y = 0; y < n; y += 2) { const c = 70 + rnd() * 70 | 0; g.fillStyle = 'rgba(' + c + ',' + (c * 0.62 | 0) + ',' + (c * 0.35 | 0) + ',0.6)'; g.fillRect(0, y, n, 2); h.fillStyle = 'rgba(' + (rnd() < 0.5 ? '255,255,255' : '0,0,0') + ',0.25)'; h.fillRect(0, y, n, 1); }
      for (let i = 0; i < 6; i++) { const x = rnd() * n, y = rnd() * n; g.fillStyle = 'rgba(40,24,10,0.7)'; g.beginPath(); g.ellipse(x, y, 5 + rnd() * 4, 2 + rnd() * 2, 0, 0, 6.3); g.fill(); }
      g.strokeStyle = 'rgba(25,15,8,0.8)'; h.strokeStyle = '#202020'; g.lineWidth = h.lineWidth = 2; for (let x = 0; x < n; x += n / 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, n); g.stroke(); h.beginPath(); h.moveTo(x, 0); h.lineTo(x, n); h.stroke(); }
    },
    ecorce(g, n, h) {
      g.fillStyle = '#4a3a2c'; g.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
      for (let i = 0; i < n / 3; i++) { const x = rnd() * n, w = 2 + rnd() * 5, c = 30 + rnd() * 60 | 0; g.fillStyle = 'rgba(' + c + ',' + (c * 0.8 | 0) + ',' + (c * 0.6 | 0) + ',0.75)'; g.fillRect(x, 0, w, n); h.fillStyle = 'rgba(' + (rnd() < 0.5 ? '255,255,255' : '0,0,0') + ',0.4)'; h.fillRect(x, 0, w, n); }
      taches(g, n, 'rgba(90,110,60,A)', 8, 40, 0.3); grain(g, n, n * 30, 0.4, 2);
    },
    rouille(g, n, h) {                                       // tôle ondulée rouillée
      g.fillStyle = '#6d7377'; g.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
      for (let x = 0; x < n; x += 8) { const d = g.createLinearGradient(x, 0, x + 8, 0); d.addColorStop(0, 'rgba(255,255,255,0.18)'); d.addColorStop(0.5, 'rgba(0,0,0,0.2)'); d.addColorStop(1, 'rgba(255,255,255,0.18)'); g.fillStyle = d; g.fillRect(x, 0, 8, n); const e = h.createLinearGradient(x, 0, x + 8, 0); e.addColorStop(0, '#d0d0d0'); e.addColorStop(0.5, '#303030'); e.addColorStop(1, '#d0d0d0'); h.fillStyle = e; h.fillRect(x, 0, 8, n); }
      taches(g, n, 'rgba(140,70,25,A)', 50, 50, 0.65); taches(g, n, 'rgba(60,35,18,A)', 25, 30, 0.6); grain(g, n, n * 40, 0.5, 2);
    },
    crepi(g, n, h) {                                         // façade enduite
      g.fillStyle = '#b8b2a4'; g.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
      taches(g, n, 'rgba(70,65,55,A)', 35, 70, 0.4); taches(g, n, 'rgba(235,230,215,A)', 25, 60, 0.4);
      grain(g, n, n * 70, 0.5, 2); grain(h, n, n * 70, 0.7, 2);
    },
    tissu(g, n, h) {                                         // toile à fibres (bâches)
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
      for (let i = 0; i < n; i += 2) { g.fillStyle = 'rgba(0,0,0,' + (0.05 + rnd() * 0.1) + ')'; g.fillRect(i, 0, 1, n); g.fillRect(0, i, n, 1); h.fillStyle = 'rgba(0,0,0,0.25)'; h.fillRect(i, 0, 1, n); h.fillRect(0, i, n, 1); }
      taches(g, n, 'rgba(70,60,40,A)', 14, 50, 0.3);
    },
    feuillage(g, n, h) {
      g.fillStyle = '#3f6a2a'; g.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
      for (let i = 0; i < n * 3; i++) { const x = rnd() * n, y = rnd() * n, r = 2 + rnd() * 5, c = 40 + rnd() * 100 | 0;
        g.fillStyle = 'rgba(' + (c * 0.6 | 0) + ',' + (c + 60 | 0) + ',' + (c * 0.3 | 0) + ',0.8)'; g.beginPath(); g.ellipse(x, y, r, r * 0.5, rnd() * 3, 0, 6.3); g.fill();
        h.fillStyle = 'rgba(' + (rnd() < 0.5 ? '255,255,255' : '0,0,0') + ',0.3)'; h.beginPath(); h.ellipse(x, y, r, r * 0.5, rnd() * 3, 0, 6.3); h.fill(); }
    },
  };
  // renvoie { map, bump } d'un preset (mis en cache). Sans DOM : { map: null, bump: null }.
  function base(nom) {
    if (!DOM || !GEN[nom]) return { map: null, bump: null };
    if (cache[nom]) return cache[nom];
    const n = 256, c = toile(n), b = toile(n);
    GEN[nom](c.getContext('2d'), n, b.getContext('2d'));
    return cache[nom] = { c, b };
  }
  // matériau PBR avec texture : nom du preset, répétitions, teinte (multiplie la texture), rugosité, métal, relief
  function pbr(nom, rx = 1, ry = 1, opt = {}) {
    const m = new THREE.MeshStandardMaterial({ color: opt.couleur !== undefined ? opt.couleur : 0xffffff, roughness: opt.rugosite !== undefined ? opt.rugosite : 0.9, metalness: opt.metal || 0 });
    if (opt.emissive !== undefined) { m.emissive = new THREE.Color(opt.emissive); m.emissiveIntensity = opt.emissiveIntensity || 1; }
    const o = base(nom); if (!o.c) { if (opt.repli !== undefined) m.color.set(opt.repli); return m; }
    m.map = tuile(o.c, rx, ry, true); m.bumpMap = tuile(o.b, rx, ry, false); m.bumpScale = opt.relief !== undefined ? opt.relief : 1.2;
    return m;
  }
  // texture seule (par exemple pour modifier ensuite une géométrie)
  function carte(nom, rx = 1, ry = 1) { const o = base(nom); return o.c ? tuile(o.c, rx, ry, true) : null; }
  return { pbr, carte, noms: Object.keys(GEN) };
}
