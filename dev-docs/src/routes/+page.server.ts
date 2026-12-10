import { redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db/client.ts';
import type { Tree } from '#lib/server/tree/types.ts';
import { getAvailableTrees } from '#lib/tree/service.ts';
import { geneaDB } from '#lib/server/db/gedcom.ts';

export async function load({ locals, url, parent }) {
	if (!locals.user)
		redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);

	const availableTreeHeaders: TreeHeader[] = await db.orm.genealogy.Tree.where({ }).all() ?? []; // TMP TO CHANGE
	// const availableTrees: Tree[] = await Promise.all(
	// 	availableTreeHeaders.map((header) => geneaDB.getTreeByGeneration(header.id))
	// );

	const data = await parent();
	const availableTrees: Tree[] = await getAvailableTrees(data.user.id, data.organizations[0].id);

	return {
		treeHeaders: availableTreeHeaders, // TODO: + recuperer les perms
		trees: availableTrees,
	};
};
