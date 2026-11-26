import { z } from 'zod';
import { displayNameSchema, passwordSchema } from './auth.ts';

export const BIO_MAX_LENGTH = 500;

export const bioSchema = z
	.string({ error: 'Bio must be text' })
	.overwrite((bio) => bio.replace(/\r\n?/g, '\n'))
	.trim()
	.max(BIO_MAX_LENGTH, `Bio cannot exceed ${BIO_MAX_LENGTH} characters`)
	.transform((bio) => (bio === '' ? null : bio));

export const profileSchema = z.object({
	displayName: displayNameSchema,
	bio: bioSchema
});

export const setPasswordSchema = z
	.object({
		password: passwordSchema,
		passwordConfirm: z.string(),
	}).refine((data) => data.password === data.passwordConfirm, {
		message: 'Passwords do not match',
		path: ['passwordConfirm']
	});

export const changePasswordSchema = z
	.object({
		currentPassword: z.string().min(1, 'Current password required'),
		password: passwordSchema,
		passwordConfirm: z.string()
	}).refine((data) => data.currentPassword !== data.password, {
		message: 'The new password must be different from the current one',
		path: ['password']
	})
	.refine((data) => data.password === data.passwordConfirm, {
		message: 'Passwords do not match',
		path: ['passwordConfirm']
	});

export type ProfileInput = z.infer<typeof profileSchema>;
export type SetPasswordInput = z.infer<typeof setPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
