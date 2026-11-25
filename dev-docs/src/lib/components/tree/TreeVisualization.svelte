<script lang="ts">
type Props = {
	interactive: boolean;
	treeId: string;
}

let { interactive = false, treeId }: Props = $props();

</script>

<div class="relative h-full min-h-0 w-full overflow-hidden">
	<p>I will preview tree with: { treeId }</p>

	{#if interactive === true }
		<p>[INTERACTIVE]</p>
	{:else}
		<p>[NOT INTERACTIVE]</p>
	{/if}

	<svg class="block h-full w-full">
		<!-- D3 -->
	</svg>

	<!-- Side panel, only in interactive mode -->
	{#if interactive === true}
	{/if}

</div>

