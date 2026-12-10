<script lang="ts">
	import FamilyInteractivity from '#lib/components/interactivity/FamilyInteractivity.svelte';

	let { data } = $props();
</script>

<main class="mx-auto w-full max-w-4xl p-6">
	{#if data.family}
		<h1 class="mb-6 text-2xl font-semibold">{data.family.name ?? 'Family'}</h1>
		<FamilyInteractivity family={data.family} />
	{:else}
		<p class="text-muted-foreground">Unknown family</p>
	{/if}
</main>
