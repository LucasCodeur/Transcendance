<script lang="ts">
import * as d3 from 'd3-hierarchy';
import { buildTreeNodeData } from '#lib/buildTreeNodeData.ts';
import type {	Tree,
				TreeNodeData,
				PersonNodeData,
				FamilyNodeData
} from '#lib/server/tree/types.ts';


type Props = {
	tree: Tree,
	focusedIndividual: Person,
	interactive: boolean,
}

let { tree, focusedIndividual, interactive }: Props = $props();

$inspect(tree);
let baseData: HierarchyNode<TreeNodeData> = buildTreeNodeData(tree, focusedIndividual)
//
// let root = d3.hierarchy(baseData);

</script>

<div class="relative h-full min-h-0 w-full overflow-hidden">
	<div class="absolute w-[100%] h-[100%]">
		<p>I will preview tree with: <span class="text-yellow-500">{ tree.header.id }</span></p>
	
		{#if interactive === true }
			<p class="text-green-500">[INTERACTIVE]</p>
		{:else}
			<p class="text-red-500">[NOT INTERACTIVE]</p>
		{/if}
	</div>

	<!-- D3 -->
	<svg class="h-full w-full">
	</svg>
</div>

