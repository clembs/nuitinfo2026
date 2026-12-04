import { db } from '#lib/server/db/index.js';
import { eq } from 'drizzle-orm';
import { inventions } from '#lib/server/db/schema.js';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
    const invention = await db.query.inventions.findFirst({
        where: {
            slug: params.slug
        },
        with: {
            annee: true,
            inventeurs: true,
            thematiques: true
        }
    });

    return { invention };
};