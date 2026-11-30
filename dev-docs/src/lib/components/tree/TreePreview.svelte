<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import TreeVisualization from '#lib/components/tree/TreeVisualization.svelte';
	import type { Tree } from '#lib/server/tree/types.ts'

	type Props = {
		tree: Tree | undefined,
	};

	let { tree }: Props = $props();

</script>

<div class="relative flex h-full min-h-0 flex-col overflow-hidden rounded-lg border">
	{#if tree === undefined}
		<div class="mx-auto my-auto">
			<Button size="lg" variant="outline">No tree, let's create your first one!</Button>
			<Button href="/import" size="sm" variant="ghost">or import one...</Button>
		</div>
	{:else}
		<div class="absolute right-0 z-40 flex w-full shrink-0 justify-end p-2">
			<Button href="/tree/{ tree.header.id }" size="sm" variant="ghost">
				Go to tree
			</Button>
		</div>

		<div class="min-h-0 flex-1 overflow-hidden">
			<TreeVisualization tree={ tree } focusedIndividual={ tree.persons[0] } interactive={ false }/>
		</div>
	{/if}
</div>
