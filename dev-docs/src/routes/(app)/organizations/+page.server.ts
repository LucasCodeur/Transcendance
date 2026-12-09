import type { UserOrganization } from '#lib/interfaces/organizations/UserOrganization.ts';
import { orgaCreationSchema, orgaAcceptDenyScheme } from '#lib/schemas/orga.ts';
import { changeRole, createOrganization, deleteMember, getOrgaIdFrom, getOrgasUserIsIn, getUserStatusInOrga, organizationAlreadyExists } from '#lib/server/db/organizations.ts';
import { fail } from '@sveltejs/kit';
import { z } from 'zod';

export async function load({ locals }) {
	let data:UserOrganization = {
		invitations:[],
		organizations:[],
	}
	if (!locals.user)
		return data;

	const orgas = await getOrgasUserIsIn(locals.user.id);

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

		if (await organizationAlreadyExists(parsed.data.orga_name) === true)
			return fail(400, { errors: {orga_name: "organization already exists."} });

		try {
			await createOrganization(parsed.data.orga_name, locals.user.id);
		} catch (e) {
			return ({
				errors: "Something failed, try again later.",
			})
		}

		return ({
			message:"Successfully created organization.",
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
			await deleteMember(locals.user.id, orgaId);
		}
		else { // parsed.data.type === accept
			await changeRole(null, locals.user.id, orgaId, "viewer");
		}
		return ;
	},
}
