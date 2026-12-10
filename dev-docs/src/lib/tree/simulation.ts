import * as d3 from 'd3-force';
import type { GraphData, TreeNode, TreeLink, RenderNode, RenderLink } from './types.ts';
import { rowGap, columnGap, ticksPerSim, simAlpha, parentLinkStrength, childLinkStrength } from './constants.ts';
import { seedPositions, resolveRows, type Separation } from './seed.ts';

function verticalGap(link: TreeLink): number {
	const source = link.source as TreeNode;
	const target = link.target as TreeNode;
	return Math.abs(target.generation - source.generation) * rowGap;
}

function linkDistance(link: TreeLink): number {
	return link.type === 'parent' ? Math.hypot(columnGap / 2, verticalGap(link)) : verticalGap(link);
}

function forceRowCollide(separation: Separation) {
	let rows: TreeNode[][] = [];

	function force(): void {
		for (const row of rows) {
			row.sort((a, b) => a.x! - b.x!);
			for (let i = 1; i < row.length; i++) {
				const left = row[i - 1];
				const right = row[i];
				const overlap = separation(left, right) - (right.x! - left.x!);
				if (overlap <= 0) continue;
				if (left.fx != null) right.x! += overlap;
				else if (right.fx != null) left.x! -= overlap;
				else {
					left.x! -= overlap / 2;
					right.x! += overlap / 2;
				}
			}
		}
	}

	force.initialize = (nodes: TreeNode[]) => {
		const byRow = new Map<number, TreeNode[]>();
		for (const node of nodes) {
			const row = byRow.get(node.generation);
			if (row) row.push(node);
			else byRow.set(node.generation, [node]);
		}
		rows = [...byRow.values()];
	};

	return force;
}

function toRenderNodes(nodes: TreeNode[]): RenderNode[] {
	return nodes.map((n) => ({
		id: n.id,
		type: n.type,
		x: n.x ?? 0,
		y: n.y ?? 0,
		label: n.type === 'person' ? n.ref.fullname : '',
		ref: n.ref
	}));
}

function toRenderLinks(links: TreeLink[]): RenderLink[] {
	return links.map((l) => {
		const source = l.source as TreeNode;
		const target = l.target as TreeNode;
		return {
			key: `${source.id}-${target.id}`,
			type: l.type,
			source: source.id,
			target: target.id,
			x1: source.x ?? 0,
			y1: source.y ?? 0,
			x2: target.x ?? 0,
			y2: target.y ?? 0
		};
	});
}

export function computeSimulation(graph: GraphData, focusId: string): { nodes: RenderNode[]; links: RenderLink[] } {
	const nodes: TreeNode[] = graph.nodes.map((n) => ({ ...n }));
	const nodeById = new Map(nodes.map((n) => [n.id, n]));
	const links: TreeLink[] = graph.links.map((l) => ({
		...l,
		source: nodeById.get(l.source as string)!,
		target: nodeById.get(l.target as string)!
	}));

	const separation = seedPositions(nodes, links);

	for (const node of nodes) {
		node.y = node.generation * rowGap;
		node.fy = node.y;
	}

	if (ticksPerSim > 0) {
		const focus = nodeById.get(focusId);
		if (focus) focus.fx = focus.x;

		d3.forceSimulation<TreeNode, TreeLink>(nodes)
			.force(
				'link',
				d3
					.forceLink<TreeNode, TreeLink>(links)
					.distance(linkDistance)
					.strength((l) => (l.type === 'parent' ? parentLinkStrength : childLinkStrength))
			)
			.force('row', forceRowCollide(separation))
			.alpha(simAlpha)
			.stop()
			.tick(ticksPerSim);

		resolveRows(nodes, separation);
	}

	const focusX = nodeById.get(focusId)?.x ?? 0;
	for (const node of nodes) {
		node.x = (node.x ?? 0) - focusX;
		node.fx = null;
	}

	return { nodes: toRenderNodes(nodes), links: toRenderLinks(links) };
}
