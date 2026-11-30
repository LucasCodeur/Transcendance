import { redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db/client.ts';
import type { Tree } from '#lib/server/tree/types.ts';

export async function load({ locals, params, url }) {
	if (!locals.user)
		redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);

	const focused: Person = db.orm.genealogy.Person.where({ id: url.searchParams.get('focused') });
	const tree: Tree = db.orm.genealogy.Tree.where({ id:params.treeId }).first(); // takes Lucas' function

	return {
		tree: tree,
		focusedIndividual: focused,
	};
};
