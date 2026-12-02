// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { LocalsUser } from "#lib/localsUser.ts";

declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			user: LocalsUser | null;
			session: { id: string; userId: string; expiresAt: Date; totpPending: boolean } | null;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
