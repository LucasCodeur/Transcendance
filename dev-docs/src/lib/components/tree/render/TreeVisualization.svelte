<script lang="ts">
import * as d3 from 'd3-force';
import { Button } from '#lib/components/ui/button'
import type {
	Tree,
	TreeNode,
	TreeLink,
	RenderNode,
	RenderLink
} from '#lib/tree/types.ts';

import { buildTreeIndex } from '#lib/tree/treeIndex.ts'
import { buildGraphData } from '#lib/tree/graph.ts'


type Props = {
	tree: Tree,
	focusedIndividual: Person,
	interactive: boolean,
}

let { tree, focusedIndividual, interactive }: Props = $props();

let depth = $state(1);
const index = $derived(buildTreeIndex(tree));
const graph = $derived(buildGraphData(index, focusedIndividual, depth));

let width = $state(0);
let height = $state(0);

const rowGap = 260;

let renderNodes = $state.raw<RenderNode[]>([]);
let renderLinks = $state.raw<RenderLink[]>([]);

function syncGraph(nodes: TreeNode[], links: TreeLink[])
{
	renderNodes = nodes.map((n) => ({
		id: n.id,
		type: n.type,
		x: n.x ?? 0, y: n.y ?? 0,
		label: n.type === 'person' ? n.ref.fullname : '',
		ref: n.ref
	}));

	renderLinks = links.map((l) => {
		const source = l.source as TreeNode;
		const target = l.target as TreeNode;
		return {
			key: `${source.id}-${target.id}`,
			type: l.type,
			x1: source.x ?? 0, y1: source.y ?? 0,
			x2: target.x ?? 0, y2: target.y ?? 0
		}
	});
}

$effect(() => {
	const nodes: TreeNode[] = graph.nodes.map((n) => ({ ...n }));
	const links: TreeLink[] = graph.links.map((l) => ({ ...l }));
	const linkDistances = { parent: 80, child: 80 };
	const linkStrengths = { parent: 5, child: 3 };

	for (const node of nodes)
	{
		node.y = node.generation * rowGap;
		node.fy = node.y;
		if (node.id === focusedIndividual.gedcomId)
			node.fx = 0;
	}

	const simulation = d3.forceSimulation<TreeNode, TreeLink>(nodes)
		.alpha(.3)
		.force('link', d3.forceLink<TreeNode, TreeLink>(links)
			.id((d) => d.id)
			.distance((l) => linkDistances[l.type])
			.strength((l) => linkStrengths[l.type]))
		.force('charge', d3.forceManyBody<TreeNode>()
			.strength(-100))
		.force('collide', d3.forceCollide<TreeNode>((d) => (d.type === 'person' ? 70 : 30)))
		.force('y', d3.forceY<TreeNode>((d) => d.generation * rowGap)
			.strength(1))
		.force('x', d3.forceX<TreeNode>(0)
			.strength(0.05))
		.on('tick', () => syncGraph(nodes, links));

	return () => simulation.stop();
});

</script>

<div class="relative h-full min-h-0 w-full overflow-hidden"
	bind:clientWidth={width}
	bind:clientHeight={height}>

	<div class="absolute w-[100%] z-10">
		<p>[TREE] Id: <span class="text-yellow-500">{ tree.header.id }</span></p>
		<p>[PERSON] Focused: <span class="text-yellow-500">{ focusedIndividual.id }</span></p>
		{#if interactive === true }
			<p class="text-green-500">[INTERACTIVE]</p>
 			<p> depth: { depth }</p>
			<Button onclick={() => { depth += 1 }}>Increment depth</Button>
			<Button onclick={() => { depth = ( depth === 0 ? depth : depth - 1) }}>Decrement depth</Button>
		{:else}
			<p class="text-red-500">[NOT INTERACTIVE]</p>
		{/if}
	</div>

	<svg class="z-5 absolute inset-0 block h-full w-full"
		viewBox="{-width / 2} {-height / 2} {width} {height}">
		{#each renderLinks as l (l.key)}
			<line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="#999" stroke-width="1.5" />
		{/each}
		{#each renderNodes as n (n.id)}
			<g transform="translate({n.x}, {n.y})">
				{#if n.type === 'person'}
					<rect onclick={() => focusedIndividual = n.ref} x="-55" y="-20" width="110" height="40" rx="6"
						fill={n.id === focusedIndividual.gedcomId ? 'blue' : 'white'}
						stroke="#333"/>
					<text text-anchor="middle" dy="0.35em" font-size="12" fill={ n.id === focusedIndividual.gedcomId ? 'white' : 'blue'}>
						{n.label}
					</text>
				{:else if n.type === 'family'}
					<circle r="5" fill="#333" />
				{/if}
			</g>
		{/each}
	</svg>

</div>

