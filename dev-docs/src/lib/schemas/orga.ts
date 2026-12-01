import { z } from 'zod';
import { userScheme } from './friend.ts';

const organame = z
	.string()
	.regex(/^[a-zA-Z]+$/, 'organization name can only can contain only letter from a-z and A-Z')
	.min(3, 'Organization name must be at least 3 character')
	.max(128, 'Organization name must be at most 128 character')
;

export const orgaCreationSchema = z
	.object({
		orga_name: organame
	});

export const memberInviteScheme = z
		.object({
			newMemberName: userScheme, 
		});

export const orgaAcceptDenyScheme = z
		.object({
			type: z.string().trim().regex(/^(accept|deny)$/, 'type must be either \'deny\' or \'accept\''),
			organizationName: userScheme,
		});

export const changeRoleScheme = z
		.object({
			memberName: userScheme,
			role: z.string().trim().regex(/^(owner|editor|contributor|viewer)$/, 
					'type must be either \'owner\', \'editor\', \'contributor\' or \'viewer\''),
		});

export const removeMemberScheme = z
		.object({
			memberName: userScheme,
		});
