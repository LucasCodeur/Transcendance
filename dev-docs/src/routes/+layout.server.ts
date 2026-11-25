import type { LayoutServerLoad } from './$types';
import { db } from '#lib/server/db/client.ts'

export const load: LayoutServerLoad = async ({ locals }) => {
	const user = locals.user;
	if (!user) {
		return {
			user: null,
			trees: [],
		};
	}
	const trees = await db.orm.genealogy.Tree.where({ }).all(); // TMP TO CHANGE

	return {
		user: user,
		trees: trees
	};
};
