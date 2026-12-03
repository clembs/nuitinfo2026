function fabriqueFoule(THREE, mat, alea, pnj) {
  // pnj (optionnel) : () => { obj, maj(dt, vitesse) } | null — personnage animé ; sinon piéton à blocs.
  // Géométries partagées : pivot en haut pour jambes et bras.
  const bx = (w, h, d, oy) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, oy, 0); return g; };
  const G = {
    torse: bx(0.40, 0.58, 0.23, 0),
    tete: new THREE.SphereGeometry(0.115, 8, 6),
    jambe: bx(0.16, 0.84, 0.18, -0.42),
    bras: bx(0.10, 0.60, 0.12, -0.30),
    sac: bx(0.26, 0.32, 0.12, 0),
    chapeau: new THREE.CylinderGeometry(0.12, 0.14, 0.09, 8),
  };
  const cache = new Map();
  const M = (hex, rug) => { const k = hex + '|' + (rug || 0.85); if (!cache.has(k)) cache.set(k, mat(hex, rug || 0.85, 0)); return cache.get(k); };
  const PEAUX = [0xf1c9a5, 0xd9a273, 0xb07a52, 0x8a5a3b, 0x5e3b27];
  const HAUTS = [0xc0392b, 0x2e86c1, 0x27ae60, 0xf1c40f, 0xecf0f1, 0x8e44ad, 0xe67e22, 0x34495e, 0x16a085, 0xd35400];
  const BAS = [0x2c3e50, 0x1b2631, 0x5d6d7e, 0x6e5a3c, 0x3b4a6b, 0x7f8c8d];
  const pick = (a) => a[Math.floor(alea(0, a.length)) % a.length];
  const TWO_PI = Math.PI * 2;

  return function foule(n, zone, parent, options) {
    const o = options || {};
    const [vmin, vmax] = o.vitesse || [0.8, 1.6];
    const hauts = o.couleurs && o.couleurs.length ? o.couleurs : HAUTS;
    const evite = o.evitePos || [];
    const marge = 0.5;
    const dedans = (x, z, extra) => evite.some((e) => (x - e.x) ** 2 + (z - e.z) ** 2 < (e.r + extra) ** 2);
    const pointLibre = () => {
      let x, z;
      for (let i = 0; i < 20; i++) {
        x = alea(zone.x0 + marge, zone.x1 - marge); z = alea(zone.z0 + marge, zone.z1 - marge);
        if (!dedans(x, z, 0.5)) break;
      }
      return { x, z };
    };
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const out = [];

    for (let i = 0; i < n; i++) {
      const g = new THREE.Group();
      const h = alea(1.5, 1.85);
      g.scale.setScalar(h / 1.72);
      const peau = M(pick(PEAUX), 0.7), haut = M(pick(hauts)), bas = M(pick(BAS));

      const R = pnj ? pnj() : null;                          // vrai personnage animé, ou null
      const stub = () => ({ rotation: { x: 0, y: 0, z: 0 } });
      let torse = stub(), jG = stub(), jD = stub(), bG = stub(), bD = stub();
      if (R) { g.scale.setScalar(h / 1.72 * 0.98); g.add(R.obj); }
      else {
      torse = new THREE.Mesh(G.torse, haut); torse.position.y = 1.12; g.add(torse);
      const tete = new THREE.Mesh(G.tete, peau); tete.position.y = 1.52; g.add(tete);
      const pivot = (geo, m, x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); p.add(new THREE.Mesh(geo, m)); g.add(p); return p; };
      jG = pivot(G.jambe, bas, -0.10, 0.84); jD = pivot(G.jambe, bas, 0.10, 0.84);
      bG = pivot(G.bras, haut, -0.26, 1.38); bD = pivot(G.bras, haut, 0.26, 1.38);
      const r = alea(0, 1);
      if (r < 0.25) { const s = new THREE.Mesh(G.sac, M(pick(BAS))); s.position.set(0, 1.12, -0.17); g.add(s); }
      else if (r < 0.45) { const c = new THREE.Mesh(G.chapeau, M(pick(HAUTS))); c.position.y = 1.65; g.add(c); }
      }

      const p0 = pointLibre();
      g.position.set(p0.x, 0, p0.z);
      g.rotation.y = alea(0, TWO_PI);
      const st = { cible: pointLibre(), v: alea(vmin, vmax), pause: 0, phase: alea(0, TWO_PI), marche: 1 };
      if (alea(0, 1) < 0.3) { st.pause = alea(0.2, 2); }

      g.userData.maj = (dt, now) => {
        dt = Math.min(Math.max(dt || 0, 0), 0.1);
        let amp = 0; // amplitude de marche 0..1
        if (st.pause > 0) {
          st.pause -= dt;
          if (st.pause <= 0) { st.cible = pointLibre(); st.v = alea(vmin, vmax); }
          // attente : léger balancement du corps et des bras
          const t = (now || 0) + st.phase;
          g.rotation.y += Math.sin(t * 0.7) * 0.2 * dt;
          bG.rotation.x = Math.sin(t * 1.5) * 0.05; bD.rotation.x = -bG.rotation.x;
          jG.rotation.x *= 0.8; jD.rotation.x *= 0.8;
          torse.rotation.z = Math.sin(t * 1.2) * 0.02;
        } else {
          const p = g.position;
          let dx = st.cible.x - p.x, dz = st.cible.z - p.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.4) { st.pause = alea(1, 4); }
          else {
            dx /= d; dz /= d;
            // répulsion douce autour des zones à éviter
            for (const e of evite) {
              const ex = p.x - e.x, ez = p.z - e.z, ed = Math.hypot(ex, ez), lim = e.r + 1.5;
              if (ed < lim && ed > 1e-4) { const w = (lim - ed) / 1.5 * 1.5; dx += ex / ed * w; dz += ez / ed * w; }
            }
            const dn = Math.hypot(dx, dz) || 1; dx /= dn; dz /= dn;
            // rotation vers la direction (angle le plus court, vitesse limitée)
            const cible = Math.atan2(dx, dz);
            let da = ((cible - g.rotation.y + Math.PI) % TWO_PI + TWO_PI) % TWO_PI - Math.PI;
            g.rotation.y += clamp(da, -4 * dt, 4 * dt);
            const av = Math.cos(da) > 0 ? 1 : 0.2; // ralentit s'il doit se retourner
            const pas = st.v * av * dt;
            p.x += Math.sin(g.rotation.y) * pas; p.z += Math.cos(g.rotation.y) * pas;
            // jamais dans un obstacle : éjection radiale
            for (const e of evite) {
              const ex = p.x - e.x, ez = p.z - e.z, ed = Math.hypot(ex, ez);
              if (ed < e.r + 0.3) { const k = (e.r + 0.3) / (ed || 1e-4); p.x = e.x + (ed ? ex * k : e.r + 0.3); p.z = e.z + (ed ? ez * k : 0); }
            }
            p.x = clamp(p.x, zone.x0, zone.x1); p.z = clamp(p.z, zone.z0, zone.z1);
            if (dedans(st.cible.x, st.cible.z, 0.3)) st.cible = pointLibre();
            st.phase += pas * 4.2; // cadence liée à la longueur de pas
            amp = av;
            const s = Math.sin(st.phase) * 0.7 * amp;
            jG.rotation.x = s; jD.rotation.x = -s;
            bG.rotation.x = -s * 0.8; bD.rotation.x = s * 0.8;
            torse.rotation.z = 0;
          }
        }
        if (R) R.maj(dt, amp ? st.v * amp : 0); else g.children[0].position.y = 1.12 + (amp ? Math.abs(Math.sin(st.phase)) * 0.025 : 0);
      };
      parent.add(g);
      out.push(g);
    }
    return out;
  };
}
