/* lien de retour vers le site général : ?retour=URL, sinon la page d'exemple de la vignette */
{ const u = new URLSearchParams(location.search).get('retour'); $('siteMusee').href = u || 'vignette/exemple.html'; }
