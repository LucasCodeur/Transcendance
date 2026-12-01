import type {	Tree,
				TreeNode,
				PersonNode,
				FamilyNode,
				TreeLink,
				TreeIndex,
				graphData
} from '#lib/server/tree/types.ts';

const siblingLevelDifference = 0.5;
const familyLevelDifference = 0.25;

function buildTreeIndex(tree: Tree): TreeIndex
{
	const personById = new Map<string, Person>(tree.persons.map((person) => [person.gedcomId, person]));
	const familyById = new Map<string, Family>(tree.families.map((family) => [family.gedcomId, family]));
	const parentFamilyByChildId = new Map<string, Family>();
	const familiesByParentId = new Map<string, Family[]>();

	for (const family of tree.families)
	{
		for (const childId of family.childGedcomIds)
		{
			if (parentFamilyByChildId.has(childId))
				console.log("Child " + childId + " is present families [" + family.gedcomId + ", " + parentFamilyByChildId.get(childId)?.gedcomId + "]");
			else
				parentFamilyByChildId.set(childId, family);
		}

		const parentIds: string[] = [ family.husbandGedcomId, family.wifeGedcomId ]
			.filter((id): id is string => id != null);
		// console.log("parentIds for fam: " + family.gedcomId, parentIds);
		for (const parentId of parentIds)
		{
			const families = familiesByParentId.get(parentId) ?? [];
			families.push(family);
			familiesByParentId.set(parentId, families);
		}
	}

	return {
		personById,
		familyById,
		parentFamilyByChildId,
		familiesByParentId
	};
}

function toPersonNode(person: Person, generation: number): PersonNode
{
	return {
		id: person.gedcomId,
		type: 'person',
		generation: generation,
		ref: person
	};
}

function toFamilyNode(family: Family, generation: number): FamilyNode
{
	return {
		id: family.gedcomId,
		type: 'family',
		generation: generation,
		ref: family
	};
}

function getParentNodes(focused: Person, index: TreeIndex, depth: number): TreeNode[]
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
			// nodes fmaille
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

function getChildNodes(focused: Person, index: TreeIndex, depth: number): TreeNode[]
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


export function buildGraphData(tree: Tree, focused: Person, depth: number): graphData | any // TODO: remove any
{
	const index: TreeIndex = buildTreeIndex(tree); // a passer en parametre a la place de tree!! comme ca on le $derived en bueno

	const parentNodes: TreeNode[] = getParentNodes(focused, index, depth);
	const childNodes: TreeNode[] = getChildNodes(focused, index, depth);
	const focusedNode = toPersonNode(focused, 0);	

	const nodeMap = new Map<string, TreeNode>();
	for (const node of [ focusedNode, ...parentNodes, ...childNodes ])
	{
		// au cas ou, peut etre a enlever
		if (!nodeMap.has(node.id))
			nodeMap.set(node.id, node);
	}

	const links: TreeLink[] = [];
	for (const node of nodeMap.values())
	{
		if (node.type !== 'family')
			continue;
		const family = node.ref;

		// parents vers famille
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

	
	console.log("Parent nodes: ", parentNodes);
	console.log("Child nodes: ", childNodes);
	console.log("Focused node: ", focusedNode);
	console.log("links: ", links);
	// console.log("Index: ", index);

	return {
		nodes: [ ...nodeMap.values() ],
		links: links
	};
}
