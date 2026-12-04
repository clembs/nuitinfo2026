/* ---------- simulation : cycle de trafic + bruit corrélé + pics de pollution ---------- */
let t = 0, bruit = 0, pic = 0, secu = false, secuFin = 0, pm = BASE, co2 = 430;
const hist = [];
function mesure() {
  t++;
  bruit = bruit * 0.9 + (Math.random() - 0.5) * 2.4;
  if (!secu && Math.random() < tauxPic) pic += 14 + Math.random() * 14;     // chantier, heure de pointe
  pic *= secu ? 0.82 : 0.975;                                              // ventilateurs au max : l'air se purifie vite
  pm = Math.max(3, baseAir + 7 * Math.sin(t / 50) + pic + bruit);
  co2 = 430 + 28 * Math.sin(t / 70) + pm * 1.1 + bruit * 3 - (secu ? 25 : 0);
  return { pm, co2: Math.round(co2) };
}
function log(m) { const li = document.createElement('li'); li.textContent = new Date().toLocaleTimeString('fr-FR') + ' — ' + m; $('journal').prepend(li); }

function couleur(alerte) {
  if (fanMat) { fanMat.emissive.set(alerte ? 0xff2a1a : 0x000000); fanMat.emissiveIntensity = alerte ? 0.8 : 0; }
}
function alerter(msg) {
  sonUI('alarme');
  document.body.classList.add('alerte'); $('statut').textContent = '⚠ ' + msg; $('mode').textContent = 'AU MAXIMUM';
  secu = true; secuFin = t + 15; couleur(true); log(msg);
}
function normal() {
  document.body.classList.remove('alerte'); $('statut').textContent = '✓ Air sain.'; $('mode').textContent = 'auto';
  secu = false; couleur(false); log('Air redevenu sain, ventilateurs en mode automatique.');
}

function tick() {
  const r = mesure();
  hist.push(r.pm); if (hist.length > N) hist.shift();
  const b = Math.round(r.pm);
  $('bpm').textContent = b + ' µg/m³'; $('repereBpm').textContent = b;
  $('bpm').className = 'big ' + (r.pm > SEUIL ? 'alert' : 'ok');
  $('pa').textContent = r.co2 + ' ppm';
  if (brume) brume.material.opacity = Math.min(0.5, Math.max(0, (r.pm - 12) / 100));   // la brume épaissit avec les particules
  const enAlerte = document.body.classList.contains('alerte');
  if (r.pm > SEUIL && !enAlerte) alerter('PM2.5 à ' + b + ' µg/m³ (> ' + SEUIL + ') : ventilateurs au maximum, alerte qualité de l\'air envoyée à la mairie.');
  if (enAlerte && r.pm <= SEUIL - 15 && t >= secuFin) normal();
  const jd = r.pm > SEUIL; $('jauge').classList.toggle('depasse', jd);
  $('jaugeFill').style.width = Math.min(100, r.pm) + '%'; $('jauge').setAttribute('aria-valuenow', b);
  $('zone').textContent = jd ? '▲ Au-dessus du seuil' : '● Sous le seuil';
  const vp = secu ? 100 : Math.round((2 + 12 * Math.min(1, pm / SEUIL)) / 30 * 100);
  $('ventFill').style.width = vp + '%'; $('ventPct').textContent = vp + ' % de la vitesse max';
  majEcrans(); dessine();
}
function dessine() {
  const c = $('c'), g = c.getContext('2d'), W = c.width, H = c.height, y = v => H - (v / 100) * H;
  g.clearRect(0, 0, W, H);
  g.strokeStyle = '#d6322e'; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(0, y(SEUIL)); g.lineTo(W, y(SEUIL)); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#5b6568'; g.font = '20px system-ui'; g.fillText('seuil ' + SEUIL, 6, y(SEUIL) - 8);
  g.lineWidth = 3; g.strokeStyle = '#0b5a66'; g.beginPath();
  hist.forEach((v, i) => { const x = i / (N - 1) * W; i ? g.lineTo(x, y(v)) : g.moveTo(x, y(v)); });
  g.stroke();
}
function appuyerBouton() {                              // le bouton 3D du socle s'enfonce puis remonte
  sonUI('bouton');
  if (!boutonTete) return;
  if (boutonAnim) boutonAnim.kill(); else boutonY0 = boutonTete.position.y;
  boutonTete.position.y = boutonY0;
  boutonAnim = gsap.to(boutonTete.position, { y: boutonY0 - 0.03, duration: 0.09, ease: 'power2.out', yoyo: true, repeat: 1, onComplete: () => { boutonTete.position.y = boutonY0; boutonAnim = null; } });
}
window.etatAir = () => ({ pm, co2, secu, seuil: SEUIL });
function simulerDepassement() { appuyerBouton(); pic += 45; tick(); }
$('btn').addEventListener('click', simulerDepassement);
for (let i = 0; i < 30; i++) hist.push(mesure().pm);
tick(); setInterval(tick, 1000);

