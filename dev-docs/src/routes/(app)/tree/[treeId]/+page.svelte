<script lang="ts">
	import TreeVisualization from '#lib/components/tree/TreeVisualization.svelte';
	import type { Tree } from '#lib/server/tree/types.ts';

	let { data } = $props();

	console.log(data); // it inherits of +layout.server previous datas
	
</script>

<div class="flex min-h-0 min-w-0 flex-1 overflow-hidden">
  <h1>Focusing { data.tree.focusedIndividual }</h1>
  <TreeVisualization tree={ data.tree } focusedIndividual={ data.tree.focusedIndividual } interactive={ true }/>
</div>
