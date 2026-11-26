<script lang="ts">
import type { Tree } from '#lib/server/tree/types.ts'

type Props = {
	tree: Tree,
	focusedIndividual: Person,
	interactive: boolean,
}

let { visuProp }: Props = $props();

</script>

<div class="relative h-full min-h-0 w-full overflow-hidden">
	<div class="absolute w-[100%] h-[100%]">
		<p>I will preview tree with: <span class="text-yellow-500">{ visuProp.tree.header.id }</span></p>
	
		{#if visuProp.tree.header.interactive === true }
			<p class="text-green-500">[INTERACTIVE]</p>
		{:else}
			<p class="text-red-500">[NOT INTERACTIVE]</p>
		{/if}
	</div>

	<svg class="block h-full w-full">
		<!-- D3 -->
	</svg>

	<!-- side panel while interactive mode -->
	{#if visuProp.tree.header.interactive === true}
	{/if}

</div>

