import type { Family, Person } from '#lib/schemas/gedcomSchema.ts';

export type TreeHeader = {
	id: string,
	name: string,
	writePerm?: boolean
};

export type Tree = {
	header: TreeHeader,
	persons: Person[],
	families: Family[],
};
