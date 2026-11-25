<script lang="ts">
	import TreeVisualization from '#lib/components/tree/TreeVisualization.svelte'

	let { data } = $props();

	console.log(data); // it inherits of +layout.server previous datas
	
</script>

<h1>Hey</h1>

<TreeVisualization interactive={ true } treeId={ data.treeId }/>
