import { db } from './client.js';

export type User = {
	id: string;
	email: string;
	displayName: string;
	bio: string | null;
	avatarId: string | null;
	passwordHash: string | null;
	totpSecret: string | null;
	totpLastStep: number | null;
	createdAt: Date;
	updatedAt: Date;
}

export type NewUser = {
	email: string;
	displayName: string;
	passwordHash: string | null;
}

type UserRow = Omit<User, 'createdAt' | 'updatedAt'> & { createdAt: string; updatedAt: string };

export function toUser(row: UserRow): User {
	return {
		id: row.id,
		email: row.email,
		displayName: row.displayName,
		bio: row.bio,
		avatarId: row.avatarId,
		passwordHash: row.passwordHash,
		totpSecret: row.totpSecret,
		totpLastStep: row.totpLastStep,
		createdAt: new Date(row.createdAt),
		updatedAt: new Date(row.updatedAt)
	};
}

export async function findUserByEmail(email: string): Promise<User | null> {
	const row: UserRow | null = await db.orm.public.User.first({email});

	return row ? toUser(row) : null;
}

export async function findUserById(id: string): Promise<User | null> {
	const row: UserRow | null = await db.orm.public.User.first({id});

	return row ? toUser(row) : null;
}

export async function createUser(data: NewUser): Promise<User> {
	const row: UserRow = await db.orm.public.User.create({
		email: data.email,
		displayName: data.displayName,
		passwordHash: data.passwordHash
	});
	
	return toUser(row);
}

export function isUniqueViolation(error: unknown): boolean {
	return (
		typeof error === 'object' &&
		error !== null &&
		'sqlState' in error &&
		error.sqlState === '23505'
	);
}

export async function updateUserProfile(id: string, profile: { displayName: string; bio: string | null }): Promise<void> {
	await db.orm.public.User.where({ id }).update({ displayName: profile.displayName, bio: profile.bio });
}

export async function setUserPasswordHashIfEmpty(id: string, passwordHash: string): Promise<boolean> {
	const count = await db.orm.public.User.where({ id}).where((u) => u.passwordHash.isNull()).updateAndCount({ passwordHash });

	return count === 1;
}

export async function updateUserPasswordHash(id: string, passwordHash: string): Promise<void> {
	await db.orm.public.User.where({ id }).update({ passwordHash });
}

export type PublicProfile = {
	id: string;
	displayName: string;
	bio: string | null;
	avatarId: string | null;
	createdAt: Date;
};

export async function findPublicProfileById(id: string): Promise<PublicProfile | null> {
	const row = await db.orm.public.User.select('id', 'displayName', 'bio', 'avatarId', 'createdAt').first({ id });

	return row ? { ...row, createdAt: new Date(row.createdAt) } : null;
}
