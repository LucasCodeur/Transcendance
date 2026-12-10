import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '#lib/server/db/client.ts';

export const load: PageServerLoad = async ({ params }) => {
	const family = await db.orm.genealogy.Partnership.where({ id: params.familyId });
	if (!family) error(404, 'Unknown family');
	return { family };
};
