const MUSEE_B64 = @glb(musee.glb);
window.__musee = true;
const SEUIL = 50, BASE = 28, N = 120;          // PM2.5 en µg/m³
const $ = id => document.getElementById(id);
$('seuilTxt').textContent = SEUIL; $('jaugeSeuil').style.left = SEUIL + '%';
const fini = () => $('chargement').classList.add('fini');

