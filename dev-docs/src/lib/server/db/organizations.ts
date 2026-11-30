import { db } from "#lib/server/db/client.ts"

interface ResponseInvite {
	status: boolean,
	message: string | undefined,
}

export async function tryInviteMember(userId:string, orgaName:string, memberToAddId:string): Promise<ResponseInvite> {
	const resp: ResponseInvite = {
		status: false,
		message: undefined,
	};
	const orga = await db.orm.public.Organization.where({name: orgaName}).first();
	if (orga === null) {
		return resp;
	}
	const orgaId = orga.id;
	let res ;
	res = await userCanInviteInOrga(userId, orgaId);
	if (res === false) {
		resp.message = "you do not have permission to invite members";
		return (resp);
	}
	res = await getUserStatusInOrga(memberToAddId, orgaId)
	if (res !== null) {
		resp.message = "user is already in the organization";
		return (resp);
	}
	await inviteMember(memberToAddId, orgaId);
	resp.status = true;
	return (resp); // should return an error message ?
}

export async function userCanInviteInOrga(userId:string, orgaId:string): Promise<boolean> {
	const userInOrga = await getUserStatusInOrga(userId, orgaId);
	if (userInOrga?.role === "owner" || userInOrga?.role === "editor")
		return true;
	else
		return (false);
}

export async function getOrgaIdFrom(orgaName: string) {
	const orga = await db.orm.public.Organization.where({name: orgaName}).first();
	if (orga)
		return (orga.id);
	else
		return (null);
}

export async function getUserStatusInOrga(userId:string, orgaId:string) {
	const usersInOrga = await db.orm.public.UserOrganizations
		.where({userId:userId})
		.where({organizationId:orgaId})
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
