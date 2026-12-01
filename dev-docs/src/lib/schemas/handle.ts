import { z } from 'zod';
import { displayNameSchema } from './auth.ts';

export const TAG_LENGTH = 4;
export const tagSchema = z.string().regex(/^\d{4}$/, 'Use the format name#1234');

function splitHandle(handle: string): { displayName: string; tag: string} {
	const pos = handle.lastIndexOf('#');

	if (pos === -1)
		return { displayName: handle, tag: '' };

	return { displayName: handle.slice(0, pos), tag: handle.slice(pos + 1) };
}

export const handleSchema = z
	.string()
	.trim()
	.transform(splitHandle)
	.pipe(z.object({ displayName: displayNameSchema, tag: tagSchema }));

export type Handle = z.output<typeof handleSchema>;
