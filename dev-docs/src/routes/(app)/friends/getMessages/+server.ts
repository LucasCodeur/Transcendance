import { messagesRequestScheme } from '#lib/schemas/friend.ts';
import { z } from 'zod';
import { getFriendConnectionStatus, getMessagesBetweenUsers, getUserFromDisplayName } from '#lib/server/db/friends.ts';
import type { ExtentdedMessage } from '#lib/types/friends.ts';

export async function POST({request, locals}) {
		console.log("locals user");
		if (!locals.user)
			return Response.json({status:403, errors:"not logged in!"});
		const form = await request.json();
		const parsed = messagesRequestScheme.safeParse(form);
		console.log("parsed success");
		if (!parsed.success)
			return Response.json({status:400, errors: z.flattenError(parsed.error).fieldErrors});
		console.log("coucou");
		if (locals.user.displayName !== parsed.data.from)
			return Response.json({status:403, errors: 'you can only ask for your messages'});
		const other = await getUserFromDisplayName(parsed.data.to);
		if (!other)
			return Response.json({status:404, errors: 'user not found'});
		const otherId = other.id;
		const friendStatus = await getFriendConnectionStatus(locals.user.id, otherId);
		if (!friendStatus || friendStatus.type !== "accepted")
			return Response.json({status:403, errors: 'can not get message with a non friend user'});

		const messages: ExtentdedMessage[] = await getMessagesBetweenUsers(locals.user.id, locals.user.displayName, other.id, other.displayName);

		messages.sort((a,b) => {
			return  new Date(a.timestamp).valueOf() - new Date(b.timestamp).valueOf();
		});

		console.log("messages :");
		console.log(messages);

		return (Response.json(messages));
	}
