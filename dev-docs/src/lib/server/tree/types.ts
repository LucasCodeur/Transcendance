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

export type TreeNodeData = PersonNodeData | FamilyNodeData;

export type PersonNodeData = {
	id: string,
	type: 'person',
	children?: FamilyNodeData[],
	ref: Person,
};

export type FamilyNodeData = {
	id: string,
	type: 'family',
	children?: PersonNodeData[],
	ref: Family,
};
