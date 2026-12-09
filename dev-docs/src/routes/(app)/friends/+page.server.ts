import { fail } from "@sveltejs/kit";
import { handleFriendRequest } from "#lib/server/friends/handleFriendRequest.ts";
import { type FriendData } from "./types";
import type { FriendDetails } from "#lib/types/friends.ts";
import { getFriendsDetails } from "#lib/server/db/friends.ts";
import { handleFriendAcceptDeny } from "#lib/server/friends/handleFriendAcceptDeny.ts";
import { handleFriendRemove } from "#lib/server/friends/handleFriendRemove.ts";

export async function load({url, locals}) {
	let data: FriendData = {
		me: undefined,
		pending: [],
		friends: [],
		sent: [],
		url: url.href,
	}

	if (!locals.user)
		return data;
	data.me = locals.user.displayName;

	const friendsDetailed: FriendDetails = await getFriendsDetails(locals.user.id);
	data.friends = friendsDetailed.friends;
	data.pending = friendsDetailed.pending;
	data.sent = friendsDetailed.sent;

	return (data);
}

export const actions = {
	create: async ({request, locals}) => {
		if (!locals.user)
			return fail(400, {errors:"not logged in!"});
		const form: any = Object.fromEntries(await request.formData());
		return handleFriendRequest(form, null, null, "form", locals.user);
	},

	accept_deny: async({request, locals}) => {
		if (!locals.user)
			return fail(400, {errors:"not logged in!"});

		const form: any = Object.fromEntries(await request.formData());
		return handleFriendAcceptDeny(form, null, null, "form", locals.user);
	},

	removeFriend: async({request, locals}) => {
		if (!locals.user)
			return fail(400, {errors:"not logged in!"});

		const form: any = Object.fromEntries(await request.formData());
		// WARN: check that is works
		return handleFriendRemove(form, null, null, "form", locals.user);
	},
}
