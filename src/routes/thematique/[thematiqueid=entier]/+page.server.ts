import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.js';
import { resumeInvention } from '#lib/server/db/requetes.js';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  const thematique = await db.query.thematiques.findFirst({
    where: { id: params.thematiqueid },
    with: { inventions: resumeInvention },
  });

  if (!thematique) error(404, "Cette thématique n'existe pas.");

  return { thematique };
};
