import { fail } from "@sveltejs/kit";
import { friendAcceptDenyScheme } from "#lib/schemas/friend.ts";
import type {  FriendAcceptDeny } from "#lib/schemas/friend.ts";
import { z } from "zod";
import type { Socket } from "socket.io";
import type { Server } from "socket.io";
import type { LocalsUser } from "#lib/localsUser.ts";
import { acceptFriendRequestDb, checkUserSentFriendRequest, denyFriendRequestDb, getUserFromDisplayName } from "#lib/server/db/friends.ts";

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
		const userToAccept = await getUserFromDisplayName(parsed.data.friend);
		if (userToAccept === null) {
			const errObj: ErrObj = { errors: { friend: "user to accept not found" } };
			return choseReturnMethodError(media, errObj, 400, client);
		}

		if (await checkUserSentFriendRequest(authoredUser.id, userToAccept.id) === false) {
			const errObj: ErrObj = {errors: { friend: `${userToAccept.displayName} did not sent a request`}};
			return choseReturnMethodError(media, errObj, 400, client);
		}

		if (parsed.data.type === 'accept') {
			// WARN: wrap in try catch block
			await acceptFriendRequestDb(authoredUser.id, userToAccept.id);

			// emitting event in case of websocket to say they added each other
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
		}

		if (parsed.data.type === 'deny') {
			// WARN: wrap in a try catch
			denyFriendRequestDb(authoredUser.id, userToAccept.id);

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
