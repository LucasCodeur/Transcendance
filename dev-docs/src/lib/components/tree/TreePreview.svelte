<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import TreeVisualization from '#lib/components/tree/TreeVisualization.svelte';

	type TreeHeader = {
		id: string,
		name: string,
	}

	type Props = {
		treeHeader: TreeHeader
	};

	let { treeHeader }: Props = $props();

</script>

<div class="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border">
	<div class="flex shrink-0 items-center justify-between border-b p-4">
		<h2 class="font-semibold">Tree preview</h2>

		<Button href="/tree/{ treeHeader.id }">
			Go to tree
		</Button>
	</div>

	<div class="min-h-0 flex-1 overflow-auto p-4">
		<TreeVisualization interactive={ false } treeId={ treeHeader.id }/>
	</div>
</div>
