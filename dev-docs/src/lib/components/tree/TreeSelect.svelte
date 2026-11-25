<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';

	type TreeHeader = {
		id: string,
		name: string,
	}

	type Props = {
		selectedTreeId: string,
		treeHeaders: TreeHeader[],
	}
	
	let { selectedTreeId = $bindable(), treeHeaders }: Props = $props();

	function selectTreeId( treeId: string )
	{
		selectedTreeId = treeId;
	}

</script>

<div class="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border">
	<div class="flex shrink-0 items-center justify-between border-b p-4">
		<h2 class="font-semibold">Tree selection</h2>
	</div>

	<div class="divide-y rounded-md border">
	{#each treeHeaders as { id, name } (id)}
		<div class="flex items-center justify-between gap-3 px-3 py-3">
		<div class="min-w-0">
			<p class="truncate text-sm font-medium">{name}</p>
			<p class="text-xs text-muted-foreground">{id}</p>
		</div>
	
			<Button
			size="sm"
			variant="ghost"
			onclick={() => selectTreeId(id)}> Select -> </Button>
		</div>
	{:else}
		<p class="p-4 text-center text-sm text-muted-foreground">
			No trees available.
		</p>
	{/each}
	</div>
</div>
