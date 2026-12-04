/* lien de retour vers le site général : ?retour=URL, sinon la page d'exemple de la vignette */
{ const u = new URLSearchParams(location.search).get('retour'); let sur = false; try { sur = /^(https?|file):$/.test(new URL(u, location.href).protocol); } catch {}   // refuse javascript: et autres
  $('siteMusee').href = u && sur ? u : 'vignette/exemple.html'; }
