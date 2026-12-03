import { friendRequestScheme } from "#lib/schemas/friend.ts";
import type { FriendRequest } from "#lib/schemas/friend.ts";
import { db } from "#lib/server/db/client.ts";
import { fail } from "@sveltejs/kit";
import { z } from "zod";
import type { Socket } from "socket.io";
import type { Server } from "socket.io";
import type { LocalsUser } from "#lib/localsUser.ts";


type ErrObj = {
	errors: {
		friendName?: string[] | string | undefined,
	};
}

// media is used to know if the function is called
// from the backend handling POST through a form, or
// using websockets 
export async function handleFriendRequest(
	data: FriendRequest,
	client: Socket | null,
	io: Server | null,
	media: "websocket" | "form",
	authoredUser: LocalsUser) {
		const parsed = friendRequestScheme.safeParse(data);
		if (!parsed.success) {
			const errObj: ErrObj = {errors:z.flattenError(parsed.error).fieldErrors};
			return choseReturnMethodError(media, errObj, 400, client);
		}

		//now check if request user does exits in the db
		try {

			const users = await db.orm.public.User.where({displayName: parsed.data.friendName}).all();
			if (users.length === 0) {
				const errObj = {errors:
						{friendName: `user ${parsed.data.friendName} does not exists!`}
				};
				return choseReturnMethodError(media, errObj, 400, client);
			}
			else if (users.length > 1) {
				const errObj = {errors: 
					{friendName: 'more than one user matches, it means all is fucked up gg!'}
				};
				return choseReturnMethodError(media, errObj, 400, client);
			}

			const sent = await db.orm.public.Friend.where({userId: authoredUser.id}).where({friendId: users[0].id}).all();
			if (sent.length > 0) {
				const errObj = {errors: 
					{friendName: 'friend request already sent!'}
				};
				return choseReturnMethodError(media, errObj, 400, client);
			}
			if (authoredUser.id === users[0].id) {
				const errObj = {errors: 
					{friendName: 'You can not add yourself as a friend'}
				};
				return choseReturnMethodError(media, errObj, 400, client);
			}

			// create a pending request from locals.user.id to users[0].id
			await db.orm.public.User.where({id: authoredUser.id}).update({
				friends: (u) => u.connect([{id: users[0].id}])
			});

			const oppositeDirection = await db.orm.public.Friend
					.where({friendId: authoredUser.id})
					.where({userId: users[0].id})
					.first();

			// if a connection already exists in the other direction
			// make both user friend directly !
			if (oppositeDirection !== null) {
				await db.orm.public.Friend
					.where({friendId: authoredUser.id})
					.where({userId: users[0].id})
					.update({type: "accepted"});
				await db.orm.public.Friend
					.where({userId: authoredUser.id})
					.where({friendId: users[0].id})
					.update({type: "accepted"});

				if (media === "websocket" && client && io) {
					// tell calling end that request have beend sent successfully
					client.emit("friend_accept_deny_success", {
						type: "accept",
						friendName: users[0].displayName,
					});

					// tell other end a new friend request have arrived
					for (let [id, socket] of io.of("/").sockets) {
						if (socket.user.displayName === users[0].displayName) {
							socket.emit("friend_accept_deny_success", {
								type: "accept",
								friendName: authoredUser.displayName,
							})
						}
					}
				}
			}
			else {
				const successObj = { 
					friendName: "friend request sent !",
					newFriend: users[0].displayName,
				};
				if (media === "websocket" && client && io) {
					client.emit("friend_request_success", successObj);

					for (let [id, socket] of io.of("/").sockets) {
						if (socket.user.displayName === users[0].displayName) {
							socket.emit("pending_friend_request_success", {
								newFriend: authoredUser.displayName,
							})
						}
					}
					return ;
				}
				else {
					return {success:successObj};
				}
			}
		} catch (e) {
			const errObj: ErrObj = {errors: {friendName: "server error, could not process request, try again later"}};
			return choseReturnMethodError(media, errObj, 500, client);
		}
}

function choseReturnMethodError(media:"websocket" | "form", errObj: ErrObj, errCode: number, client: Socket | null) {
	if (media === "websocket" && client) {
		client.emit("friend_request_error", errObj.errors);
		return ;
	}
	else {
		return fail(errCode, errObj);
	}
}
