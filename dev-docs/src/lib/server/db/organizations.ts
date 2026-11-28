import { db } from "#lib/server/db/client.ts"

export async function tryInviteMember(userId:string, orgaName:string, memberToAddId:string): boolean {
	const orga = await db.orm.public.Organization.where({name: orgaName}).first();
	if (orga === null) {
		return false;
	}
	const orgaId = orga.id;
	let res ;
	res = await userCanInviteInOrga(userId, orgaId);
	if (res === false) {
		return (false);
	}
	res = await getUserStatusInOrga(memberToAddId, orgaId)
	if (res !== null) {
		console.log("seems like user is already in the organization");
		return (false);
	}
	await inviteMember(memberToAddId, orgaId);
	return (true); // should return an error message ?
}

export async function userCanInviteInOrga(userId:string, orgaId:string): boolean {
	const userInOrga = await getUserStatusInOrga(userId, orgaId);
	if (userInOrga?.role === "owner" || userInOrga?.role === "editor")
		return true;
	else
		return (false);
}

export async function getUserStatusInOrga(userId:string, orgaId:string) {
	const user = await db.orm.public.User.where({id:userId}).first();
	const username = user.displayName;
	const usersInOrga = await db.orm.public.UserOrganizations
		.where({userId:userId})
		.include("user").all();
	if (usersInOrga.length === 1) {
		return (usersInOrga[0]);
	}
	return (null);
}

export async function inviteMember(userId: string, orgaId: string) {
	await db.orm.public.Organization.where({id: orgaId}).update({
		users: (u) => u.connect([{id: userId}]),
	});
}
