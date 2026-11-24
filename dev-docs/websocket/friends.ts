import { friendRequestScheme } from "#lib/schemas/friend.ts";
import { db } from "#lib/server/db/client.ts";
import { fail } from "@sveltejs/kit";
import { success, z } from "zod";

// media is used to know if the function is called
// from the backend handling POST trough from no js or
// from the the websocket server
export async function handleFriendRequest(data, client, io, media, authoredUser) {
	console.log("from websocket, should handle sending a friend request");
	console.log(`media = ${media}`);
	console.log("authoredUsed:");
	console.log(authoredUser);
	const parsed = friendRequestScheme.safeParse(data);
	if (!parsed.success) {
		const errObj = {errors:z.flattenError(parsed.error).fieldErrors};
		return choseReturnMethodError(media, errObj, 400, client);
	}

	//now check if request user does exits in the db
	try {
		const users = await db.orm.public.User.where({displayName: parsed.data.friendName}).all();
		if (users.length === 0) {
			console.log("user does not exists");
			const errObj = {errors:
					{friendName: `user ${parsed.data.friendName} does not exists!`}
			};
			return choseReturnMethodError(media, errObj, 400, client);
		}
		else if (users.length > 1) {
			console.log("more than one user");
			const errObj = {errors: 
				{friendName: 'more than one user matches, it means all is fucked up gg!'}
			};
			return choseReturnMethodError(media, errObj, 400, client);
		}
		const sent = await db.orm.public.Friend.where({userId: authoredUser.id}).where({friendId: users[0].id}).all();
		if (sent.length > 0) {
			console.log("shoudl send back request already sent !");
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
		}
		console.log("from websocket, friend request should be sent now");
		const successObj = { 
			friendName: "friend request sent !",
			newFriend: users[0].displayName,
		};
		console.log("will send success back to client");
		if (media === "websocket") {
			client.emit("send_friend_request_success", successObj);

			for (let [id, socket] of io.of("/").sockets) {
				if (socket.user.displayName === users[0].displayName) {
					console.log("also send back to other end");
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
	} catch (e) {
		console.log(e.message);
		const errObj = {errors: "server error, could not process request, try again later"};
		return choseReturnMethodError(media, errObj, 500, client);
	}
}

function choseReturnMethodError(media, errObj, errCode, client) {
	if (media === "websocket") {
		console.log("will send an 'send_friend_request_error' event back to client");
		client.emit("send_friend_request_error", errObj.errors);
		return ;
	}
	else {
		console.log("will return fail here ");
		console.log(errCode);
		console.log(errObj);
		return fail(errCode, errObj);
	}
}
