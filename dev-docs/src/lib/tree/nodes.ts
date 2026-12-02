import type {
	TreeIndex,
	Tree,
	TreeNode
} from './types'

import { familyLevelDifference, siblingLevelDifference } from './constants'

export function toPersonNode(person: Person, generation: number): PersonNode
{
	return {
		id: person.gedcomId,
		type: 'person',
		generation: generation,
		ref: person
	};
}

export function toFamilyNode(family: Family, generation: number): FamilyNode
{
	return {
		id: family.gedcomId,
		type: 'family',
		generation: generation,
		ref: family
	};
}

export function getParentNodes(focused: Person, index: TreeIndex, depth: number): TreeNode[]
{
	const nodeMap = new Map<string, TreeNode>();
	const add = (node: TreeNode) => {
		if (!nodeMap.has(node.id))
			nodeMap.set(node.id, node);
	};

	let current: Person[] = [focused];
	for (let level = 1; level <= depth; level++)
	{
		const next: Person[] = [];

		for (const person of current)
		{
			// nodes famille
			const family = index.parentFamilyByChildId.get(person.gedcomId);
			if (!family || nodeMap.has(family.gedcomId))
				continue;
			add(toFamilyNode(family, -level + familyLevelDifference));

			// nodes parents de la famille
			const parentIds: string[] = [ family.husbandGedcomId, family.wifeGedcomId ]
				.filter((id): id is string => id != null);
			for (const parentId of parentIds)
			{
				const parent = index.personById.get(parentId);
				if (!parent)
					continue;
				add(toPersonNode(parent, -level));
				next.push(parent);
			}

			// node frere et soeurs de la familles
			for (const childId of family.childGedcomIds)
			{
				if (childId === focused.gedcomId)
					continue;
				const child = index.personById.get(childId);
				if (!child)
					continue;
				add(toPersonNode(child, -level + siblingLevelDifference))
			}
		}

		current = next;
		if (current.length === 0)
			break;
	}

	return [ ...nodeMap.values() ];
}

export function getChildNodes(focused: Person, index: TreeIndex, depth: number): TreeNode[]
{
	const nodeMap = new Map<string, TreeNode>();
	const add = (node: TreeNode) => {
		if (!nodeMap.has(node.id))
			nodeMap.set(node.id, node);
	};

	let current: Person[] = [focused];
	for (let level = 1; level <= depth; level++)
	{
		const next: Person[] = [];

		for (const person of current)
		{
			const families = index.familiesByParentId.get(person.gedcomId) ?? [];
			for (const family of families)
			{
				// node famille
				if (nodeMap.has(family.gedcomId))
					continue;
				add(toFamilyNode(family, level - 1 + familyLevelDifference));

				// nodes conjoints de la famille
				const parentIds: string[] = [ family.husbandGedcomId, family.wifeGedcomId ]
					.filter((id): id is string => id != null);
				for (const parentId of parentIds)
				{
					if (parentId === person.gedcomId)
						continue;
					const spouse = index.personById.get(parentId);
					if (!spouse)
						continue;
					add(toPersonNode(spouse, level - 1));
				}

				// nodes enfants de la famille
				for (const childId of family.childGedcomIds)
				{
					const child = index.personById.get(childId);
					if (!child)
						continue;
					add(toPersonNode(child, level));
					next.push(child);
				}
			}

		}
		current = next;
		if (current.length === 0)
			break;
	}

	return [ ...nodeMap.values() ];
}
