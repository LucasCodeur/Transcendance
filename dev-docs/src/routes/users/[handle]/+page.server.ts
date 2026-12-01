import { error } from '@sveltejs/kit';
import { handleSchema } from '#lib/schemas/handle.ts';
import { getPublicProfile } from '#lib/server/profile/service.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
	const handle = handleSchema.safeParse(params.handle);

	if (!handle.success) error(404, 'Not found');
	
	const profile = await getPublicProfile(handle.data);
	if (!profile) error(404, 'Not found');

	return { profile, isOwnProfile: locals.user?.id === profile.id };
}
