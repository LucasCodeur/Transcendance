import { redirect } from '@sveltejs/kit';

export function load({ locals, params, url }) {
	if (!locals.user)
		redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);

	const treeId = params.treeId;

	return {
		treeId: treeId
	};
};
