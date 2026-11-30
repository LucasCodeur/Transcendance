<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { PageProps } from './$types';
	import TreePreview from '#lib/components/tree/TreePreview.svelte';
	import TreeSelect from '#lib/components/tree/TreeSelect.svelte';
	import type { Tree, TreeHeader } from '#lib/server/tree/types.ts'

	let { data }: PageProps = $props();

	let selectedTreeHeader: TreeHeader = $derived(
		data.treeHeaders.find((tree) => tree.id === selectedTreeId)
	);

	let selectedTree = $derived(
		data.trees.find((tree) => tree.header.id === selectedTreeId)
	);

	let selectedTreeId: string = $state(); // by default data.user.defaultTreeId

</script>

<svelte:head>
	<title>Genealogy</title>
</svelte:head>

<section class="mx-auto flex w-[100vw] h-[100%] mt-6 flex-col items-center gap-6 text-center">
	<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">Build your family tree, together.</h1>
	<p class="text=muted-foreground">
		Record your ancestors, invite your relatives and discover where your branches  meet.
	</p>
	{#if data.user}
		<p>Welcome back, <span class="font-medium">{data.user.displayName}</span>.</p>
		<Button href="/account">Go to your account</Button>
		<div class="mx-auto flex h-[100%] w-[95%] mb-4 gap-4 text-left">
			<div class="w-[70%] min-w-0">
				{#if selectedTreeId != undefined || data.treeHeaders.length === 0}
					<TreePreview tree={ selectedTree }/>
				{:else}
					<p>No tree selected</p>
				{/if}
			</div>
		
			<div class="w-[30%] min-w-0">
					<TreeSelect bind:selectedTreeId treeHeaders={ data.treeHeaders } />
			</div>
		</div>
	{:else}
		<div class="flex flex-wrap justify-center gap-2">
			<Button href="/register">Get started</Button>
			<Button href="/login" variant="outline">Log in</Button>
		</div>
	{/if}
</section>
