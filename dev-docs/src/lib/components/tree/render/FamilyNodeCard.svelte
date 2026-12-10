<svelte:options namespace="svg" />

<script lang="ts">
	import type { Family } from '#lib/schemas/gedcomSchema.ts';
	import { familyCardWidth, familyCardHeight } from '#lib/tree/constants.ts';
	import { Heart, HeartCrack, Link2, Baby, Ellipsis } from '@lucide/svelte';

	import { Button } from '#lib/components/ui/button';
	import { cn } from '#lib/utils';

	type Props = {
		family: Family;
		width?: number;
		height?: number;
		onselect?: (family: Family) => void;
		onmore?: (family: Family) => void;
	};

	let { family, width = familyCardWidth, height = familyCardHeight, onselect, onmore }: Props = $props();

	const married = $derived(family.marriage?.date != undefined);
	const divorced = $derived(family.divorce?.date != undefined);

	const marriageYear = $derived(family.marriage?.date?.slice(0, 4));
	const divorceYear = $derived(family.divorce?.date?.slice(0, 4));
	const marriageCity = $derived(family.marriage?.place?.split(',')[0]?.trim());

	const childCount = $derived(family.childGedcomIds?.length ?? family.childIds?.length ?? 0);

	const years = $derived.by(() => {
		if (divorced) return `${marriageYear ?? '?'} – ${divorceYear ?? '?'}`;
		return marriageYear ?? '';
	});

	const kind = $derived(divorced ? 'Divorced' : married ? 'Married' : 'Union');

	const details = $derived(
		[
			kind,
			family.marriage?.date && `Married ${family.marriage.date}`,
			family.marriage?.place && `in ${family.marriage.place}`,
			family.divorce?.date && `Divorced ${family.divorce.date}`,
			family.divorce?.place && `in ${family.divorce.place}`,
			childCount > 0 && `${childCount} ${childCount > 1 ? 'children' : 'child'}`
		]
		.filter(Boolean)
		.join(' · ')
	);
</script>

<foreignObject x={-width / 2} y={-height / 2} {width} {height}>
	<div class="flex h-full w-full items-center justify-center">
		<div
			title={details}
			class={cn(
				'flex items-center gap-1.5 rounded-full border bg-background py-0.5 pr-0.5 pl-2 text-xs shadow-sm',
				divorced ? 'border-dashed text-muted-foreground' : 'text-foreground'
			)}
		>
			<button
				type="button"
				aria-label={details}
				class="flex cursor-pointer items-center gap-1.5 rounded-full whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring"
				onclick={() => onselect?.(family)}
			>
				{#if divorced}
					<HeartCrack class="size-3.5 shrink-0" />
				{:else if married}
					<Heart class="size-3.5 shrink-0" />
				{:else}
					<Link2 class="size-3.5 shrink-0" />
				{/if}

				{#if years}
					<span class="font-medium tabular-nums">{years}</span>
				{/if}

				{#if marriageCity}
					<span class="max-w-24 truncate text-muted-foreground">{marriageCity}</span>
				{/if}

				{#if childCount > 0}
					<span class="flex items-center gap-0.5 text-muted-foreground">
						<Baby class="size-3.5" />
						<span class="tabular-nums">{childCount}</span>
					</span>
				{/if}
			</button>

			<Button
				variant="ghost"
				size="icon"
				aria-label="Family actions"
				class="size-5 rounded-full"
				onclick={() => onmore?.(family)}
			>
				<Ellipsis class="size-3.5" />
			</Button>
		</div>
	</div>
</foreignObject>
