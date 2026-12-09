import { db, type Tx } from "#prisma/db"
import type { Role } from "#lib/schemas/orga.ts";
import type { Contract, Models } from '#prisma/contract.d.ts';
import type { PostgresClient } from "@prisma/orm-postgres/runtime";

// status at false -> failure
// status at true -> success
// message: often used only to expain error, but can be used to send back success message
interface CustomResponse {
	status: boolean,
	message: string | undefined,
}

export async function tryInviteMember(tx: Tx | PostgresClient<Contract> | null, userId:string, orgaName:string, memberToAddId:string): Promise<CustomResponse> {
	if (tx === null)
		tx = db;
	const resp: CustomResponse = {
		status: false,
		message: undefined,
	};
	const orga = await tx.orm.public.Organization.where({name: orgaName}).first();
	if (orga === null) {
		return resp;
	}
	const orgaId = orga.id;
	let res ;
	res = await userCanInviteInOrga(tx, userId, orgaId);
	if (res === false) {
		resp.message = "you do not have permission to invite members";
		return (resp);
	}
	res = await getUserStatusInOrga(tx, memberToAddId, orgaId)
	if (res !== null) {
		resp.message = "user is already in the organization";
		return (resp);
	}
	await inviteMember(tx, memberToAddId, orgaId);
	resp.status = true;
	return (resp); // should return an error message ?
}

export async function userCanInviteInOrga(tx: PostgresClient<Contract> | Tx | null, userId:string, orgaId:string): Promise<boolean> {
	if (tx === null)
		tx = db;
	const userInOrga = await getUserStatusInOrga(tx, userId, orgaId);
	if (userInOrga?.role === "owner" || userInOrga?.role === "editor")
		return true;
	else
		return (false);
}

export async function getUserIdFrom(tx: PostgresClient<Contract> | Tx | null, username: string) {
	if (tx === null)
		tx = db;
	const user = await tx.orm.public.User.where({displayName: username}).all();
	if (!user || user.length > 1)
		return (null);
	else
		return (user[0].id);
}


export async function getOrgaIdFrom(tx: PostgresClient<Contract> | Tx | null, orgaName: string) {
	if (tx === null)
		tx = db;
	const orga = await tx.orm.public.Organization.where({name: orgaName}).first();
	if (orga)
		return (orga.id);
	else
		return (null);
}

export async function getOrgasDataFromUserId(tx: PostgresClient<Contract> | Tx | null, userId: string) {
	if (tx === null)
		tx = db;
	const orgas = await tx.orm.public.UserOrganizations.where(
			{userId: userId}
	).include("organization").all();
	let resp = [];
	for (const orga of orgas) {
		resp.push({
			orgaName: orga.organization.name,
			orgaId: orga.organizationId,
			role: orga.role,
		});
	}
	return (resp);
}

export async function getUserStatusInOrga(tx: PostgresClient<Contract> | Tx | null, userId:string, orgaId:string) {
	if (tx === null)
		tx = db;
	const usersInOrga = await tx.orm.public.UserOrganizations
		.where({userId:userId})
		.where({organizationId:orgaId})
		.include("user").all();
	if (usersInOrga.length === 1) {
		return (usersInOrga[0]);
	}
	return (null);
}

export async function inviteMember(tx: PostgresClient<Contract> | Tx | null, userId: string, orgaId: string) {
	if (tx === null)
		tx = db;
	await tx.orm.public.Organization.where({id: orgaId}).update({
		users: (u) => u.connect([{id: userId}]),
	});
}

export async function tryChangeRole(tx: PostgresClient<Contract> | Tx | null, callerId: string, orgaId: string, memberId: string, newRole: Role) {
	const resp: CustomResponse = {
		status: false,
		message: undefined,
	};

	if (tx === null)
		tx = db;
	// check caller is allowed to make this change
	const callerStatus = await getUserStatusInOrga(tx, callerId, orgaId);
	if (!callerStatus || callerStatus.role !== "owner") {
		resp.message = "Not allowed to change a user role";
		return (resp);
	}

	// check the user is in the organization (accepted invitation)
	const memberStatus = await getUserStatusInOrga(tx, memberId, orgaId);
	if (!memberStatus || (memberStatus.role === "invited")) {
		resp.message = "Not possible to modify this user's status";
		return (resp);
	}

	if (memberStatus.role === "owner") {
		const nb_owner = await getNbOwner(tx, orgaId);
		if (nb_owner === 1) {
			resp.message = "An organization can not have 0 zero 'owner'";
			return (resp);
		}
	}

	changeRole(tx, memberId, orgaId, newRole);
	resp.status = true;
	return (resp);
}

