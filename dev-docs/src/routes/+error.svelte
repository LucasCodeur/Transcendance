<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.ts';

	const notFound = $derived(page.status === 404);
</script>

<svelte:head>
	<title>Page not found · Genealogy</title>
</svelte:head>

<section class="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
	<p class="text-sm font-medium text-muted-foreground">Error {page.status}</p>
	<h1 class="text-2xl font-semibold tracking-tight">
		{notFound ? 'Page not found' : 'Something went wrong'}
	</h1>
	<p class="text-sm text-muted-foreground">
		{notFound ? 'This page does not exist, or it is no longer available.' : 'Please try again in a moment.' }
	</p>
	<Button href="/">Back to home</Button>
</section>
