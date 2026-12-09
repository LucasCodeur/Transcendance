import type { Family, Person } from '#lib/schemas/gedcomSchema.ts';
import type { SimulationNodeDatum, SimulationLinkDatum } from 'd3-force';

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

export type TreeIndex = {
	personById: Map<string, Person>,
	familyById: Map<string, Family>,
	parentFamilyByChildId: Map<string, Family>,
	familiesByParentId: Map<string, Family[]>
};


export type TreeNode = PersonNode | FamilyNode | AddNode;

export interface PersonNode extends SimulationNodeDatum
{
	id: string,
	type: 'person',
	generation: number,
	ref: Person
}

export interface FamilyNode extends SimulationNodeDatum
{
	id: string,
	type: 'family',
	generation: number,
	ref: Family
}

export interface TreeLink extends SimulationLinkDatum<TreeNode>
{
	type: 'parent' | 'child' | 'add'
}

export interface graphData 
{
	nodes: TreeNode[],
	links: TreeLink[],
}

export type RenderNode = {
	id: string,
	type: TreeNode['type'],
	x: number,
	y: number,
	label: string
};

export type RenderLink = {
	key: string,
	type: TreeLink['type'],
	source: string,
	target: string,
	x1: number,
	y1: number,
	y2: number,
	x2: number
};
