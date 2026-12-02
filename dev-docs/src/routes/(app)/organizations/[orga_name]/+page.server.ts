import { error } from "@sveltejs/kit";
import { db } from "#lib/server/db/client.ts";
import { fail} from "@sveltejs/kit";
import { memberInviteScheme, changeRoleScheme, removeMemberScheme } from "#lib/schemas/orga.ts";
import { z } from "zod";
import { getOrgaIdFrom, getUserIdFrom, tryChangeRole, tryRemoveMember, tryInviteMember } from "#lib/server/db/organizations.ts";

interface OrgaUser {
	name: string,
	role: string,
}

interface Orga {
	me: OrgaUser | undefined,
	name: string | undefined,
	users: OrgaUser[],
}

export async function load({params, locals}) {
	const orga_data: Orga = {
		me: undefined,
		name:undefined,
		users: [],
	}

	if (!locals.user)
		return orga_data;
	console.log(params);
	
	console.log("params.orga_name:");
	console.log(params.orga_name);
	const orga_all = await db.orm.public.Organization.where({name: params.orga_name}).all();
	if (orga_all.length !== 1)
		error(404);
	const orga_id = orga_all[0].id;

	// check wether the user is in the organisation !
	const orga = await db.orm.public.UserOrganizations.
		where({userId:locals.user.id}).
		where({organizationId:orga_id}).include("user").all();
	if (orga.length !== 1 || orga[0].role === "invited")
		error(404);

	const orga_members = await db.orm.public.UserOrganizations.
		where({organizationId:orga_id}).include("user").select("role").all();


	//console.log(`orga_id = ${orga_id}`);
	// const second = await db.orm.public.Organization.where({name: "second_org"}).first();
	// await db.orm.public.User.
	// 	where({displayName: "jules"}).
	// 	update({organizations: (orga) => orga.connect([{id: second.id}])});

	// await db.orm.public.User.
	// 	where({email: "enzo@mail.com"}).
	// 	update({organizations: (orga) => orga.connect([{id: orga_id}])});

	for (const member of orga_members){
		if (member.user.displayName === locals.user.displayName) {
			const me = {
				name: member.user.displayName,
				role: member.role,
			};
			orga_data.me = me;
		}
		orga_data.users.push({
			name: member.user.displayName,
			role: member.role,
		});
	}
			

	// const orga_all = await db.orm.public.UserOrganizations.
	// 	where({userId = locals.
	/*
	const orga_all = await db.orm.public.Organization.
		where({name: params.orga_name}).
		include("users").all();
	if (orga_all.length !== 1)
		error(404, "Not Found");
	const orga_db = orga_all[0];
	orga_data.name = orga_db.name;
	console.log(orga_db);
	for (const user of orga_db.users) {
		console.log(`coucou: ${user.displayName}`);
		orga_data.users.push(user.displayName);
	}
	*/
	orga_data.name =  params.orga_name
	return (orga_data);
}

export const actions = {
	inviteMember: async ({request, locals, params}) => {
		if (!locals.user)
			return fail(400, {errors: "not logged int!"});

		const form = Object.fromEntries(await request.formData());
		const parsed = memberInviteScheme.safeParse(form);
		if (!parsed.success)
			return fail(400, {errors: z.flattenError(parsed.error).fieldErrors});

		const userToInvite = await db.orm.public.User.where({displayName: parsed.data.newMemberName}).first();
		if (userToInvite === null) {
			return fail(400, {errors: {newMemberName: "User does not exists"}});
		}
		const resp = await tryInviteMember(locals.user.id, params.orga_name, userToInvite.id);
		if (resp.status == true) {
			console.log(`correctly invited ${userToInvite.id}`);
			return ;
		}
		else {
			console.log("something failed !");
			return fail(400, {errors: {newMemberName: resp.message} });
		}
		// ok so here, user made a request from params.orga_name to invite friend newMemberName
		// so, first, check if user is in the organizations
	},

	changeRole: async ({request, locals, params}) => {
		if (!locals.user)
			return fail(400, {errors: "not logged int!"});

		const form = Object.fromEntries(await request.formData());
		const parsed = changeRoleScheme.safeParse(form);
		if (!parsed.success)
			return fail(400, {errors: z.flattenError(parsed.error).fieldErrors});

		const orgaId = await getOrgaIdFrom(params.orga_name);
		if (!orgaId)
			return fail(400, {errors: { role: "organization does not exists or you are not part of it"}});

		const memberId = await getUserIdFrom(parsed.data.memberName);
		if (!memberId)
			return fail(400, {errors: { memberName: "member does not exits"}});

		const resp = await tryChangeRole(locals.user.id, orgaId, memberId, parsed.data.role);
		if (resp.status !== true) {
			return fail(400, {errors: { role: resp.message }});
		}
		return ;
	},

	removeMember: async ({request, locals, params}) => {
		if (!locals.user)
			return fail(400, {errors: "not logged int!"});

		const form = Object.fromEntries(await request.formData());
		const parsed = removeMemberScheme.safeParse(form);
		if (!parsed.success)
			return fail(400, {errors: z.flattenError(parsed.error).fieldErrors});

		const orgaId = await getOrgaIdFrom(params.orga_name);
		if (!orgaId)
			return fail(400, {errors: { memberName: "organization does not exists or you are not part of it"}});

		const memberId = await getUserIdFrom(parsed.data.memberName);
		if (!memberId)
			return fail(400, {errors: { memberName: "member does not exits"}});

		const resp = await tryRemoveMember(locals.user.id, orgaId, memberId);
		if (resp.status !== true) {
			return fail(400, {errors: { memberName: resp.message }});
		}
		return ;
	},
}
