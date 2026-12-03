import type { Handle } from '#lib/schemas/handle.ts';
import { findPublicProfileByHandle, type PublicProfile } from "#lib/server/db/users.ts";

export async function getPublicProfile(handle: Handle): Promise<PublicProfile | null> {
	return findPublicProfileByHandle(handle.displayName, handle.tag);
}
