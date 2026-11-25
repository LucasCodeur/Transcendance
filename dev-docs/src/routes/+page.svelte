<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { PageProps } from './$types';
	import TreePreview from '#lib/components/tree/TreePreview.svelte';
	import TreeSelect from '#lib/components/tree/TreeSelect.svelte';

	let { data }: PageProps = $props();

	// let { treeIdToPrev }: string = $state(data.user.defaultTree);
	let { treeIdToPrev }: string = $state("12345");

</script>

<svelte:head>
	<title>Genealogy</title>
</svelte:head>

<section class="mx-auto flex max-w-2xl flex-col items-center gap-6 py-10 text-center">
	<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">Build your family tree, together.</h1>
	<p class="text=muted-foreground">
		Record your ancestors, invite your relatives and discover where your branches  meet.
	</p>
	{#if data.user}
		<p>Welcome back, <span class="font-medium">{data.user.displayName}</span>.</p>
		<Button href="/account">Go to your account</Button>
		<div class="mt-4 flex h-[calc(100vh-20rem)] w-[90vw] gap-4 text-left">
			<div class="w-[70%] min-w-0">
				<TreePreview treeIdToPrev=treeIdToPrev />
			</div>
		<div class="w-[30%] min-w-0">
				<TreeSelect bind:treeIdToPrev trees={ data.trees }/>
			</div>
		</div>
	{:else}
		<div class="flex flex-wrap justify-center gap-2">
			<Button href="/register">Get started</Button>
			<Button href="/login" variant="outline">Log in</Button>
		</div>
	{/if}
</section>
