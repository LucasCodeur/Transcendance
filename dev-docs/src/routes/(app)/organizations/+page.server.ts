import type { UserOrganization } from '#lib/interfaces/organizations/UserOrganization.ts';
import { orgaCreationSchema, orgaAcceptDenyScheme } from '#lib/schemas/orga.ts';
import { db } from "#lib/server/db/client.js";
import { getOrgaIdFrom, getUserStatusInOrga } from '#lib/server/db/organizations.ts';
import { redirect } from '@sveltejs/kit';
import { fail } from '@sveltejs/kit';
import { z } from 'zod';

export async function load({ locals }) {
	let data:UserOrganization = {
		invitations:[],
		organizations:[],
	}
	if (!locals.user)
		return data;


	// user init 
	// console.log("locals:");
	// console.log(locals);
		// await db.orm.public.User.
		// where({email: locals.email}).
		// update({
		// 	organizations: (orga) => orga.connect([{id: my_orga.id}]),
		// });
	let orgas = await db.orm.public.UserOrganizations.where(
			{userId: locals.user.id}
	).include("organization").all();

	for (const orga of orgas) {
		if (orga.role === "invited") {
			data.invitations.push(orga.organization.name);
		}
		else {
			data.organizations.push(orga.organization.name);
		}
	}

	return (data);
}

export const actions = {
	createOrganization: async ({request, locals}) => {
		if (!locals.user)
			return fail(400, {errors:"not logged in!"});

		const form = Object.fromEntries(await request.formData());
		const parsed = orgaCreationSchema.safeParse(form);
		if (!parsed.success)
		 	return fail(400, {  errors: z.flattenError(parsed.error).fieldErrors});

		const orga_list = await db.orm.public.Organization.where({name: parsed.data.orga_name}).all();
		if (orga_list.length !== 0)
			return fail(400, { errors: {orga_name: "organization already exists"} });

		try {
			const new_org = await db.orm.public.Organization.create({name: parsed.data.orga_name});
			const user = await db.orm.public.User.where({email: locals.user.email}).update({
				organizations: (orga) => orga.connect({id: new_org.id}),
			});
			if (user === null || user.id === undefined)
				return fail(400, {errors: {orga_name: "user error while processing request"}});
			await db.orm.public.UserOrganizations.where({userId: user.id}).where({organizationId: new_org.id}).update(
				{role: "owner"});
			new_org.id;
		} catch (e) {
			return ({
				errors: e
			})
		}

		console.log("after parsed success");
		return ({
			message:"coucou",
		});
	},

	acceptDeny: async ({request, locals}) => {
		console.log("in accept deny");
		if (!locals.user)
			return fail(400, {errors:"not logged in!"});

		const form = Object.fromEntries(await request.formData());
		const parsed = orgaAcceptDenyScheme.safeParse(form);
		if (!parsed.success)
		 	return fail(400, {  errors: z.flattenError(parsed.error).fieldErrors});

		// check user is invited in the organization:
		const orgaId = await getOrgaIdFrom(null, parsed.data.organizationName);
		if (orgaId === null)
			return fail(400, { errors: {organizationName: `organization ${parsed.data.organizationName} does not exists!`} });
		const status = await getUserStatusInOrga(null, locals.user.id, orgaId);
		if (!status || status.role !== "invited")
			return fail(400, { errors: {organizationName: `${locals.user.displayName} is not invited`} });

		if (parsed.data.type === "deny") {
			await db.orm.public.UserOrganizations
				.where({organizationId: orgaId})
				.where({userId: locals.user.id}).delete();
		}
		else {
			await db.orm.public.UserOrganizations
				.where({organizationId: orgaId})
				.where({userId: locals.user.id}).update({role: "viewer"});

		}
		return ;
	},
}
