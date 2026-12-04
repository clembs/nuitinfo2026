import { db } from '#lib/server/db/index.js';

export async function load() {
	const inventions = await db.query.inventions.findMany({
		with: {
			annee: true,
			inventeurs: true,
			thematiques: true
		}
	});

	

	return { inventions };
}
