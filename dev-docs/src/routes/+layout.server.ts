import type { LayoutServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db/client.ts'

export const load: LayoutServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
        return {
            user: null,
            organizations: [],
        };
    }
	const user = locals.user;
	const userObj = await db.orm.public.User.where({ id: user.id }).include("organizations").first();
	const organizations = userObj?.organizations ?? [];

	return {
		user: user,
		organizations: organizations,
	};
};
