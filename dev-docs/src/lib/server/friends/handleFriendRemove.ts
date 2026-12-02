import { removeFriendScheme } from "#lib/schemas/friend.ts";
import type { RemoveFriend } from "#lib/schemas/friend.ts";
import { db } from "#lib/server/db/client.ts";
import { fail } from "@sveltejs/kit";
import { z } from "zod";
import type { Socket } from "socket.io";
import type { Server } from "socket.io";
import type { LocalsUser } from "#lib/localsUser.ts";

export async function handleFriendRemove(
	data: RemoveFriend,
	client: Socket,
	io: Server,
	media: "websocket" | "form",
	authoredUser: LocalsUser) {
	const parsed = removeFriendScheme.safeParse(data);
	if (!parsed.success) {
		const errObj = { errors: z.flattenError(parsed.error).fieldErrors };
		return choseReturnMethodError(media, errObj, 400, client);
	}

	// retrieving user to remove friendship
	const userToRemove = await db.orm.public.User.where({displayName: parsed.data.friendName}).first();
	if (userToRemove === null) {
		const errObj = { errors: { friend: "user to remove not found" } };
		return choseReturnMethodError(media, errObj, 400, client);
	}

	// retreiving friendship status
	const matchingPendingRequest = await db.orm.public.Friend
					.where({friendId: authoredUser.id})
					.where({userId: userToRemove.id})
					.first();
	if (matchingPendingRequest === null) {
		const errObj = {errors: { friend: `you are not friend with ${userToRemove.displayName}`}};
		return choseReturnMethodError(media, errObj, 400, client);
	}
	if (matchingPendingRequest.type !== "accepted") {
		const errObj = {errors: { friend: `you can only remove people you are friend with`}};
		return choseReturnMethodError(media, errObj, 400, client);
	}
	
	await db.orm.public.Friend
		.where({userId: userToRemove.id})
		.where({friendId: authoredUser.id})
		.delete();
	await db.orm.public.Friend
		.where({friendId: userToRemove.id})
		.where({userId: authoredUser.id})
		.delete();
		
	if (media === 'websocket') {
		client.emit("friend_remove_success", {
			friendName: userToRemove.displayName,
		});

		for (let [id, socket] of io.of("/").sockets) {
			if (socket.user.displayName === userToRemove.displayName) {
				socket.emit("friend_remove_success", {
					friendName: authoredUser.displayName,
				})
			}
		}
		return ;
	}
}

//"friend_remove"


function choseReturnMethodError(media, errObj, errCode, client) {
	if (media === "websocket") {
		console.log("will send an 'friend_request_error' event back to client");
		client.emit("friend_remove_error", errObj.errors);
		return ;
	}
	else {
		console.log("will return fail here ");
		return fail(errCode, errObj);
	}
}
