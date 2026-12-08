import { friendRequestScheme, friendAcceptDenyScheme, removeFriendScheme, type FriendRequest } from "#lib/schemas/friend.ts";
import { fail } from "@sveltejs/kit";
import { z } from 'zod';
import { handleFriendRequest } from "#lib/server/friends/handleFriendRequest.ts";
import { type FriendData, type FriendDetails } from "./types";
import { getFriendsDetails, getUserFromDisplayName } from "#lib/server/db/friends.ts";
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
		// warn, check that is works !!
		return handleFriendAcceptDeny(form, null, null, "form", locals.user);
		/*
		const parsed = friendAcceptDenyScheme.safeParse(form);
		if (!parsed.success)
			return fail(400, { errors: z.flattenError(parsed.error).fieldErrors });

		// retrieving user 
		const userToAccept = await getUserFromDisplayName(parsed.data.friend);
		if (userToAccept === null)
			return fail(400, { errors: { friend: "user to accept not found" } });

		// must check if user is currently asking for a friend request !
		const matchingPendingRequest = await db.orm.public.Friend
						.where({friendId: locals.user.id})
						.where({userId: userToAccept.id})
						.first();
		if (matchingPendingRequest === null)
			return fail(400, {errors: { friend: `${userToAccept.displayName} did not sent a request`}});


		if (parsed.data.type === 'accept') {
			// add a connection in the other side !
			await db.orm.public.User.where({displayName: locals.user.displayName}).update({
				friends: (f) => f.connect({id: userToAccept.id})
			});
			// change status of both connection from 
			// "pending" to "accpeted"
			await db.orm.public.Friend
				.where({userId: userToAccept.id})
				.where({friendId: locals.user.id})
				.update({type:"accepted"});
			await db.orm.public.Friend
				.where({friendId: userToAccept.id})
				.where({userId: locals.user.id})
				.update({type:"accepted"});
		}

		if (parsed.data.type === 'deny') {
			await db.orm.public.Friend
						.where({friendId: locals.user.id})
						.where({userId: userToAccept.id})
						.delete();
		}
		*/
	},

	removeFriend: async({request, locals}) => {
		if (!locals.user)
			return fail(400, {errors:"not logged in!"});

		const form: any = Object.fromEntries(await request.formData());
		// WARN: check that is works
		return handleFriendRemove(form, null, null, "form", locals.user);
		/*
		const parsed = removeFriendScheme.safeParse(form);
		if (!parsed.success)
			return fail(400, { errors: z.flattenError(parsed.error).fieldErrors });

		// retrieving user to remove friendship
		const userToRemove = await db.orm.public.User.where({displayName: parsed.data.friendName}).first();
		if (userToRemove === null)
			return fail(400, { errors: { friend: "user to remove not found" } });

		// retreiving friendship status
		const matchingPendingRequest = await db.orm.public.Friend
						.where({friendId: locals.user.id})
						.where({userId: userToRemove.id})
						.first();
		if (matchingPendingRequest === null)
			return fail(400, {errors: { friend: `you are not friend with ${userToRemove.displayName}`}});
		if (matchingPendingRequest.type !== "accepted")
			return fail(400, {errors: { friend: `you can only remove people you are friend with`}});
		
		await db.orm.public.Friend
			.where({userId: userToRemove.id})
			.where({friendId: locals.user.id})
			.delete();
		await db.orm.public.Friend
			.where({friendId: userToRemove.id})
			.where({userId: locals.user.id})
			.delete();
	},
	*/
}
