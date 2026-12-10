import type { TreeNode, TreeLink } from './types.ts';
import type { Family } from '#lib/schemas/gedcomSchema.ts';
import {
	personCardWidth,
	familyCardWidth,
	cardGap,
	familyGap,
	familyLevelDifference,
	siblingLevelDifference,
	seedSweeps
} from './constants.ts';

const siblingStep = 0.01;
const spouseStep = 0.003;

type Endpoint = string | { id: string };
type RowKind = 'person' | 'family' | 'sibling';
export type Separation = (left: TreeNode, right: TreeNode) => number;

type Relations = {
	nodeById: Map<string, TreeNode>;
	neighbors: Map<string, string[]>;
	parentsOfFamily: Map<string, string[]>;
	childrenOfFamily: Map<string, string[]>;
	familyOfChild: Map<string, string>;
	familiesOfParent: Map<string, string[]>;
	familyOfParent: Map<string, string>;
};

function endpointId(endpoint: Endpoint): string {
	return typeof endpoint === 'string' ? endpoint : endpoint.id;
}

function rowKind(generation: number): RowKind {
	const fraction = generation - Math.floor(generation);
	if (fraction === familyLevelDifference) return 'family';
	if (fraction === siblingLevelDifference) return 'sibling';
	return 'person';
}

