<script lang="ts">
import type { Tree } from '#lib/server/tree/types.ts'

type Props = {
	tree: Tree,
	focusedIndividual?: Person,
	interactive: boolean,
}

let { tree, focusedIndividual, interactive }: Props = $props();

</script>

<div class="relative h-full min-h-0 w-full overflow-hidden">
	<div class="absolute w-[100%] h-[100%]">
		<p>I will preview tree with: <span class="text-yellow-500">{ tree.header.id }</span></p>
	
		{#if interactive === true }
			<p class="text-green-500">[INTERACTIVE]</p>
		{:else}
			<p class="text-red-500">[NOT INTERACTIVE]</p>
		{/if}
		<h2>Families</h2>
		{#each tree.families as family}
			<p>id: { family.id }</p>
			<p>gedcomId: { family.gedcomId }</p>
		{/each}
		
		<h2>Persons</h2>
		{#each tree.persons as person}
			<p>id: { person.id }</p>
			<p>gedcomId: { person.gedcomId }</p>
		{/each}

	</div>

	<!-- D3 -->
	<svg class="block h-full w-full">
	</svg>
</div>

