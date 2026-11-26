import { error } from '@sveltejs/kit';
import { getPublicProfile } from '#lib/server/profile/service.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
	const profile = await getPublicProfile(params.id);

	if (!profile) error(404, 'Not found');

	return { profile, isOwnProfile: locals.user?.id === profile.id };
}
