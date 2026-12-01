<script lang="ts">
import * as d3 from 'd3-force';
import type { Tree } from '#lib/server/tree/types.ts';
import { buildGraphData } from './buildGraphData.ts'


type Props = {
	tree: Tree,
	focusedIndividual: Person,
	interactive: boolean,
}

let { tree, focusedIndividual, interactive }: Props = $props();

let depth: number = 1;

buildGraphData(tree, focusedIndividual, depth)


</script>

<div class="relative h-full min-h-0 w-full overflow-hidden">
	<div class="absolute w-[100%] h-[100%]">
		<p>[TREE] Id: <span class="text-yellow-500">{ tree.header.id }</span></p>
		<p>[PERSON] Focused: <span class="text-yellow-500">{ focusedIndividual.id }</span></p>
		{#if interactive === true }
			<p class="text-green-500">[INTERACTIVE]</p>
		{:else}
			<p class="text-red-500">[NOT INTERACTIVE]</p>
		{/if}
	</div>

	<!-- D3 -->
	<svg class="absolute inset-0 block h-full w-full">
	</svg>
</div>

