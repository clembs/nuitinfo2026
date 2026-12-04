import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.js';
import { resumeInvention } from '#lib/server/db/requetes.js';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  const inventeur = await db.query.inventeurs.findFirst({
    where: { id: params.inventeurid },
    with: { inventions: resumeInvention },
  });

  if (!inventeur) error(404, "Cet inventeur n'existe pas.");

  return { inventeur };
};