export async function getNbOwner(tx: PostgresClient<Contract> | Tx | null, orgaId: string) {
	if (tx === null)
		tx = db;
	const arr = await tx.orm.public.UserOrganizations.where({organizationId: orgaId, role: "owner"}).all();
	return arr.length;
}

export async function changeRole(tx: PostgresClient<Contract> | Tx | null, userId: string, orgaId: string, newRole: Role) {
	if (tx === null)
		tx = db;
	await tx.orm.public.UserOrganizations.where({userId: userId, organizationId: orgaId}).update({
		role: newRole,
	});
}

export async function tryRemoveMember(tx: PostgresClient<Contract> | Tx | null, callerId: string, orgaId: string, memberId: string){
	const resp: CustomResponse = {
		status: false,
		message: undefined,
	};

	if (tx === null)
		tx = db

	// check caller is allowed to make this change
	const callerStatus = await getUserStatusInOrga(tx, callerId, orgaId);
	if (!callerStatus || callerStatus.role !== "owner") {
		resp.message = "Not allowed to change a user role";
		return (resp);
	}

	// check the user is in the organization (accepted invitation)
	const memberStatus = await getUserStatusInOrga(tx, memberId, orgaId);
	if (!memberStatus) { // || (memberStatus.role === "invited")) {
		resp.message = "Not possible to modify this user's status";
		return (resp);
	}

	if (memberStatus.role === "owner") {
		const nb_owner = await getNbOwner(tx, orgaId);
		if (nb_owner === 1) {
			resp.message = "An organization can not have 0 zero 'owner'";
			return (resp);
		}
	}

	await deleteMember(tx, memberId, orgaId);
	resp.status = true;
	return (resp);
}

export async function deleteMember(tx: PostgresClient<Contract> | Tx | null, memberId: string, orgaId: string) {
	if (tx === null)
		tx = db;
	await tx.orm.public.UserOrganizations.where({userId: memberId, organizationId: orgaId}).delete();
}

import type { Scalars } from "@prisma/orm-postgres/components";

type Tree = Scalars<Models.genealogy_Tree>;

export async function tryCreateTree(tx: PostgresClient<Contract> | Tx | null, callerId: string, orgaName: string, newTreeName: string) {

	type CustomResponseExtended = CustomResponse & {data:Tree | undefined};

	const resp: CustomResponseExtended = {
		status: false,
		message: undefined,
		data: undefined,
	};

	if (tx === null)
		tx = db;

	const orgaId = await getOrgaIdFrom(tx, orgaName);
	if (orgaId === null) {
		resp.message = `Organization ${orgaName} does not exists`;
		return (resp);
	}

	const caller = await getUserStatusInOrga(tx, callerId, orgaId);
	if (!caller || caller.role !== "owner") {
		resp.message = `No permission to create a tree in organization ${orgaName}.`;
		return (resp);
	}

	resp.data = await tx.orm.genealogy.Tree.create({
		name: newTreeName,
		organizationId: orgaId,
	});

	resp.status = true;
	resp.message = "successfully created tree";
	return (resp);
}


export async function getTreesFromOrgaId(tx: PostgresClient<Contract> | Tx | null, orgaId: string) {

	if (tx === null)
		tx = db;

	const orgas = await tx.orm.public.Organization.where({id: orgaId}).include("trees").all();
	if (orgas.length !== 1)
		return ([]);
	return (orgas[0].trees);
}


export async function tryCreateNewOrga(tx: PostgresClient<Contract> | Tx | null, userId: string, orgaName: string) {
	let resp: CustomResponse = {
		status: false,
		message: undefined,
	};

	if (tx === null)
		tx = db;

	try {
		const orgas = await tx.orm.public.Organization.where({name: orgaName}).all();
		if (orgas.length > 0) {
			resp.message = "Organization already exists!";
			return (resp);
		}

		const orga = await tx.orm.public.Organization.create({
			name: orgaName,
			users: (u) => u.connect([{id: userId}]),
		})

		await tx.orm.public.UserOrganizations.where({
			userId: userId,
			organizationId: orga.id,
		}).update({role: "owner"});

		// // strange that the following yell in typescript
		// // it works, but not with typescript
		// await db.orm.public.UserOrganizations.create({
		// 	organization: (o) => o.create({name: orgaName}),
		// 	user: (u) => u.connect({id: userId}),
		// 	role: "owner",
		// });
	} catch (e) {
		console.log(e);
		resp.message = "Could not create Organization, try again later";
		return resp;
	}

	resp.status = true;
	resp.message = "Organization created Successfully";
	return (resp);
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
