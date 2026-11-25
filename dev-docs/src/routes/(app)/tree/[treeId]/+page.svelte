<script lang="ts">
	import TreeVisualization from '#lib/components/tree/TreeVisualization.svelte'

	let { data } = $props();

	console.log(data); // it inherits of +layout.server previous datas
	
</script>

<div class="flex min-h-0 min-w-0 flex-1 overflow-hidden">
  <TreeVisualization interactive={true} treeId={data.treeId} />
</div>
