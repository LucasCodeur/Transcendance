import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '#lib/server/db/client.ts';

export const load: PageServerLoad = async ({ params }) => {
	const person = await db.orm.genealogy.Person.where({ id: params.personId }).first();
	if (!person) error(404, 'Unknown person');
	return { person };
};
