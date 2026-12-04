// API du paquet. Rien ne touche au navigateur à l'import : marche avec le rendu côté serveur (SSR).
const ID = 'poumon-filtre-vignette';

/** Charge la vignette (définit l'élément <poumon-filtre-3d>). */
export function definirVignette() {
  return typeof window === 'undefined' ? Promise.resolve() : import('./vignette.js');
}

/**
 * Pose la vignette 3D fixe en haut à droite de la page. Un clic ouvre l'expérience.
 * @param {object} [o]
 * @param {string} [o.href]   adresse de l'expérience (par défaut 'poumon-filtre/index.html' ; ?retour= vers la page courante est ajouté)
 * @param {string} [o.hauteur] hauteur CSS (par défaut '15vh')
 * @param {string} [o.marge]   écart aux bords (par défaut '16px')
 * @param {number} [o.croissance] 0..1 : stade de l'arbre (1 = adulte)
 * @returns {Promise<HTMLElement|null>} l'élément, ou null côté serveur
 */
export async function monterVignette(o = {}) {
  if (typeof window === 'undefined') return null;
  await definirVignette();
  const base = o.href || 'poumon-filtre/index.html';
  const href = /[?&]retour=/.test(base) ? base : base + (base.includes('?') ? '&' : '?') + 'retour=' + encodeURIComponent(location.href);   // retour vers la page courante
  let el = document.getElementById(ID);
  if (!el) { el = document.createElement('poumon-filtre-3d'); el.id = ID; el.setAttribute('sans-texte', ''); el.setAttribute('href', href); document.body.appendChild(el); }   // href avant l'insertion : l'élément le lit en entrant dans la page
  else { el.setAttribute('href', href); el.shadowRoot?.querySelector('a')?.setAttribute('href', href); }
  const h = o.hauteur || '15vh', m = o.marge || '16px';
  Object.assign(el.style, { position: 'fixed', top: m, right: m, height: h, width: `calc(${h} * 0.8)`, maxWidth: 'none', zIndex: '1000' });
  if (o.croissance != null) el.croissance = o.croissance;
  return el;
}

/** Retire la vignette posée par monterVignette. */
export function demonterVignette() {
  if (typeof document !== 'undefined') document.getElementById(ID)?.remove();
}
