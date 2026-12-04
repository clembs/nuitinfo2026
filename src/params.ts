import { defineParams } from '@sveltejs/kit/params';

export const params = defineParams({
  /** Une année sur quatre chiffres, par exemple `2030`. */
  annee: (param) => (/^[1-9]\d{3}$/.test(param) ? Number(param) : undefined),
  /** Un identifiant numérique strictement positif, sans zéro en tête. */
  entier: (param) => (/^[1-9]\d*$/.test(param) ? Number(param) : undefined),
});
