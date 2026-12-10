<script lang="ts" module>
	import type { Person, Family } from '#lib/schemas/gedcom/gedcomSchemas.ts';
	import { page } from '$app/state';

	export type InteractivityTarget = { type: 'person'; person: Person } | { type: 'family'; family: Family };
</script>

<script lang="ts">
	import { Maximize2 } from '@lucide/svelte';
	import * as Dialog from '#lib/components/ui/dialog';
	import { Button } from '#lib/components/ui/button';
	import PersonInteractivity, { toPersonData } from './PersonInteractivity.svelte';
	import FamilyInteractivity from './FamilyInteractivity.svelte';

	type Props = {
		target: InteractivityTarget | null;
		onclose: () => void;
	};

	let { target, onclose }: Props = $props();

	const title = $derived.by(() => {
		if (target?.type === 'person') {
			const person = toPersonData(target.person);
			const name = person.fullName ?? [person.givenName, person.surName].filter(Boolean).join(' ');
			return name || 'Person';
		}
		if (target?.type === 'family') return 'Family';
		return '';
	});

	const fullscreenHref = $derived.by(() => {
		if (target?.type === 'person' && target.person.id) {
			return `${page.url}/interactivity/person/${encodeURIComponent(target.person.id)}`;
		}
		if (target?.type === 'family' && target.family.id) {
			return `${page.url}/interactivity/family/${encodeURIComponent(target.family.id)}`;
		}
		return null;
	});
</script>

<Dialog.Root open={target !== null} onOpenChange={(open) => { if (!open) onclose(); }}>
	<Dialog.Content showCloseButton={false} class="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
		<Dialog.Header class="flex-row items-center justify-between gap-2">
			<Dialog.Title class="truncate text-lg font-semibold">{title}</Dialog.Title>
			{#if fullscreenHref}
				<Button
					href={fullscreenHref}
					variant="ghost"
					size="icon"
					class="-me-2 shrink-0"
					aria-label="Open full screen"
				>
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
