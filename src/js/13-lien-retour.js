/* lien de retour vers le site général : ?retour=URL, sinon la page précédente, sinon la page d'exemple de la vignette */
{ const u = new URLSearchParams(location.search).get('retour'); let sur = false; try { sur = /^(https?|file):$/.test(new URL(u, location.href).protocol); } catch {}   // refuse javascript: et autres
  $('siteMusee').href = u && sur ? u : (/^https?:/.test(document.referrer) ? document.referrer : 'vignette/exemple.html'); }   // sinon la page d'où l'on vient
