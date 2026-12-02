import type {
	TreeIndex,
	Tree,
} from './types'

export function buildTreeIndex(tree: Tree): TreeIndex
{
	const personById: Map<string, Person> = new Map<string, Person>(tree.persons.map((person) => [person.gedcomId, person]));
	const familyById: Map<string, Family> = new Map<string, Family>(tree.families.map((family) => [family.gedcomId, family]));
	const parentFamilyByChildId: Map<string, Family> = new Map<string, Family>();
	const familiesByParentId: Map<string, Family[]> = new Map<string, Family[]>();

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
		for (const parentId of parentIds)
		{
			const families: Families[] = familiesByParentId.get(parentId) ?? [];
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

