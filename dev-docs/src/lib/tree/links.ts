import type {
	TreeIndex,
	TreeNode,
	TreeLink
} from './types';

export function getLinks(nodeMap: Map<string, TreeNode>): TreeLink[]
{
	const links: TreeLink[] = [];

	for (const node of nodeMap.values())
	{
		if (node.type !== 'family')
			continue;
		const family = node.ref;

		for (const parentId of [ family.husbandGedcomId, family.wifeGedcomId ])
		{
			if (parentId != null && nodeMap.has(parentId))
			{
				links.push({
					source: parentId,
					target: family.gedcomId,
					type: 'parent'
				});
			}
		}
		
		// famille vers enfant
		for (const childId of family.childGedcomIds)
		{
			if (childId != null && nodeMap.has(childId))
			{
				links.push({
					source: family.gedcomId,
					target: childId,
					type: 'child'
				});
			}
		}
	}
	
	return links;
}
