<script lang="ts">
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
import { computeSimulation } from '#lib/tree/simulation.ts';
import { Viewport } from '#lib/tree/viewPort.svelte.ts';
import { zoomStep } from '#lib/tree/constants.ts'
import PersonNodeCard from './PersonNodeCard.svelte'
import FamilyNodeCard from './FamilyNodeCard.svelte'


type Props = {
	tree: Tree,
	focusedIndividual: Person,
	interactive: boolean,
}

let { tree, focusedIndividual, interactive }: Props = $props();

let depth = $state(3);
const index = $derived(buildTreeIndex(tree));
const graph = $derived(buildGraphData(index, focusedIndividual, depth));

let width = $state(0);
let height = $state(0);

const viewport = new Viewport();

function focusOn(person: Person): void
{
	const node = simulation.nodes.find((n) => n.id === person.gedcomId);

	focusedIndividual = person;

	if (node)
		viewport.slideTo(node.x, node.y);
	else
		viewport.reset();
}

const simulation = $derived(computeSimulation(graph, focusedIndividual.gedcomId));
const linkStrokeColor: Record<TreeLink['type'], string> = {
	parent: "blue",
	child: 'green'
}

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
		<Button variant="outline" onclick={ () => focusOn(focusedIndividual) } }>Focus</Button>
	</div>

	<svg class="absolute inset-0 block h-full w-full touch-none select-none
		{viewport.isPanning ? 'cursor-grabbing [&_*]:cursor-grabbing' : 'cursor-grab'}"
		viewBox="{-width / 2} {-height / 2} {width} {height}"
		{@attach viewport.attach}>


		<g transform={viewport.transform}>
			{#each simulation.links as l (l.key)}
				<line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="{ linkStrokeColor[l.type] }" stroke-width="1.5" />
			{/each}
			{#each simulation.nodes as n (n.id)}
				<g transform="translate({n.x}, {n.y})" data-node>
					{#if n.type === 'person'}
						<PersonNodeCard
							person={n.ref as Person}
							focused={n.id === focusedIndividual.gedcomId}
							onselect={focusOn}
							onmore={() => console.log("open card edit, New component ?")}/>
					{:else if n.type === 'family'}
						<FamilyNodeCard family={n.ref as Family} />
					{/if}
				</g>
			{/each}

		</g>
	</svg>

</div>

