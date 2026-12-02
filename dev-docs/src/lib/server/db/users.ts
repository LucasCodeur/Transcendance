import { randomInt } from 'node:crypto';
import { TAG_LENGTH } from '#lib/schemas/handle.ts';
import { db } from './client.js';

export type User = {
	id: string;
	tag: string;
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
		tag: row.tag,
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
	
	return withFreeTag(data.displayName, async (tag) => {
		const row: UserRow = await db.orm.public.User.create({
			email: data.email,
			tag: tag,
			displayName: data.displayName,
			passwordHash: data.passwordHash
		});

		return toUser(row);
	})
}

export function isUniqueViolation(error: unknown): boolean {
	return (
		typeof error === 'object' &&
		error !== null &&
		'sqlState' in error &&
		error.sqlState === '23505'
	);
}

const HANDLE_CONSTRAINT = 'User_displayName_tag_key';
const MAX_TAG_ATTEMPTS = 20;

export class NameUnavailableError extends Error {
	constructor(displayName: string) {
		super(`No free tag left for the name "${displayName}"`);
		this.name = 'NameUnavailableError';
	}
}

function generateTag(): string {
	return randomInt(10 ** TAG_LENGTH).toString().padStart(TAG_LENGTH, '0');
}

function isHandleTaken(error: unknown): boolean {
	if (isUniqueViolation(error) && (error as { constraint?: unknown}).constraint === HANDLE_CONSTRAINT)
		return true;
	return false;
}

export async function withFreeTag<T>(
	displayName: string,
	attempt: (tag: string) => Promise<T>,
	firstTag?: string
): Promise<T> {
	for (let i = 0; i < MAX_TAG_ATTEMPTS; i++) {
		const tag = i === 0 && firstTag ? firstTag : generateTag();

		try {
			return await attempt(tag);
		} catch (error) {
			if (!isHandleTaken(error)) throw error;
		}
	}
	throw new NameUnavailableError(displayName);
}


export async function updateUserProfile(id: string,
	currentTag: string,
	profile: { displayName: string; bio: string | null }
): Promise<string> {
	await db.orm.public.User.where({ id }).update({ displayName: profile.displayName, bio: profile.bio });

	return withFreeTag(profile.displayName, async (tag) => {
		const row = await db.orm.public.User.where({ id }).update({ displayName: profile.displayName, bio: profile.bio, tag });

		return tag;
	}, currentTag)
}

export async function findUserByHandle(displayName: string, tag: string): Promise<User | null> {
	const row = await db.orm.public.User.first({ displayName, tag });

	return row ? toUser(row) : null;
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
	tag: string;
	displayName: string;
	bio: string | null;
	avatarId: string | null;
	createdAt: Date;
};

export async function findPublicProfileByHandle(displayName: string, tag: string): Promise<PublicProfile | null> {
	const row = await db.orm.public.User.select('id', 'tag', 'displayName', 'bio', 'avatarId', 'createdAt').first({ displayName, tag });

	return row ? { ...row, createdAt: new Date(row.createdAt) } : null;
}
