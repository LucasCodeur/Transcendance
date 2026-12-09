import { db, type Tx } from "#prisma/db"
import type { Contract } from "#prisma/contract.d.ts"
import type { PostgresClient } from "@prisma/orm-postgres/runtime";
import type { ExtentdedMessage } from "#lib/types/friends.ts";
import type { FriendDetails } from "../../../routes/(app)/friends/types";

export async function makeUsersFriends(tx: PostgresClient<Contract> | Tx | null, userId_1: string, userId_2: string) {
	if (tx === null) {
		await db.transaction(async(local_tx) => {
			await local_tx.orm.public.Friend
				.where({userId: userId_1})
				.where({friendId: userId_2})
				.update({type:"accepted"});
			await local_tx.orm.public.Friend
				.where({friendId: userId_1})
				.where({userId: userId_2})
				.update({type:"accepted"});
		});
	}
	else {
		await tx.orm.public.Friend
			.where({userId: userId_1})
			.where({friendId: userId_2})
			.update({type:"accepted"});
		await tx.orm.public.Friend
			.where({friendId: userId_1})
			.where({userId: userId_2})
			.update({type:"accepted"});
	}
}

export async function getUserIdFrom(tx: PostgresClient<Contract> | Tx | null, displayName: string) {
	if (tx === null)
		tx = db;
	const users = await tx.orm.public.User.where({displayName: displayName}).all();
	if (users.length !== 1)
		return (null);
	else
		return (users[0].id);
}

export async function acceptFriendRequestDb( authoredUserId: string, 
											 userToAcceptId: string) {
	// add a connection in the other side !
	// change status of both connection from 
	// "pending" to "accpeted"
	await db.transaction(async(tx) => {
		await tx.orm.public.User.where({id: authoredUserId}).update({
			friends: (f) => f.connect({id: userToAcceptId})
		});
		await makeUsersFriends(tx, userToAcceptId, authoredUserId);
	});
}

export async function denyFriendRequestDb( authoredUserId: string, 
										   userToAcceptId: string) {
	await db.orm.public.Friend
				.where({friendId: authoredUserId})
				.where({userId: userToAcceptId})
				.delete();
}

export async function checkUserSentFriendRequest(authoredUserId:string, userToAcceptId: string) {
	const matchingPendingRequest = await db.orm.public.Friend
					.where({friendId: authoredUserId})
					.where({userId: userToAcceptId})
					.all();
	if (matchingPendingRequest.length === 1)
		return true;
	else
		return false;
}

export async function getUserFromDisplayName(displayName: string) {
	const users = await db.orm.public.User.where({displayName: displayName}).all();
	if (users.length !== 1)
		return (null);
	else
		return (users[0]);
}

export async function removeFriendshipDb(userId_1: string, userId_2: string) {
	await db.transaction(async(tx) => {
		await tx.orm.public.Friend
			.where({userId: userId_1})
			.where({friendId: userId_2})
			.delete();
		await tx.orm.public.Friend
			.where({friendId: userId_1})
			.where({userId: userId_2})
			.delete();
	});
}

export async function areUsersFriend(userId_1: string, userId_2: string) {
		const friendStatus = await db.orm.public.Friend
			.where({friendId: userId_1})
			.where({userId: userId_2})
			.first();
		if (friendStatus && friendStatus.type === "accepted")
			return (true);
		else
			return (false);
}

export async function friendConnectionExists(senderId: string, receiverId: string) {
	const status = await db.orm.public.Friend.where({userId: senderId}).where({friendId: receiverId}).first();
	if (status === null)
		return (false);
	else
		return (true);
}

export async function getFriendConnectionStatus(senderId: string, receiverId: string) {
	return await db.orm.public.Friend.where({userId: senderId}).where({friendId: receiverId}).first();
}

export async function sendFriendRequest(senderId: string, receiverId: string) {
	await db.orm.public.User.where({id: senderId}).update({
		friends: (u) => u.connect([{id: receiverId}])
	});
}

export async function getMessagesBetweenUsers(userId_1: string, username_1: string,userId_2: string, username_2: string) {

	const messages1: ExtentdedMessage[] = await db.orm.public.Message.where({
			senderId: userId_1,
			receiverId: userId_2,
		}).select("timestamp", "content").all();
	for (const message of messages1) {
		message.sender = username_1;
		message.receiver = username_2;
	}

	const messages2: ExtentdedMessage[] = await db.orm.public.Message.where({
			senderId: userId_2,
			receiverId: userId_1,
		}).select("timestamp", "content").all();
	for (const message of messages2) {
		message.sender = username_2;
		message.receiver = username_1;
	}

	return [...messages1, ...messages2];
}

export async function getFriendsDetails(userId: string) {
	let friendsDetailed: FriendDetails = {
		pending: [],
		friends: [],
		sent: [],
	}

	const all_friends = await db.orm.public.Friend.where({userId: userId});

	const sent_requests = await all_friends.where({type: "pending"}).all();
	for (const sent_request of sent_requests) {
		const u: {displayName: string} | null = await db.orm.public.User.select("displayName").where({id: sent_request.friendId}).first();
		if (u !== null)
			friendsDetailed.sent.push(u.displayName);
	}

	const accepted_friends = await all_friends.where({type: "accepted"}).all();
	for (const accepted_friend of accepted_friends) {
		const u: {displayName: string} | null = await db.orm.public.User.select("displayName").where({id: accepted_friend.friendId}).first();
		if (u !== null)
			friendsDetailed.friends.push(u.displayName);
	}

	const incoming_friends = await db.orm.public.Friend.where({friendId: userId}).where({type: "pending"}).all();
	for (const incoming_friend of incoming_friends) {
		const u: {displayName: string} | null = await db.orm.public.User.select("displayName").where({id: incoming_friend.userId}).first();
		if (u !== null)
			friendsDetailed.pending.push(u.displayName);
	}
	return (friendsDetailed);
}
