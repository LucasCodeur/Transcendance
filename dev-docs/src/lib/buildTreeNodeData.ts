import type {	Tree,
				TreeNodeData,
				PersonNodeData,
				FamilyNodeData
} from '#lib/server/tree/types.ts';

function createPersonNode(person: Person, childrenNodes: FamilyNodeData[]): PersonNodeData
{
	return {
		id: person.id,
		children: childrenNodes,
		ref: person,
	};
}

function createFamilyNode(family: Family, childrenNodes: PersonNodeData[]): FamilyNodeData
{
	return {
		id: family.id,
		children: childrenNodes,
		ref: family,
	};
}

export function buildTreeNodeData(tree: Tree, focusedIndividual: Person): PersonNodeData
{
	const personsById = new Map(
		tree.persons.map(person => [person.id, person])
	);
	const familiesById = new Map(
		tree.families.map(family => [family.id, family])
	);

	console.log("Focused Individual: ", focusedIndividual);
	let childrenNodes: TreeNodeData = [];
	childrenNodes.push(focusedIndividual.familyAsSpouseIds);
	childrenNodes.push(focusedIndividual.familyAsChildIds);

	console.log("ChildrenNodes: ", childrenNodes);

	const root: PersonNodeData = createPersonNode(focusedIndividual, childrenNodes);
	
	return (root);

}
