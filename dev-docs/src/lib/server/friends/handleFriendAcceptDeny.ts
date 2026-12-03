import { fail } from "@sveltejs/kit";
import { db } from "#lib/server/db/client.ts";
import { friendAcceptDenyScheme } from "#lib/schemas/friend.ts";
import type {  FriendAcceptDeny } from "#lib/schemas/friend.ts";
import { z } from "zod";
import type { Socket } from "socket.io";
import type { Server } from "socket.io";
import type { LocalsUser } from "#lib/localsUser.ts";

type ErrObj = {
	errors: {
		type?: string[] | string | undefined,
		friend?: string[] | string | undefined,
	};
}

export async function handleFriendAcceptDeny(
	data: FriendAcceptDeny,
	client: Socket | null, 
	io: Server | null, 
	media: "websocket" | "form", 
	authoredUser:LocalsUser) {
		console.log("in handleFriendAcceptDeny");
		const parsed = friendAcceptDenyScheme.safeParse(data);
		if (!parsed.success) {
			const errObj: ErrObj = { errors: z.flattenError(parsed.error).fieldErrors };
			return choseReturnMethodError(media, errObj, 400, client);
		}

		// TODO / WARN WRAP IN A TRY CACTH !!
		// retrieving user 
		const userToAccept = await db.orm.public.User.where({displayName: parsed.data.friend}).first();
		if (userToAccept === null) {
			const errObj: ErrObj = { errors: { friend: "user to accept not found" } };
			return choseReturnMethodError(media, errObj, 400, client);
		}

		// must check if user is currently asking for a friend request !
		const matchingPendingRequest = await db.orm.public.Friend
						.where({friendId: authoredUser.id})
						.where({userId: userToAccept.id})
						.first();
		if (matchingPendingRequest === null) {
			const errObj: ErrObj = {errors: { friend: `${userToAccept.displayName} did not sent a request`}};
			return choseReturnMethodError(media, errObj, 400, client);
		}

		console.log("ok we will accept or deny !");

		if (parsed.data.type === 'accept') {
			// add a connection in the other side !
			await db.orm.public.User.where({displayName: authoredUser.displayName}).update({
				friends: (f) => f.connect({id: userToAccept.id})
			});
			// change status of both connection from 
			// "pending" to "accpeted"
			await db.orm.public.Friend
				.where({userId: userToAccept.id})
				.where({friendId: authoredUser.id})
				.update({type:"accepted"});
			await db.orm.public.Friend
				.where({friendId: userToAccept.id})
				.where({userId: authoredUser.id})
				.update({type:"accepted"});

			if ( media === "websocket" && client && io) {

				client.emit("friend_accept_deny_success", {
					type: 'accept',
					friendName: userToAccept.displayName,
				});

				for (let [id, socket] of io.of("/").sockets) {
					if (socket.user.displayName === userToAccept.displayName) {
						socket.emit("friend_accept_deny_success", {
							type: 'accept',
							friendName: authoredUser.displayName,
						})
					}
				}
			}
			// here should emit two event to update staus of friend request
		}

		if (parsed.data.type === 'deny') {
			await db.orm.public.Friend
						.where({friendId: authoredUser.id})
						.where({userId: userToAccept.id})
						.delete();

			if (media === "websocket" && client && io) {
				client.emit("friend_accept_deny_success", {
					type: 'deny',
					friendName: userToAccept.displayName,
				});

				for (let [id, socket] of io.of("/").sockets) {
					if (socket.user.displayName === userToAccept.displayName) {
						socket.emit("friend_accept_deny_success", {
							type: 'deny',
							friendName: authoredUser.displayName,
						})
					}
				}
			}
		}
}


function choseReturnMethodError(media:"websocket" | "form", errObj: ErrObj, errCode: number, client: Socket | null) {
	if (media === "websocket" && client) {
		console.log("will send an 'friend_accept_deny_error' event back to client");
		client.emit("friend_accept_deny_error", errObj.errors);
		return ;
	}
	else {
		console.log("will return fail here ");
		console.log(errCode);
		console.log(errObj);
		return fail(errCode, errObj);
	}
}
