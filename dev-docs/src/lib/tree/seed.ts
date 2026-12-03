import type { TreeNode, TreeLink } from './types.ts';
import { columnGap } from './constants.ts'

export function seedPositions(nodes: TreeNode[], links: TreeLink[]): void
{
	const parentsOfFamily: Map<string, string[]> = new Map<string, string[]>();
	const familyOfChild: Map<string, string> = new Map<string, string>();

	const childrenOfFamily: Map<string, string[]> = new Map<string, string[]>();
	const familiesOfParent: Map<string, string[]> = new Map<string, string[]>();

	const childIndex: Map<string, number> = new Map<string, number>();
	const childCount: Map<string, number> = new Map<string, number>();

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

	const familyById: Map<string, Family> = new Map<string, Family>(
		nodes
			.filter((n): n is FamilyNode => n.type === 'family')
			.map((n) => [n.id, n.ref])
	);

	const partnerOf = new Map<string, string>();
	for (const parents of parentsOfFamily.values())
	{
		if (parents.length !== 2)
			continue;
		partnerOf.set(parents[0], parents[1]);
		partnerOf.set(parents[1], parents[0]);
	}

	const rows = new Map<number, TreeNode[]>();
	for (const node of nodes)
	{
		const row = rows.get(node.generation) ?? [];
		row.push(node);
		rows.set(node.generation, row);
	}
	const rowKeys = [ ...rows.keys() ].sort((a, b) => a - b);

	const placedX = new Map<string, number>();
	const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

	for (const key of rowKeys)
	{
		const row = rows.get(key)!;
		const target = new Map<string, number>();
		const sideCount = new Map<string, number>();

		for (const node of row)
		{
			if (node.type === 'family')
			{
				const parentsX = (parentsOfFamily.get(node.id) ?? [])
					.map((id) => placedX.get(id))
					.filter((x): x is number => x !== undefined);
				if (parentsX.length > 0)
					target.set(node.id, average(parentsX));
			}
			else
			{
				const family = familyOfChild.get(node.id);
				const familyX = family !== undefined ? placedX.get(family) : undefined;
				if (familyX !== undefined)
					target.set(node.id, familyX + (childIndex.get(node.id) ?? 0) * 0.01);
			}
		}

		for (const node of row)
		{
			if (target.has(node.id))
				continue;

			const partner = partnerOf.get(node.id);
			const partnerX = partner !== undefined ? target.get(partner) : undefined;
			if (partnerX === undefined)
			{
				target.set(node.id, 0);
				continue;
			}

			const count = sideCount.get(partner!) ?? 0;
			sideCount.set(partner!, count + 1);
			const offset = count % 2 === 0 ? 0.005 : -0.005;
			target.set(node.id, partnerX + offset);
		}

		row.sort((a, b) => target.get(a.id)! - target.get(b.id)!);
		const center = average(row.map((node) => target.get(node.id)!));

		row.forEach((node, i) => {
			const x = center + (i - (row.length - 1) / 2) * columnGap;
			node.x = x;
			placedX.set(node.id, x);
		});
	}
}
