<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { TreeHeader } from '#lib/server/tree/types.ts'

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
	<div class="flex shrink-0 items-center justify-between p-4">
		<h2 class="font-semibold">Tree selection</h2>
	</div>

	<div class="divide-y rounded-md">
	{#each treeHeaders as { id, name, writePerm }}
		<div class="flex items-center justify-between gap-3 px-3 py-3">
			<div class="min-w-0">
				<p class="text-sm font-medium my-2">
				{#if writePerm}
					<span class="text-xs text-muted-foreground mr-1 rounded-md bg-green-200 text-green-500 p-1">
					Modification allowed
					</span>
				{:else}
					<span class="text-xs text-muted-foreground mr-1 rounded-md bg-yellow-200 text-yellow-500 p-1">
					Read-only
					</span>
				{/if}
				{name}</p>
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
