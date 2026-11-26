import { redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db/client.ts'

export async function load({ locals, url }) {
	if (!locals.user)
		redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);

	const availableTreeHeaders = await db.orm.genealogy.Tree.where({ }).all(); // TMP TO CHANGE
	const availableTree = await db.orm.genealogy.Tree.where({ }).all(); // TMP TO CHANGE

	return {
		treeHeaders: availableTreeHeaders, // TODO: + recuperer les perms
		trees: availableTrees,
	};
};
