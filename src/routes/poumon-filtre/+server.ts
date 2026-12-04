// Expérience 3D du Poumon-Filtre urbain (musée, simulations), servie depuis le paquet poumon-filtre-urbain.
// Un seul fichier HTML autonome : three.js et les modèles 3D sont inclus, aucun autre fichier à servir.
import experience from 'poumon-filtre-urbain/experience/index.html?raw';

import type { RequestHandler } from './$types';

export const GET: RequestHandler = () =>
  new Response(experience, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
