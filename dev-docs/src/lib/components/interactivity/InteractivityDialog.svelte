<script lang="ts">
	import { page } from '$app/state';
	import type { Person, Family } from '#lib/schemas/gedcom/gedcomSchemas.ts';
	export type InteractivityTarget = { type: 'person'; person: Person } | { type: 'family'; family: Family };
	import { Maximize2 } from '@lucide/svelte';
	import * as Dialog from '#lib/components/ui/dialog';
	import { Button } from '#lib/components/ui/button';
	import PersonInteractivity from './PersonInteractivity.svelte';
	import FamilyInteractivity from './FamilyInteractivity.svelte';

	type Props = {
		target: InteractivityTarget | null;
		onclose: () => void;
	};

	let { target, onclose }: Props = $props();

	const title = $derived.by(() => {
		if (target?.type === 'person') return target.person.fullname ?? 'Personne';
		if (target?.type === 'family') return 'Famille';
		return '';
	});

	const fullscreenHref = $derived.by(() => {
		if (target?.type === 'person' && target.person.id) {
			return `${page.url.pathname.replace(/\/$/, '')}/interactivity/person/${encodeURIComponent(target.person.id)}`;
		}
		if (target?.type === 'family' && target.family.id) {
			return `${page.url.pathname.replace(/\/$/, '')}/interactivity/family/${encodeURIComponent(target.family.id)}`;
		}
		return null;
	});
</script>

<Dialog.Root open={target !== null} onOpenChange={(open) => { if (!open) onclose(); }}>
	<Dialog.Content class="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
		<Dialog.Header class="flex-row items-center gap-2 pr-8">
			<Dialog.Title class="flex-1">{title}</Dialog.Title>
			{#if fullscreenHref}
				<Button href={fullscreenHref} variant="ghost" size="icon" aria-label="Ouvrir en plein écran">
					<Maximize2 />
				</Button>
			{/if}
		</Dialog.Header>

		{#if target?.type === 'person'}
			{#key target.person.gedcomId}
				<PersonInteractivity person={target.person} />
			{/key}
		{:else if target?.type === 'family'}
			{#key target.family.gedcomId}
				<FamilyInteractivity family={target.family} />
			{/key}
		{/if}
	</Dialog.Content>
</Dialog.Root>
