import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { loginSchema } from '#lib/schemas/auth.js'; // WARNING: reason for auth.js and not auth.ts knowing that there is no auth.js but only auth.ts
import { setSessionCookie } from '#lib/server/auth/cookie.js'; // WARNING: same thing here 
import { clearFailures, recordFailure, tooManyAttempts } from '#lib/server/auth/rate-limit.js';
import { safeRedirect } from '#lib/server/auth/redirect.js'; // WARNING: same here
import { loginUser } from '#lib/server/auth/service.js';
import type { Actions, PageServerLoad } from './$types';

const OAUTH_ERRORS: Record<string, string> = {
	oauth_invalid: 'The login attempt expired or was invalid. Please try again.',
	oauth_cancelled: 'Login cancelled',
	oauth_failed: 'The provider could not be reached. Please try again.',
	email_missing: 'Your provider account has no verified email address.',
	email_taken: 'An account already uses this email. Log in with your password, then link this provider from your account page.',
	name_unavailable: 'Too many users already have the name of your provider account. Register with another name, then link this provider from your account page.'
}

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.user) redirect(303, '/account');
	const error = url.searchParams.get('error')

	return { oauthError: error ? (OAUTH_ERRORS[error] ?? null) : null };
};

export const actions: Actions = {
	default: async ({ request, cookies, getClientAddress, url }) => {
		const form = Object.fromEntries(await request.formData());

		const email = String(form.email ?? '');

		const parsed = loginSchema.safeParse(form);
		if (!parsed.success)
			return fail(400, { email, errors: z.flattenError(parsed.error).fieldErrors });

		const ipKey = `ip:${getClientAddress()}`;
		const emailKey = `email:${parsed.data.email}`;

		if (tooManyAttempts(ipKey, 20) || tooManyAttempts(emailKey, 5))
			return fail(429, { email, error: 'Too many attempts. Try again in a few minutes.' });

		const result = await loginUser(parsed.data);

		if (!result.ok) {
			recordFailure(ipKey);
			recordFailure(emailKey);
			return fail (400, { email, error: 'Incorrect email or password.' });
		}

		clearFailures(ipKey);
		clearFailures(emailKey);

		setSessionCookie(cookies, result.token, result.expiresAt);

		const redirectTo = url.searchParams.get('redirectTo');
		if (result.totpRequired) {
			redirect(303, `/login/2fa?redirectTo=${encodeURIComponent(redirectTo ?? '')}`);
		}
		redirect(303, safeRedirect(url.searchParams.get('redirectTo')));
	}
};
