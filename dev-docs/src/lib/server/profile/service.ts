import { findPublicProfileById, type PublicProfile } from "#lib/server/db/users.ts";

export async function getPublicProfile(userId: string): Promise<PublicProfile | null> {
	return findPublicProfileById(userId);
}
