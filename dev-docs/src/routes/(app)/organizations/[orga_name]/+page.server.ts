import { error } from "@sveltejs/kit";
import { fail} from "@sveltejs/kit";
import { memberInviteScheme, changeRoleScheme, removeMemberScheme } from "#lib/schemas/orga.ts";
import { newTreeScheme } from "#lib/schemas/trees.ts";
import { z } from "zod";
import type {OneOrganizationData, TreeDataInOrga } from "./types.ts"
import { getOrgaIdFrom, getUserIdFrom, getTreesFromOrgaId, tryChangeRole, tryRemoveMember, tryCreateTree, tryInviteMember, getUserStatusInOrga, getOrgaMembers } from "#lib/server/db/organizations.ts";
import { getUserFromDisplayName } from "#lib/server/db/friends.ts";

export async function load({params, locals}) {
	const orga_data: OneOrganizationData = {
		me: undefined,
		name:undefined,
		users: [],
		trees: [],
	}

	if (!locals.user)
		return orga_data;
	console.log(params);
	
	console.log("params.orga_name:");
	console.log(params.orga_name);
	const orga_id = await getOrgaIdFrom(params.orga_name);
	if (orga_id === null)
		error(404);

	// check wether the user has permission to view organization
	const userStatusInOrga = await getUserStatusInOrga(locals.user.id, orga_id);
	if (!userStatusInOrga || userStatusInOrga.role === "invited")
		error(404);

	const orga_members = await getOrgaMembers(orga_id);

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

	const orga_trees = await getTreesFromOrgaId(null,orga_id);
	for (const tree of orga_trees) {
		const tmpObj: TreeDataInOrga = {
			name: tree.name,
			id: tree.id,
		}
		orga_data.trees.push(tmpObj);
	}
			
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

		const userToInvite = await getUserFromDisplayName(parsed.data.newMemberName);
		if (userToInvite === null) {
			return fail(400, {errors: {newMemberName: "User does not exists"}});
		}
		const resp = await tryInviteMember(null, locals.user.id, params.orga_name, userToInvite.id);
		if (resp.status == true) {
			console.log(`correctly invited ${userToInvite.id}`);
			return ;
		}
		else {
			console.log("something failed !");
			return fail(400, {errors: {newMemberName: resp.message} });
		}
	},

	changeRole: async ({request, locals, params}) => {
		if (!locals.user)
			return fail(400, {errors: "not logged int!"});

		const form = Object.fromEntries(await request.formData());
		const parsed = changeRoleScheme.safeParse(form);
		if (!parsed.success)
			return fail(400, {errors: z.flattenError(parsed.error).fieldErrors});

		const orgaId = await getOrgaIdFrom(null, params.orga_name);
		if (!orgaId)
			return fail(400, {errors: { role: "organization does not exists or you are not part of it"}});

		const memberId = await getUserIdFrom(null, parsed.data.memberName);
		if (!memberId)
			return fail(400, {errors: { memberName: "member does not exits"}});

		const resp = await tryChangeRole(null, locals.user.id, orgaId, memberId, parsed.data.role);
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

		const orgaId = await getOrgaIdFrom(null, params.orga_name);
		if (!orgaId)
			return fail(400, {errors: { memberName: "organization does not exists or you are not part of it"}});

		const memberId = await getUserIdFrom(null, parsed.data.memberName);
		if (!memberId)
			return fail(400, {errors: { memberName: "member does not exits"}});

		const resp = await tryRemoveMember(null, locals.user.id, orgaId, memberId);
		if (resp.status !== true) {
			return fail(400, {errors: { memberName: resp.message }});
		}
		return ;
	},

	newTree: async ({request, locals, params}) => {
		if (!locals.user)
			return fail(400, {errors: "not logged int!"});

		const form = Object.fromEntries(await request.formData());
		const parsed = newTreeScheme.safeParse(form);
		if (!parsed.success)
			return fail(400, {errors: z.flattenError(parsed.error).fieldErrors});

		const orgaId = await getOrgaIdFrom(null, params.orga_name);
		if (!orgaId)
			return fail(400, {errors: { newTreeName: "organization does not exists or you are not part of it"}});

		const resp = await tryCreateTree(null, locals.user.id, orgaId, parsed.data.newTreeName);
		if (resp && resp.status !== true) {
			return fail(400, {errors: { newTreeName: resp.message }});
		}
		return ;
	},
}
