import type { TreeNode, TreeLink, FamilyNode } from './types.ts';
import type { Family } from '#lib/schemas/gedcomSchema.ts';
import { columnGap } from './constants.ts';

const siblingStep = 0.01;
const spouseStep = 0.003;

type Relations = {
	parentsOfFamily: Map<string, string[]>;
	childrenOfFamily: Map<string, string[]>;
	familyOfChild: Map<string, string>;
	familyOfParent: Map<string, string>;
	childIndex: Map<string, number>;
	partnerOf: Map<string, string>;
};

type Block = { nodes: TreeNode[]; sum: number };

const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

function pickCurrentFamily(families: string[], familyById: Map<string, Family>): string
{
	const isDivorced = (id: string) => Boolean(familyById.get(id)?.divorce?.date);
	const marriageYear = (id: string) => Number(familyById.get(id)?.marriage?.date?.slice(0, 4) ?? 0);

	return [ ...families ].sort((a, b) =>
		Number(isDivorced(a)) - Number(isDivorced(b))
		|| marriageYear(b) - marriageYear(a)
	)[0];
}

function buildRelations(nodes: TreeNode[], links: TreeLink[]): Relations
{
	const parentsOfFamily = new Map<string, string[]>();
	const childrenOfFamily = new Map<string, string[]>();
	const familiesOfParent = new Map<string, string[]>();
	const familyOfChild = new Map<string, string>();
	const childIndex = new Map<string, number>();
	const childCount = new Map<string, number>();

	for (const link of links)
	{
		const source = link.source as string;
		const target = link.target as string;

		if (link.type === 'parent')
		{
			const parents = parentsOfFamily.get(target) ?? [];
			parents.push(source);
			parentsOfFamily.set(target, parents);

			const families = familiesOfParent.get(source) ?? [];
			families.push(target);
			familiesOfParent.set(source, families);
		}
		else if (link.type === 'child')
		{
			const children = childrenOfFamily.get(source) ?? [];
			children.push(target);
			childrenOfFamily.set(source, children);

			const index = childCount.get(source) ?? 0;
			childIndex.set(target, index);
			childCount.set(source, index + 1);

			familyOfChild.set(target, source);
		}
	}

	const familyById = new Map<string, Family>(
		nodes
			.filter((n): n is FamilyNode => n.type === 'family')
			.map((n) => [ n.id, n.ref ])
	);

	const familyOfParent = new Map<string, string>();
	for (const [ parent, families ] of familiesOfParent)
		familyOfParent.set(parent, pickCurrentFamily(families, familyById));

	const partnerOf = new Map<string, string>();
	for (const parents of parentsOfFamily.values())
	{
		if (parents.length !== 2)
			continue;
		partnerOf.set(parents[0], parents[1]);
		partnerOf.set(parents[1], parents[0]);
	}

	return { parentsOfFamily, childrenOfFamily, familyOfChild, familyOfParent, childIndex, partnerOf };
}

function groupByRow(nodes: TreeNode[]): Map<number, TreeNode[]>
{
	const rows = new Map<number, TreeNode[]>();
	for (const node of nodes)
	{
		const row = rows.get(node.generation) ?? [];
		row.push(node);
		rows.set(node.generation, row);
	}
	return rows;
}

function placeRow(row: TreeNode[], target: Map<string, number>, gap: number): Map<string, number>
{
	const sorted = [ ...row ].sort((a, b) => target.get(a.id)! - target.get(b.id)!);
	const blocks: Block[] = [];
	const start = (block: Block) => block.sum / block.nodes.length;

	for (const node of sorted)
	{
		blocks.push({ nodes: [ node ], sum: target.get(node.id)! });

		while (blocks.length > 1)
		{
			const current = blocks[blocks.length - 1];
			const previous = blocks[blocks.length - 2];
			const previousEnd = start(previous) + previous.nodes.length * gap;

			if (previousEnd <= start(current))
				break;

			blocks.pop();
			previous.sum += current.sum - previous.nodes.length * gap * current.nodes.length;
			previous.nodes.push(...current.nodes);
		}
	}

	const positions = new Map<string, number>();
	for (const block of blocks)
		block.nodes.forEach((node, i) => positions.set(node.id, start(block) + i * gap));

	return positions;
}

function topDownTargets(row: TreeNode[], rel: Relations, placedX: Map<string, number>): Map<string, number>
{
	const target = new Map<string, number>();
	const sideCount = new Map<string, number>();

	for (const node of row)
	{
		if (node.type === 'family')
		{
			const parentsX = (rel.parentsOfFamily.get(node.id) ?? [])
				.map((id) => placedX.get(id))
				.filter((x): x is number => x !== undefined);
			if (parentsX.length > 0)
				target.set(node.id, average(parentsX));
		}
		else
		{
			const family = rel.familyOfChild.get(node.id);
			const familyX = family !== undefined ? placedX.get(family) : undefined;
			if (familyX !== undefined)
				target.set(node.id, familyX + (rel.childIndex.get(node.id) ?? 0) * siblingStep);
		}
	}

	for (const node of row)
	{
		if (target.has(node.id))
			continue;

		const partner = rel.partnerOf.get(node.id);
		const partnerX = partner !== undefined ? target.get(partner) : undefined;
		if (partner === undefined || partnerX === undefined)
		{
			target.set(node.id, 0);
			continue;
		}

		const count = sideCount.get(partner) ?? 0;
		sideCount.set(partner, count + 1);
		target.set(node.id, partnerX + (count % 2 === 0 ? spouseStep : -spouseStep));
	}

	return target;
}

function bottomUpTargets(row: TreeNode[], rel: Relations, placedX: Map<string, number>): Map<string, number>
{
	const target = new Map<string, number>();

	for (const node of row)
	{
		const current = placedX.get(node.id) ?? 0;

		if (node.type === 'family')
		{
			const childrenX = (rel.childrenOfFamily.get(node.id) ?? [])
				.map((id) => placedX.get(id))
				.filter((x): x is number => x !== undefined);
			target.set(node.id, childrenX.length > 0 ? average(childrenX) : current);
			continue;
		}

		const family = rel.familyOfParent.get(node.id);
		const familyX = family !== undefined ? placedX.get(family) : undefined;
		if (family === undefined || familyX === undefined)
		{
			target.set(node.id, current);
			continue;
		}

		const isHusband = rel.parentsOfFamily.get(family)?.[0] === node.id;
		target.set(node.id, familyX + (isHusband ? -spouseStep : spouseStep));
	}

	return target;
}

export function seedPositions(nodes: TreeNode[], links: TreeLink[]): void
{
	const rel = buildRelations(nodes, links);
	const rows = groupByRow(nodes);
	const keys = [ ...rows.keys() ].sort((a, b) => a - b);
	const placedX = new Map<string, number>();

	const place = (row: TreeNode[], target: Map<string, number>) =>
	{
		for (const [ id, x ] of placeRow(row, target, columnGap))
			placedX.set(id, x);
	};

	for (const key of keys)
	{
		const row = rows.get(key)!;
		place(row, topDownTargets(row, rel, placedX));
	}

	for (const key of keys.filter((k) => k < 0).reverse())
	{
		const row = rows.get(key)!;
		place(row, bottomUpTargets(row, rel, placedX));
	}

	for (const node of nodes)
		node.x = placedX.get(node.id) ?? 0;
}
