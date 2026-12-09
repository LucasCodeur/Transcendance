export type UserDataInOrga = {
	name: string,
	role: string,
}

export type OneOrganizationData = {
	me: UserDataInOrga | undefined,
	name: string | undefined,
	users: UserDataInOrga[],
}
