/* Vignette 3D du Poumon-Filtre urbain pour le site du musée.
   Usage : <script src="poumon-vignette.js" defer></script>  (script classique : marche aussi en file://)
           <poumon-filtre-3d href="poumon-filtre/index.html?retour=../index.html"></poumon-filtre-3d>
   Attributs : sans-texte (carte sans légende, l'arbre remplit le cadre).
   Propriété : el.croissance = 0..1 → l'arbre passe par ses stades (pousse → arbre complet), p. ex. selon le défilement.
   Sans croissance fixée, l'arbre complet est affiché. Un clic (ou Entrée) ouvre la page du Poumon-Filtre.
   Les modèles sont inclus dans ce fichier : marche aussi en double-clic (file://). */
const ARBRES_B64 = ['__ARBRES_B64__'];                      // un modèle par stade, du plus petit au plus grand
const CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0';

class PoumonFiltre3D extends HTMLElement {
  constructor() {
    super(); this._croissance = 1;
    if (Object.prototype.hasOwnProperty.call(this, 'croissance')) { const v = this.croissance; delete this.croissance; this.croissance = v; }   // valeur posée avant le chargement du script
  }
  get croissance() { return this._croissance; }
  set croissance(v) { this._croissance = Math.min(1, Math.max(0, +v || 0)); }
  connectedCallback() {
    if (this.shadowRoot) return;
    const href = this.getAttribute('href') || 'poumon-filtre/index.html';
    const titre = this.getAttribute('titre') || 'Poumon-Filtre urbain';
    const texte = !this.hasAttribute('sans-texte');
    const r = this.attachShadow({ mode: 'open' });
    r.innerHTML = `<style>
      :host { display:block; width:100%; max-width:420px; aspect-ratio:3/4; font-family:system-ui, sans-serif; }
      a { position:relative; display:block; width:100%; height:100%; border-radius:14px; overflow:hidden; color:#111; text-decoration:none;
          background:radial-gradient(ellipse at 50% 70%, #e3f3ef 0%, #f6f4ee 65%); box-shadow:0 6px 24px rgba(0,0,0,.12); transition:box-shadow .3s, transform .3s; }
      a:hover { box-shadow:0 10px 36px rgba(11,107,102,.35); transform:translateY(-3px); }
      a:focus-visible { outline:3px solid #0f766e; outline-offset:4px; }
      :host([sans-texte]) { aspect-ratio:4/5; }
      canvas { position:absolute; inset:0; width:100%; height:100%; display:block; }
      .txt { position:absolute; left:0; right:0; bottom:0; padding:14px 16px; background:linear-gradient(transparent, rgba(246,244,238,.95) 40%); }
      .t { margin:0; font-size:1.15rem; font-weight:500; } .s { margin:.2rem 0 0; font-size:.85rem; color:#0f766e; }
      .charge { position:absolute; top:45%; left:0; right:0; text-align:center; font-size:.85rem; color:#555; }
    </style>
    <a href="${href}" aria-label="${titre} : ouvrir l'expérience 3D">
      <canvas aria-hidden="true"></canvas><p class="charge">Chargement de l'arbre…</p>
      ${texte ? `<div class="txt"><p class="t">${titre}</p><p class="s">Entrer dans l'expérience →</p></div>` : ''}
    </a>`;
    this.lancer(r.querySelector('canvas'), r.querySelector('a'), r.querySelector('.charge'), texte).catch(e => { r.querySelector('.charge').textContent = 'Cliquer pour ouvrir l\'expérience'; console.warn('vignette 3D :', e); });
  }
  async lancer(canvas, lien, charge, texte) {
    const THREE = await import(CDN + '/+esm');
    const { GLTFLoader } = await import(CDN + '/examples/jsm/loaders/GLTFLoader.js/+esm');
    const rendu = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9bb59a, 2.2));
    const soleil = new THREE.DirectionalLight(0xfff1dc, 2.4); soleil.position.set(4, 8, 5); scene.add(soleil);
    const pivot = new THREE.Group(); scene.add(pivot);
    const charger = b64 => new Promise((ok, ko) => new GLTFLoader().parse(Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer, '', ok, ko));
    const stades = [];
    for (const b64 of ARBRES_B64) {
      const g = await charger(b64), a = g.scene;
      a.traverse(o => { if (o.name === 'Brume' || /^feuilles_mortes/.test(o.name)) o.visible = false; });   // brume et feuilles au sol : réservées au musée
      const bb = new THREE.Box3(); a.updateMatrixWorld(true); a.traverse(o => { if (o.isMesh && o.visible && o.parent.visible) bb.expandByObject(o); });
      const c = bb.getCenter(new THREE.Vector3()); a.position.set(-c.x, -bb.min.y, -c.z);
      const grp = new THREE.Group(); grp.add(a); grp.visible = false; grp.scale.setScalar(0.001); pivot.add(grp);
      const ventilos = [], mats = []; a.traverse(o => { if (/^Ventilo/.test(o.name)) ventilos.push(o); if (o.isMesh) { o.material = o.material.clone(); mats.push([o.material, o.material.opacity]); } });
      stades.push({ grp, ventilos, mats, h: bb.max.y - bb.min.y, l: Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z), echelle: 0.001, op: 0 });
    }
    charge.remove();
    const N = stades.length, fin = stades[N - 1];
    const bas = texte ? 0.2 : 0.04;                         // place laissée à la légende en bas de la carte
    // cadrage : suit la taille du stade affiché, sans dépasser celui de l'arbre complet → l'arbre grandit dans le cadre
    const recul = (h, l) => { const t = Math.tan(cam.fov * Math.PI / 360); return Math.max(h * (1.08 + bas) / t / 2, l * 0.92 / t / 2 / cam.aspect); };
    let cadreH = fin.h, cadreL = fin.l;
    const placer = () => { const d = recul(cadreH, cadreL); cam.position.set(0, cadreH * (0.5 - bas * 0.6) + d * 0.16, d); cam.lookAt(0, cadreH * (0.47 - bas * 0.6), 0); };
    const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let survol = 0, cible = 0, visible = true, dernier = performance.now(), avant = -1;
    lien.addEventListener('pointerenter', () => cible = 1); lien.addEventListener('pointerleave', () => cible = 0);
    lien.addEventListener('focus', () => cible = 1); lien.addEventListener('blur', () => cible = 0);
    new IntersectionObserver(e => visible = e[0].isIntersecting).observe(this);   // pas de rendu hors écran
    let lw = 0, lh = 0;
    const taille = () => { const w = canvas.clientWidth, hh = canvas.clientHeight; if (w !== lw || hh !== lh) { lw = w; lh = hh; rendu.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix(); } };
    const boucle = now => {
      requestAnimationFrame(boucle);
      const dt = Math.min(0.05, (now - dernier) / 1000); dernier = now;
      if (!visible) return;
      const p = this._croissance * N, actif = Math.min(N - 1, Math.floor(p)), dans = Math.min(1, p - actif);   // stade affiché et avancée dans ce stade
      const k = Math.min(1, dt * (reduit ? 30 : 4));
      if (actif !== avant) {                                // changement de stade : le nouveau part de la taille de l'ancien
        const v = stades[avant], n = stades[actif];
        if (v && n.op < 0.05) n.echelle = Math.max(0.05, v.echelle * v.h / n.h);
        if (!v) { n.echelle = 0.82; n.op = 1; }
        avant = actif;
      }
      stades.forEach((s, i) => {
        const on = i === actif;
        if (on) s.echelle += (0.82 + 0.18 * (i === N - 1 ? 1 : dans) - s.echelle) * k;   // le stade grandit un peu avant de laisser place au suivant
        else s.echelle += ((stades[actif].h * stades[actif].echelle) / s.h - s.echelle) * k;   // l'ancien suit la taille du nouveau en s'effaçant
        s.op += ((on ? 1 : 0) - s.op) * k * 1.3;
        s.grp.visible = s.op > 0.01; s.grp.scale.setScalar(s.echelle);
        const opaque = s.op > 0.99;                          // fondu enchaîné : transparence seulement pendant la transition
        s.mats.forEach(([m, o]) => { m.transparent = !opaque || o < 1; m.opacity = o * Math.min(1, s.op); m.depthWrite = opaque; });
      });
      const s = stades[actif];
      cadreH += (Math.max(s.h * 2.1, fin.h * 0.6) - cadreH) * k * 0.5; cadreL += (Math.max(s.l * 1.8, fin.l * 0.6) - cadreL) * k * 0.5;   // léger zoom seulement : la croissance reste visible
      cadreH = Math.min(cadreH, fin.h); cadreL = Math.min(cadreL, fin.l);
      survol += (cible - survol) * Math.min(1, dt * 6);
      if (!reduit) { pivot.rotation.y += dt * (0.25 + survol * 0.9); stades.forEach(t => t.ventilos.forEach(v => v.rotation.y += dt * (3 + survol * 12))); }
      pivot.scale.setScalar(1 + survol * 0.05);
      taille(); placer(); rendu.render(scene, cam);
    };
    requestAnimationFrame(boucle);
  }
}
customElements.define('poumon-filtre-3d', PoumonFiltre3D);
