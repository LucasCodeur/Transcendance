import { z } from 'zod';

export const userScheme = z.string()
				.trim()
				.regex(/^[a-zA-Z0-9_]+$/, 'Name must only contains A to Z, a to z, 0 to 9, and \'_\'')
				.min(2, 'Username must be at least 2 characters')
				.max(50, 'Username cannot exceed 50 characters');


export const friendRequestScheme = z
		.object({
			friendName: userScheme, 
		});

export type FriendRequest = z.infer<typeof friendRequestScheme>

export const friendAcceptDenyScheme = z
		.object({
			type: z.string().trim().regex(/^(accept|deny)$/, 'type must be either \'deny\' or \'accept\''),
			friend: userScheme,
		});

export type FriendAcceptDeny = z.infer<typeof friendAcceptDenyScheme> 

export const messagesRequestScheme = z
		.object({
			from: userScheme,
			to: userScheme,
		});

export const removeFriendScheme = z
	.object({
		friendName: userScheme,
	});

export type RemoveFriend = z.infer<typeof removeFriendScheme>


export const contentScheme = z.string()
				.regex(/^.*$/, 'message must only contains A-Z and a-z letters') // change this to more permissive
				.min(1, 'message must be at least 1 characters')
				.max(255, 'message cannot exceed 255 characters');

export const sendMessageScheme = z
	.object({
		to: userScheme,
		content: contentScheme,
	});

export type SendMessage = z.infer<typeof sendMessageScheme>
