import { db } from '#lib/server/db/client.ts'

export async function load() {

	const availableTreeHeaders = await db.orm.genealogy.Tree.where({ }).all(); // TMP TO CHANGE

	return {
		treeHeaders: availableTreeHeaders
	};
};
