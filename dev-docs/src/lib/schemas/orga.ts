import { z } from 'zod';
import { userScheme } from './friend.ts';

const allowedRoles = ["owner", "editor", "contributor", "viewer", "invited"] as const;
const roleScheme = z.enum(allowedRoles);
//export type Role = "owner" | "editor" | "contributor" | "viewer" | undefined;
export type Role = z.infer<typeof roleScheme>;

export const orgaNameScheme = z
	.string()
	.regex(/^[a-zA-Z]+$/, 'organization name can only can contain only letter from a-z and A-Z')
	.min(3, 'Organization name must be at least 3 character')
	.max(128, 'Organization name must be at most 128 character')
;

export const orgaCreationSchema = z
	.object({
		orga_name: orgaNameScheme
	});

export const memberInviteScheme = z
		.object({
			newMemberName: userScheme, 
		});

export const orgaAcceptDenyScheme = z
		.object({
			type: z.string().trim().regex(/^(accept|deny)$/, 'type must be either \'deny\' or \'accept\''),
			organizationName: orgaNameScheme,
		});

export const changeRoleScheme = z
		.object({
			memberName: userScheme,
			role: roleScheme,
		});

export const removeMemberScheme = z
		.object({
			memberName: userScheme,
		});
