<script lang="ts">
type Props = {
	interactive: boolean;
	treeId: string;
}

let { interactive = false, treeId }: Props = $props();

</script>

<div class="relative h-full min-h-0 w-full overflow-hidden">
	<div class="absolute w-[100%] h-[100%]">
		<p>I will preview tree with: <span class="text-yellow-500">{ treeId }</span></p>
	
		{#if interactive === true }
			<p class="text-green-500">[INTERACTIVE]</p>
		{:else}
			<p class="text-red-500">[NOT INTERACTIVE]</p>
		{/if}
	</div>

	<svg class="block h-full w-full">
		<!-- D3 -->
	</svg>

	<!-- side panel while interactive mode -->
	{#if interactive === true}
	{/if}

</div>

