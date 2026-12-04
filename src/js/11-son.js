/* ---------- ambiances sonores procédurales (Web Audio, aucun fichier audio) ---------- */
const son = { ctx: null, maitre: null, actif: true, scene: null, nom: 'musee', pasAcc: 0, buf: null };
function sonInit() {                                     // appelé au premier geste de l'utilisateur (règle des navigateurs)
  if (son.ctx) { if (son.ctx.state === 'suspended' && son.actif) son.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  const c = son.ctx = new C();
  son.maitre = c.createGain(); son.maitre.gain.value = son.actif ? 0.8 : 0; son.maitre.connect(c.destination);
  const mk = kind => {
    const n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (kind === 'brun') { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; }
    return b;
  };
  son.buf = { blanc: mk('blanc'), brun: mk('brun') };
  sonScene(son.nom);
}
function sonSet(nom) { son.nom = nom; if (son.ctx) sonScene(nom); }
function sonScene(nom) {
  const c = son.ctx; if (!c) return;
  if (son.scene) {                                       // fondu sortant de l'ambiance précédente
    const o = son.scene; o.mort = true; o.g.gain.cancelScheduledValues(c.currentTime); o.g.gain.setTargetAtTime(0, c.currentTime, 0.4);
    setTimeout(() => { o.src.forEach(x => { try { x.stop(); } catch (e) { /* déjà arrêté */ } }); o.g.disconnect(); }, 2500);
  }
  const g = c.createGain(); g.gain.value = 0; g.connect(son.maitre); g.gain.setTargetAtTime(1, c.currentTime, 0.7);
  const s = son.scene = { g, src: [], mort: false, v: {} };
  const bruit = (kind, type, freq, q, vol) => {          // bruit filtré en boucle
    const n = c.createBufferSource(); n.buffer = son.buf[kind]; n.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const v = c.createGain(); v.gain.value = vol; n.connect(f); f.connect(v); v.connect(g); n.start(0, Math.random() * 3); s.src.push(n); return v;
  };
  const lfo = (param, freq, amp) => { const o = c.createOscillator(), a = c.createGain(); o.frequency.value = freq; a.gain.value = amp; o.connect(a); a.connect(param); o.start(); s.src.push(o); };
  const quand = (fn, min, max) => { const b = () => { if (s.mort) return; fn(); setTimeout(b, 1000 * (min + Math.random() * (max - min))); }; setTimeout(b, 1000 * (0.4 + Math.random() * min)); };
  const ton = (type, f0, f1, dur, vol, filtre) => {      // note courte (oiseau, klaxon, cloche...)
    const o = c.createOscillator(), v = c.createGain(), t = c.currentTime; o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + dur * 0.15); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(v); let sortie = v;
    if (filtre) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtre; v.connect(f); sortie = f; }
    sortie.connect(g); o.start(t); o.stop(t + dur + 0.05);
  };
  const souffle = (f0, f1, dur, vol) => {                // passage d'un véhicule : bruit dont le filtre monte puis descend
    const n = c.createBufferSource(); n.buffer = son.buf.brun; const f = c.createBiquadFilter(), v = c.createGain(), t = c.currentTime;
    f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur / 2); f.frequency.exponentialRampToValueAtTime(f0, t + dur);
    v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(vol, t + dur / 2); v.gain.linearRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(v); v.connect(g); n.start(t, Math.random() * 3); n.stop(t + dur + 0.1);
  };
  const oiseau = vol => { const f = 2200 + Math.random() * 2800, n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) setTimeout(() => { if (!s.mort) ton('sine', f * (1 + Math.random() * 0.2), f * (0.7 + Math.random() * 0.6), 0.08 + Math.random() * 0.08, vol); }, i * 140); };

  if (nom === 'musee') {
    bruit('brun', 'lowpass', 300, 0.7, 0.3);                           // grand volume d'air du hall
    bruit('blanc', 'bandpass', 180, 1, 0.012);                         // climatisation
    const m = bruit('blanc', 'bandpass', 650, 3, 0.008); lfo(m.gain, 0.2, 0.005);   // murmure lointain des visiteurs
    s.v.vent = bruit('blanc', 'bandpass', 800, 2, 0.01);               // ventilateurs de l'arbre : suit les PM2.5
    quand(() => { ton('sine', 880, 876, 2.2, 0.03); setTimeout(() => ton('sine', 1175, 1170, 2.2, 0.022), 260); }, 25, 50);   // carillon du musée
  } else if (nom === 'tres-urbain') {
    bruit('brun', 'lowpass', 260, 0.7, 0.5);                           // trafic
    const f = bruit('blanc', 'bandpass', 900, 0.8, 0.06); lfo(f.gain, 0.3, 0.03);   // foule du marché
    bruit('blanc', 'highpass', 5000, 0.5, 0.012);                      // friture des étals
    bruit('brun', 'bandpass', 100, 8, 0.1);                            // ronronnement des néons
    quand(() => { ton('sawtooth', 420, 400, 0.35, 0.05, 1200); ton('sawtooth', 530, 510, 0.35, 0.04, 1200); }, 7, 16);   // klaxon
    quand(() => souffle(250, 900, 3 + Math.random() * 2, 0.14), 5, 10);                                              // voiture qui passe
    quand(() => ton('sawtooth', 140 + Math.random() * 90, 110 + Math.random() * 90, 0.25, 0.015, 900), 0.8, 2.4);    // voix
    quand(() => { ton('sine', 1200, 1200, 0.5, 0.012); }, 12, 25);                                                    // sonnette de vélo
  } else if (nom === 'mi-urbain') {
    const v = bruit('brun', 'bandpass', 500, 0.6, 0.12); lfo(v.gain, 0.12, 0.07);   // vent dans les arbres
    bruit('brun', 'lowpass', 160, 0.7, 0.12);                                        // ville au loin
    quand(() => oiseau(0.035), 0.6, 2.2);
    quand(() => { ton('sine', 700, 950, 2.5, 0.012, 900); setTimeout(() => ton('sine', 950, 700, 2.5, 0.012, 900), 2500); }, 30, 55);   // sirène lointaine
    quand(() => souffle(300, 700, 3, 0.05), 9, 16);                                 // voiture sur la route
  } else {                                                                          // pas urbain
    const v = bruit('brun', 'bandpass', 420, 0.5, 0.16); lfo(v.gain, 0.1, 0.09);     // vent
    const h = bruit('blanc', 'highpass', 3500, 0.4, 0.01); lfo(h.gain, 0.15, 0.007); // herbes
    quand(() => oiseau(0.045), 0.5, 1.6);
    quand(() => { ton('sine', 750, 740, 0.3, 0.03); setTimeout(() => ton('sine', 600, 590, 0.4, 0.03), 380); }, 9, 18);  // coucou
    quand(() => ton('sawtooth', 120, 85, 1.3, 0.06, 420), 18, 36);                  // vache
    quand(() => ton('sawtooth', 330, 290, 0.7, 0.04, 900), 14, 28);                 // mouton
    s.v.eau = bruit('blanc', 'bandpass', 1400, 0.7, 0);                              // mare et ruisseau : plus fort près de l'eau
  }
}
function sonPas(surface) {                               // un pas : souffle bref filtré
  const c = son.ctx; if (!c || !son.scene) return;
  const n = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(), t = c.currentTime, herbe = surface === 'herbe';
  n.buffer = son.buf.blanc; f.type = 'lowpass'; f.frequency.value = (herbe ? 700 : 1700) * (0.8 + Math.random() * 0.5);
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(herbe ? 0.035 : 0.06, t + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  n.connect(f); f.connect(v); v.connect(son.scene.g); n.start(t, Math.random() * 3); n.stop(t + 0.12);
}
function majSon(dt) {                                    // appelé à chaque image
  const c = son.ctx; if (!c || !son.scene || !son.actif) return;
  const s = son.scene, jeu = mode === 'jeu' && monde;
  if (s.v.vent) s.v.vent.gain.setTargetAtTime(0.01 + 0.05 * Math.min(1, pm / SEUIL) * (secu ? 1.6 : 1), c.currentTime, 0.3);
  if (jeu) {
    const p = monde.joueur.position;
    if (s.v.eau) s.v.eau.gain.setTargetAtTime(0.07 * Math.max(0, 1 - Math.hypot(p.x - 18, p.z - 22) / 24), c.currentTime, 0.3);
    if (monde.vit > 0.4) { son.pasAcc += dt * monde.vit / 1.25; if (son.pasAcc >= 1) { son.pasAcc = 0; sonPas(nomMonde === 'pas-urbain' ? 'herbe' : 'pave'); } } else son.pasAcc = 0.7;
  }
}
function sonUI(type) {                                   // bruits d'interface : bouton du socle, alarme
  const c = son.ctx; if (!c || !son.actif) return;
  const t = c.currentTime, sortie = son.maitre;
  const note = (tp, f0, f1, d, vol, dec) => { const o = c.createOscillator(), v = c.createGain(); o.type = tp; o.frequency.setValueAtTime(f0, t + dec); o.frequency.exponentialRampToValueAtTime(f1, t + dec + d); v.gain.setValueAtTime(vol, t + dec); v.gain.exponentialRampToValueAtTime(0.0001, t + dec + d); o.connect(v); v.connect(sortie); o.start(t + dec); o.stop(t + dec + d + 0.05); };
  if (type === 'bouton') { note('sine', 150, 50, 0.2, 0.3, 0); note('square', 900, 400, 0.04, 0.05, 0); }
  else if (type === 'alarme') { [0, 0.22, 0.44].forEach(d => note('square', 880, 880, 0.14, 0.05, d)); }
}
{
  const b = document.createElement('button'); b.id = 'sonBtn'; b.type = 'button'; b.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-label', 'Son activé');
  b.textContent = '♪ Son'; document.body.appendChild(b);
  const maj = () => { b.setAttribute('aria-pressed', String(son.actif)); b.setAttribute('aria-label', son.actif ? 'Son activé' : 'Son coupé'); b.textContent = son.actif ? '♪ Son' : '♪ Son coupé'; };
  b.addEventListener('click', () => {
    son.actif = !son.actif; sonInit();
    if (son.maitre) son.maitre.gain.setTargetAtTime(son.actif ? 0.8 : 0, son.ctx.currentTime, 0.15);
    if (son.ctx && son.actif && son.ctx.state === 'suspended') son.ctx.resume();
    maj();
  });
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { if (son.actif) sonInit(); }, { capture: true }));   // démarrage au premier geste
  document.addEventListener('visibilitychange', () => { if (!son.ctx) return; if (document.hidden) son.ctx.suspend(); else if (son.actif) son.ctx.resume(); });
}

