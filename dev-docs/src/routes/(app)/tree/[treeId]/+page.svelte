<script lang="ts">
	import TreeVisualization from '#lib/components/tree/render/TreeVisualization.svelte';
	import type { Tree } from '#lib/server/tree/types.ts';

	let { data } = $props();

	
</script>

<div class="flex min-h-0 min-w-0 flex-1 overflow-hidden">
  <h1>Focusing { data.focusedIndividual.id }</h1>
  <TreeVisualization tree={ data.tree } focusedIndividual={ data.focusedIndividual } interactive={ true }/>
</div>
