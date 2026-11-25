<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';

	type Tree = {
		id: string,
		name: string,
	}

	type Props = {
		treeIdToPrev: string,
		trees: Tree[],
	}
	
	let { treeIdToPrev = $bindable(), trees }: Props = $props();

	function selectTree( treeId: string )
	{
		treeIdToPrev = treeId;
	}

</script>

<div class="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border">
	<div class="flex shrink-0 items-center justify-between border-b p-4">
		<h2 class="font-semibold">Tree selection</h2>
	</div>

	<div class="min-h-0 flex-1 overflow-auto p-4">
	{#each trees as { id, name }}
		<p>{id} - {name}</p>
		<Button size="xs" variant="ghost">Select -></Button>
	{/each}
	</div>
</div>
