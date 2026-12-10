import { Server } from "socket.io";
import { db } from "#lib/server/db/client.ts";
import { z } from "zod";
import { websocketServerAuth } from './websocketServerAuth.ts';
import { handleFriendRequest } from '#lib/server/friends/handleFriendRequest.ts';
import { handleFriendAcceptDeny } from '#lib/server/friends/handleFriendAcceptDeny.ts';
import { handleFriendRemove } from '#lib/server/friends/handleFriendRemove.ts';
import { sendMessageScheme, type SendMessage } from "#lib/schemas/friend.ts";
import type { Socket } from "socket.io";
import type { LocalsUser } from "#lib/localsUser.ts";

// Extend the interface
declare module 'socket.io' {
    interface Socket {
        user: LocalsUser;
    }
}

export const websocketServer = {
        name: "ahah",
        configureServer: (serv: any) => {
			const io = new Server(serv.httpServer);

			io.use(websocketServerAuth);

			io.on('connection', (client: Socket) => {

				displayConnectedClients(io);

				client.on("send_message", async (data) => {
					handleIncomingMessage(data, client, io);
				});

				client.on("friend_request", async (data) => {
					handleFriendRequest(data, client, io, "websocket", client.user);
				});

				client.on("friend_accept_deny", async (data) => {
					console.log("received event that a user want to deny/accept an incoming friend requests");
					handleFriendAcceptDeny(data, client, io, "websocket", client.user);
				});

				client.on("friend_remove", async (data) => {
					console.log("received event 'friend_remove'");
					handleFriendRemove(data, client, io, "websocket", client.user);
				});
			});
		},
};


function displayConnectedClients(io: Server) {
	console.log("~~~~~~~~~~~~~~~~~~~~~~");
	for (let [id, socket] of io.of("/").sockets) {
		console.log(`socket.user.displayName: ${socket.user.displayName}`);
	}
	console.log("~~~~~~~~~~~~~~~~~~~~~~");
}

async function handleIncomingMessage(data: SendMessage, client: Socket, io: Server) {
	console.log("in handleIncomingMessage");

	const parsed = sendMessageScheme.safeParse(data);
	if (!parsed.success) {
		// TODO: should send back an error here !
		// and tell to the client if ok or if it failed
		const errObj = { errors: z.flattenError(parsed.error).fieldErrors };
		client.emit("new_message_error", errObj.errors);
		return;
	}

	// check users as permissions to add the user !
	const userToSendMessage = await db.orm.public.User.select("id", "displayName").where({displayName: data.to}).first();
	if (userToSendMessage === null)
		return;
	const friendship = await db.orm.public.Friend.where({userId: client.user.id}).where({friendId: userToSendMessage.id}).first();
	if (friendship === null || friendship.type !== "accepted")
		return;

	// add the message to the db
	let timeAsDate: Date = new Date();
	let time: string = timeAsDate.toISOString();
	await db.orm.public.User.where({id: client.user.id}).update({
		messages: (m) => m.create({
				receiverId: userToSendMessage.id,
				content: data.content,
				timestamp: time,	 
			}),
	});

	// send message to both ends !
	// send message back to client
	client.emit("new_message_success", {
		timestamp: time,
		receiver: userToSendMessage.displayName, 
		sender: client.user.displayName, 
		content: data.content
	});
	// send message to corresponding friend !
	for (let [id, socket] of io.of("/").sockets) {
		if (socket.user.id === userToSendMessage.id) {
			socket.emit("new_message_success", {
				timestamp: time,
				reciever: socket.user.displayName, 
				sender: client.user.displayName, 
				content: data.content
			});
		}
	}
}
