<script lang="ts">
	import PersonInteractivity from '#lib/components/interactivity/PersonInteractivity.svelte';

	let { data } = $props();
</script>

<main class="mx-auto w-full max-w-4xl p-6">
	{#if data.person}
		<h1 class="mb-6 text-2xl font-semibold">{data.person.fullname ?? 'Person'}</h1>
		<PersonInteractivity person={data.person} />
	{:else}
		<p class="text-muted-foreground">Unknown person</p>
	{/if}
</main>
