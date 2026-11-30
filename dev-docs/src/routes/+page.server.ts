import { redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db/client.ts'
import type { Tree } from '#lib/server/tree/types.ts'
import { geneaDB } from '#lib/server/db/gedcom.ts'

export async function load({ locals, url }) {
	if (!locals.user)
		redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);

	const availableTreeHeaders: TreeHeader[] = await db.orm.genealogy.Tree.where({ }).all() ?? []; // TMP TO CHANGE
	let availableTrees: Tree[] = [];

	if (availableTreeHeaders) {
		availableTrees = await Promise.all(
			availableTreeHeaders.map((header) => geneaDB.getTree(header.id))
		);
	}
	return {
		treeHeaders: availableTreeHeaders, // TODO: + recuperer les perms
		trees: availableTrees,
	};
};
