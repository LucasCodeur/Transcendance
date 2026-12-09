import { db, type Tx } from "#prisma/db"
import type { Role } from "#lib/schemas/orga.ts";
import type { Contract } from "#prisma/contract.d.ts"
import type { PostgresClient } from "@prisma/orm-postgres/runtime";

interface CustomResponse {
	status: boolean,
	message: string | undefined,
}

export async function tryInviteMember(userId:string, orgaName:string, memberToAddId:string): Promise<CustomResponse> {
	const resp: CustomResponse = {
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

export async function getUserIdFrom(username: string) {
	const user = await db.orm.public.User.where({displayName: username}).all();
	if (!user || user.length > 1)
		return (null);
	else
		return (user[0].id);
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

export async function tryChangeRole(callerId: string, orgaId: string, memberId: string, newRole: Role) {
	const resp: CustomResponse = {
		status: false,
		message: undefined,
	};
	// check caller is allowed to make this change
	const callerStatus = await getUserStatusInOrga(callerId, orgaId);
	if (!callerStatus || callerStatus.role !== "owner") {
		resp.message = "Not allowed to change a user role";
		return (resp);
	}

	// check the user is in the organization (accepted invitation)
	const memberStatus = await getUserStatusInOrga(memberId, orgaId);
	if (!memberStatus || (memberStatus.role === "invited")) {
		resp.message = "Not possible to modify this user's status";
		return (resp);
	}

	if (memberStatus.role === "owner") {
		const nb_owner = await getNbOwner(orgaId);
		if (nb_owner === 1) {
			resp.message = "An organization can not have 0 zero 'owner'";
			return (resp);
		}
	}

	changeRole(null, memberId, orgaId, newRole);
	resp.status = true;
	return (resp);
}

export async function getNbOwner(orgaId: string) {
	const arr = await db.orm.public.UserOrganizations.where({organizationId: orgaId, role: "owner"}).all();
	return arr.length;
}

export async function changeRole(tx: PostgresClient<Contract> | Tx | null, userId: string, orgaId: string, newRole: Role) {
	if (tx === null)
		tx = db;
	await tx.orm.public.UserOrganizations.where({userId: userId, organizationId: orgaId}).update({
		role: newRole,
	});
}

export async function tryRemoveMember(callerId: string, orgaId: string, memberId: string){
	const resp: CustomResponse = {
		status: false,
		message: undefined,
	};
	// check caller is allowed to make this change
	const callerStatus = await getUserStatusInOrga(callerId, orgaId);
	if (!callerStatus || callerStatus.role !== "owner") {
		resp.message = "Not allowed to change a user role";
		return (resp);
	}

	// check the user is in the organization (accepted invitation)
	const memberStatus = await getUserStatusInOrga(memberId, orgaId);
	if (!memberStatus) { // || (memberStatus.role === "invited")) {
		resp.message = "Not possible to modify this user's status";
		return (resp);
	}

	if (memberStatus.role === "owner") {
		const nb_owner = await getNbOwner(orgaId);
		if (nb_owner === 1) {
			resp.message = "An organization can not have 0 zero 'owner'";
			return (resp);
		}
	}

	await deleteMember(memberId, orgaId);
	resp.status = true;
	return (resp);
}

export async function deleteMember(memberId: string, orgaId: string) {
	await db.orm.public.UserOrganizations.where({userId: memberId, organizationId: orgaId}).delete();
}

export async function tryCreateTree(callerId: string, orgaId: string, newTreeName: string) {
	const resp: CustomResponse = {
		status: false,
		message: undefined,
	};

	const caller = await getUserStatusInOrga(callerId, orgaId);
	if (!caller || caller.role !== "owner") {
		resp.message = "Not possible to create a tree";
		return (resp);
	}

	await db.orm.public.Organization.where({id: orgaId}).update({
		trees: (t) => t.create([{name: newTreeName}]),
	});
}

export async function getTreesFromOrgaId(orgaId: string) {
	const orgas = await db.orm.public.Organization.where({id: orgaId}).include("trees").all();
	if (orgas.length !== 1)
		return ([]);
	return (orgas[0].trees);
}

export async function getOrgasUserIsIn(userId: string) {
	return await db.orm.public.UserOrganizations.where(
			{userId: userId}
		).include("organization").all();
}

export async function getOrgaMembers(organizationId: string) {
		return await db.orm.public.UserOrganizations.
			where({organizationId:organizationId}).include("user").select("role").all();
}

export async function organizationAlreadyExists(name: string) {
	const orgas = await db.orm.public.Organization.where({name: name}).all()
	if (orgas.length > 0)
		return (true);
	else
		return (false);
}

export async function createOrganization(name: string, userId: string) {
	await db.transaction(async(tx) => {
		const newOrg = await tx.orm.public.Organization.create({name: name});
		await linkUserToOrganization(tx, userId, newOrg.id);
		await changeRole(tx, userId, newOrg.id, "owner");
	});
}

export async function linkUserToOrganization(tx: PostgresClient<Contract> | Tx | null, userId: string, organizationId: string) {
	if (tx === null)
		tx = db
	await tx.orm.public.User.where({id: userId}).update({
		organizations: (orga) => orga.connect({id: organizationId}),
	});
}