function mean(values: number[]): number {
	return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function push<K, V>(map: Map<K, V[]>, key: K, value: V): void {
	const list = map.get(key);
	if (list) list.push(value);
	else map.set(key, [value]);
}

function pickCurrentFamily(familyIds: string[], nodeById: Map<string, TreeNode>): string {
	const ranked = familyIds
		.map((id) => ({ id, family: nodeById.get(id)?.ref as Family | undefined }))
		.sort((a, b) => {
			const divorcedA = a.family?.divorce ? 1 : 0;
			const divorcedB = b.family?.divorce ? 1 : 0;
			if (divorcedA !== divorcedB) return divorcedA - divorcedB;
			const dateA = a.family?.marriage?.date ?? '';
			const dateB = b.family?.marriage?.date ?? '';
			return dateB.localeCompare(dateA);
		});
	return ranked[0].id;
}

function buildRelations(nodes: TreeNode[], links: TreeLink[]): Relations {
	const nodeById = new Map(nodes.map((node) => [node.id, node]));
	const neighbors = new Map<string, string[]>();
	const parentsOfFamily = new Map<string, string[]>();
	const childrenOfFamily = new Map<string, string[]>();
	const familyOfChild = new Map<string, string>();
	const familiesOfParent = new Map<string, string[]>();

	for (const link of links) {
		const source = endpointId(link.source as Endpoint);
		const target = endpointId(link.target as Endpoint);
		push(neighbors, source, target);
		push(neighbors, target, source);
		if (link.type === 'parent') {
			push(parentsOfFamily, target, source);
			push(familiesOfParent, source, target);
		} else {
			push(childrenOfFamily, source, target);
			familyOfChild.set(target, source);
		}
	}

	const familyOfParent = new Map<string, string>();
	for (const [personId, familyIds] of familiesOfParent) {
		familyOfParent.set(personId, pickCurrentFamily(familyIds, nodeById));
	}

	return { nodeById, neighbors, parentsOfFamily, childrenOfFamily, familyOfChild, familiesOfParent, familyOfParent };
}

function groupByRow(nodes: TreeNode[]): Map<number, TreeNode[]> {
	const rows = new Map<number, TreeNode[]>();
	for (const node of nodes) push(rows, node.generation, node);
	return rows;
}

function buildSeparation(relations: Relations): Separation {
	const partnersOf = (id: string): string[] =>
		(relations.familiesOfParent.get(id) ?? []).flatMap((familyId) =>
			(relations.parentsOfFamily.get(familyId) ?? []).filter((other) => other !== id)
		);

	const groupOf = (id: string): string => {
		const own = relations.familyOfChild.get(id);
		if (own !== undefined) return own;
		for (const partner of partnersOf(id)) {
			const partnerGroup = relations.familyOfChild.get(partner);
			if (partnerGroup !== undefined) return partnerGroup;
		}
		return id;
	};

	const sameGroup = (a: TreeNode, b: TreeNode): boolean => {
		if (a.type === 'family' && b.type === 'family') {
			const parents = relations.parentsOfFamily.get(a.id) ?? [];
			return (relations.parentsOfFamily.get(b.id) ?? []).some((id) => parents.includes(id));
		}
		if (a.type === 'family' || b.type === 'family') return false;
		return partnersOf(a.id).includes(b.id) || groupOf(a.id) === groupOf(b.id);
	};

	const blockWidth = (count: number) => count * personCardWidth + (count - 1) * cardGap;

	const widthOf = (node: TreeNode): number => {
		if (node.type !== 'family') return personCardWidth;
		if (node.generation >= 0) return familyCardWidth;
		const siblings = (relations.childrenOfFamily.get(node.id) ?? []).filter((id) => {
			const child = relations.nodeById.get(id);
			return child !== undefined && rowKind(child.generation) === 'sibling';
		}).length;
		return Math.max(familyCardWidth, blockWidth(2), blockWidth(siblings));
	};

	return (left, right) =>
		(widthOf(left) + widthOf(right)) / 2 + cardGap + (sameGroup(left, right) ? 0 : familyGap);
}

function placeRow(ordered: TreeNode[], target: Map<string, number>, separation: Separation): Map<string, number> {
	type Block = { sum: number; count: number; end: number };
	const offsets: number[] = [];
	let offset = 0;
	ordered.forEach((node, i) => {
		if (i > 0) offset += separation(ordered[i - 1], node);
		offsets.push(offset);
	});

	const blocks: Block[] = [];
	ordered.forEach((node, i) => {
		let block: Block = { sum: target.get(node.id)! - offsets[i], count: 1, end: i };
		while (blocks.length > 0) {
			const previous = blocks.at(-1)!;
			if (previous.sum / previous.count <= block.sum / block.count) break;
			blocks.pop();
			block = { sum: previous.sum + block.sum, count: previous.count + block.count, end: block.end };
		}
		blocks.push(block);
	});

	const result = new Map<string, number>();
	let start = 0;
	for (const block of blocks) {
		const base = block.sum / block.count;
		for (let i = start; i <= block.end; i++) result.set(ordered[i].id, base + offsets[i]);
		start = block.end + 1;
	}
	return result;
}

function spouseTarget(node: TreeNode, target: Map<string, number>, relations: Relations): number | null {
	for (const familyId of relations.familiesOfParent.get(node.id) ?? []) {
		const partnerId = (relations.parentsOfFamily.get(familyId) ?? []).find((id) => id !== node.id);
		if (partnerId === undefined || !target.has(partnerId)) continue;
		const partnerFamilies = relations.familiesOfParent.get(partnerId) ?? [];
		const k = Math.max(0, partnerFamilies.indexOf(familyId));
		const side = k % 2 === 0 ? 1 : -1;
		return target.get(partnerId)! + side * (Math.floor(k / 2) + 1) * spouseStep;
	}
	return null;
}

function topDownTargets(row: TreeNode[], x: Map<string, number>, relations: Relations): Map<string, number> {
	const target = new Map<string, number>();
	const inRow = new Set(row.map((node) => node.id));
	const pending: TreeNode[] = [];

	for (const node of row) {
		if (node.type === 'family') {
			const parents = (relations.parentsOfFamily.get(node.id) ?? []).filter((id) => x.has(id));
			if (parents.length > 0) {
				target.set(node.id, mean(parents.map((id) => x.get(id)!)));
				continue;
			}
		} else {
			const familyId = relations.familyOfChild.get(node.id);
			if (familyId !== undefined && x.has(familyId)) {
				const siblings = (relations.childrenOfFamily.get(familyId) ?? []).filter((id) => inRow.has(id));
				const index = siblings.indexOf(node.id);
				target.set(node.id, x.get(familyId)! + (index - (siblings.length - 1) / 2) * siblingStep);
				continue;
			}
		}
		pending.push(node);
	}

	for (const node of pending) {
		target.set(node.id, spouseTarget(node, target, relations) ?? x.get(node.id) ?? 0);
	}

	return target;
}

function bottomUpTargets(row: TreeNode[], x: Map<string, number>, relations: Relations): Map<string, number> {
	const target = new Map<string, number>();

	for (const node of row) {
		const current = x.get(node.id) ?? 0;

		if (node.type === 'family') {
			const lineChildren = (relations.childrenOfFamily.get(node.id) ?? []).filter((id) => {
				const child = relations.nodeById.get(id);
				return child !== undefined && rowKind(child.generation) === 'person' && x.has(id);
			});
			target.set(node.id, lineChildren.length > 0 ? mean(lineChildren.map((id) => x.get(id)!)) : current);
			continue;
		}

		const familyId = relations.familyOfParent.get(node.id);
		const family = familyId !== undefined ? relations.nodeById.get(familyId) : undefined;
		if (familyId === undefined || family === undefined || family.generation <= node.generation) {
			target.set(node.id, current);
			continue;
		}

		const isHusband = (family.ref as Family).husbandGedcomId === node.id;
		target.set(node.id, x.get(familyId)! + (isHusband ? -spouseStep : spouseStep));
	}

	return target;
}

function neighborTargets(row: TreeNode[], x: Map<string, number>, relations: Relations): Map<string, number> {
	const target = new Map<string, number>();
	for (const node of row) {
		const around = (relations.neighbors.get(node.id) ?? []).filter((id) => x.has(id));
		target.set(node.id, around.length > 0 ? mean(around.map((id) => x.get(id)!)) : x.get(node.id)!);
	}
	return target;
}

function arePartners(a: TreeNode, b: TreeNode, relations: Relations): boolean {
	if (a.type === 'family' || b.type === 'family') return false;
	const families = relations.familiesOfParent.get(a.id) ?? [];
	return (relations.familiesOfParent.get(b.id) ?? []).some((id) => families.includes(id));
}

function keepCouplesTogether(
	ordered: TreeNode[],
	target: Map<string, number>,
	separation: Separation,
	relations: Relations
): Map<string, number> {
	const result = new Map(target);
	let start = 0;
	while (start < ordered.length) {
		let end = start;
		while (end + 1 < ordered.length && arePartners(ordered[end], ordered[end + 1], relations)) end++;
		if (end > start) {
			const offsets = [0];
			for (let i = start + 1; i <= end; i++) offsets.push(offsets.at(-1)! + separation(ordered[i - 1], ordered[i]));
			const unit = ordered.slice(start, end + 1);
			const center = mean(unit.map((node, i) => target.get(node.id)! - offsets[i]));
			unit.forEach((node, i) => result.set(node.id, center + offsets[i]));
		}
		start = end + 1;
	}
	return result;
}

export function resolveRows(nodes: TreeNode[], separation: Separation): void {
	for (const row of groupByRow(nodes).values()) {
		const ordered = [...row].sort((a, b) => (a.x ?? 0) - (b.x ?? 0));
		const target = new Map(row.map((node) => [node.id, node.x ?? 0]));
		const placed = placeRow(ordered, target, separation);
		for (const node of row) node.x = placed.get(node.id) ?? node.x;
	}
}

export function seedPositions(nodes: TreeNode[], links: TreeLink[]): Separation {
	const relations = buildRelations(nodes, links);
	const separation = buildSeparation(relations);
	const rows = groupByRow(nodes);
	const keys = [...rows.keys()].sort((a, b) => a - b);
	const x = new Map<string, number>();

	type Targets = (row: TreeNode[], x: Map<string, number>, relations: Relations) => Map<string, number>;

	const placeByTarget = (key: number, targets: Targets) => {
		const row = rows.get(key)!;
		const target = targets(row, x, relations);
		const ordered = [...row].sort((a, b) => target.get(a.id)! - target.get(b.id)!);
		placeRow(ordered, target, separation).forEach((value, id) => x.set(id, value));
	};

	const placeInOrder = (key: number) => {
		const row = rows.get(key)!;
		const ordered = [...row].sort((a, b) => x.get(a.id)! - x.get(b.id)!);
		const target = keepCouplesTogether(ordered, neighborTargets(row, x, relations), separation, relations);
		placeRow(ordered, target, separation).forEach((value, id) => x.set(id, value));
	};

	for (const key of keys) placeByTarget(key, topDownTargets);

	const ancestorKeys = keys.filter((key) => key < 0);
	for (const key of ancestorKeys.filter((key) => rowKind(key) !== 'sibling').reverse()) placeByTarget(key, bottomUpTargets);
	for (const key of ancestorKeys.filter((key) => rowKind(key) === 'sibling')) placeByTarget(key, topDownTargets);

	for (let sweep = 0; sweep < seedSweeps; sweep++) {
		const order = sweep % 2 === 0 ? [...keys].reverse() : keys;
		for (const key of order) placeInOrder(key);
	}

	for (const node of nodes) node.x = x.get(node.id) ?? 0;

	return separation;
}
