import * as d3 from 'd3-force';
import type { 
	GraphData,
	TreeNode,
	TreeLink,
	RenderNode,
	RenderLink
} from './types.ts';
import { 
	rowGap,
	columnGap,
	familyLevelDifference,
	fCharge,
	fCollidePersonRadius,
	fCollideFamilyRadius,
	ticksPerSim
} from './constants.ts';

import { seedPositions } from './seed.ts';

const linkDistance: Record<TreeLink['type'], number> = {
	parent: Math.hypot(columnGap / 2, familyLevelDifference * rowGap),
	child: (1 - familyLevelDifference) * rowGap
};

const linkStrength: Record<TreeLink['type'], number> = {
	parent: 1,
	child: 0.5
}

function toRenderNodes(nodes: TreeNode[]): RenderNode[]
{
	return nodes.map((n) => ({
		id: n.id,
		type: n.type,
		x: n.x ?? 0, y: n.y ?? 0,
		label: n.type === 'person' ? n.ref.fullname : '',
		ref: n.ref
	}));
}

function toRenderLinks(links: TreeLink[]): RenderLink[]
{
	return links.map((l) => {
		const source = l.source as TreeNode;
		const target = l.target as TreeNode;
		return {
			key: `${source.id}-${target.id}`,
			type: l.type,
			x1: source.x ?? 0, y1: source.y ?? 0,
			x2: target.x ?? 0, y2: target.y ?? 0
		};
	});
}


export function computeSimulation(graph: GraphData, focusId: string):
	{ nodes: RenderNode[], links: RenderLink[]}
{
	const nodes: TreeNode[] = graph.nodes.map((n) => ({ ...n }));
	const links: TreeLink[] = graph.links.map((l) => ({ ...l }));

	seedPositions(nodes, links);

	const focusX = nodes.find((n) => n.id === focusId)?.x ?? 0;
	for (const node of nodes)
		node.x = (node.x ?? 0) - focusX;

	for (const node of nodes)
	{
		node.y = node.generation * rowGap;
		node.fy = node.y;
		if (node.id === focusId)
			node.fx = 0;
	}
	d3.forceSimulation<TreeNode, TreeLink>(nodes)
	.force('link', d3.forceLink<TreeNode, TreeLink>(links)
		.id((d) => d.id)
		.distance((l) => linkDistance[l.type])
		.strength((l) => linkStrength[l.type]))
	.force('charge', d3.forceManyBody<TreeNode>().strength(fCharge))
	.force('collide', d3.forceCollide<TreeNode>((d) => (d.type === 'person' ? fCollidePersonRadius : fCollideFamilyRadius)))
	.alpha(0.1)
	.stop()
	.tick(ticksPerSim);

	// .force('x', d3.forceX<TreeNode>(0).strength(0.05))

	return { nodes: toRenderNodes(nodes), links: toRenderLinks(links) };
}
